// Transactional recovery lifecycle. An undo journal records actual INSERTs in
// the same D1 transaction as publication. Never roll back external providers.
import {backupNamespace,openBackup} from "./workspaceBackups.mjs";
import {tenantTableColumns,tableOnlyId} from "./tenantTableSchemas.mjs";
const fail=(m,status=409)=>{throw Object.assign(Error(m),{status});};
const DAY=86400000,WINDOW=7*DAY,uuid=/^(?:tables-)?[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const schema=[
 "CREATE TABLE IF NOT EXISTS workspace_recovery_undo(id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,pre_backup TEXT NOT NULL,committed_revision INTEGER NOT NULL,maintenance_revision INTEGER,post_digest TEXT NOT NULL,created_at INTEGER NOT NULL,state TEXT NOT NULL,checked INTEGER NOT NULL DEFAULT 1)",
 "CREATE TABLE IF NOT EXISTS workspace_recovery_undo_rows(recovery_id TEXT NOT NULL,table_name TEXT NOT NULL,row_id INTEGER NOT NULL,body TEXT NOT NULL,PRIMARY KEY(recovery_id,table_name,row_id))",
 "CREATE TABLE IF NOT EXISTS workspace_recovery_rollback_guard(id TEXT PRIMARY KEY,revision INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS workspace_recovery_cleanup_cursor(id INTEGER PRIMARY KEY CHECK(id=1),cursor TEXT NOT NULL)",
 "CREATE TRIGGER IF NOT EXISTS workspace_rollback_guard_insert BEFORE INSERT ON workspace_recovery_rollback_guard WHEN NOT EXISTS(SELECT 1 FROM workspace_recovery_undo u JOIN workspace_transactional_recovery h ON h.id=u.id WHERE u.id=NEW.id AND u.state='Ready' AND h.status='Restored' AND u.committed_revision=NEW.revision) OR NOT EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=NEW.revision) BEGIN SELECT RAISE(ABORT,'recovery_conflict'); END",
 "CREATE TRIGGER IF NOT EXISTS workspace_rollback_guard_delete BEFORE DELETE ON workspace_recovery_rollback_guard WHEN NOT EXISTS(SELECT 1 FROM workspace_recovery_undo u JOIN workspace_transactional_recovery h ON h.id=u.id WHERE u.id=OLD.id AND u.state='RolledBack' AND h.status='RolledBack') OR NOT EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=OLD.revision+1) BEGIN SELECT RAISE(ABORT,'recovery_conflict'); END"
];
export async function initRecoveryLifecycle(db){for(const sql of schema)await db.prepare(sql).run();}
export async function recoveryDigest(value){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(value)))),x=>x.toString(16).padStart(2,"0")).join("");}
const ident=s=>{if(!/^[a-z_][a-z0-9_]*$/i.test(s))fail("Invalid journal column.");return '"'+s+'"';};
const columns=name=>{const c=tenantTableColumns(name);if(!c||name==="public_media")fail("Unsupported undo table.");return c;};
const body=(name,alias)=>"json_object("+columns(name).map(c=>"'"+c+"',"+alias+"."+ident(c)).join(",")+")";
const exists=async(db,name)=>!!await db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name=?").bind(name).first();
async function maintenanceRevision(db,id){if(!await exists(db,"tenant_maintenance"))return null;const row=await db.prepare("SELECT enabled,revision FROM tenant_maintenance WHERE store_id=?").bind(id).first();return row?.enabled===1?row.revision:null;}
export async function prepareUndoJournal(db,r,preBackup,expected,archive,live){
 await initRecoveryLifecycle(db);
 const setup=[],names=Object.keys(archive?.tables||{}).filter(n=>n!=="public_media"&&tenantTableColumns(n)&&archive.tables[n].length);
 if(names.some(n=>n.startsWith("account_enum_")))for(const n of ["account_enum_runs","account_enum_rows","account_enum_tokens","account_enum_done","account_enum_verify"])if(!names.includes(n))names.push(n);
 for(const name of names){
 const sql="CREATE TRIGGER IF NOT EXISTS "+ident("recovery_undo_"+name)+" AFTER INSERT ON "+ident(name)+" WHEN EXISTS(SELECT 1 FROM workspace_recovery_commit_guard g JOIN workspace_recovery_undo u ON u.id=g.id WHERE u.state='Ready') BEGIN INSERT INTO workspace_recovery_undo_rows(recovery_id,table_name,row_id,body) SELECT g.id,'"+name+"',NEW.rowid,"+body(name,"NEW")+" FROM workspace_recovery_commit_guard g JOIN workspace_recovery_undo u ON u.id=g.id WHERE u.state='Ready'; END";
 // Existing schemas can install the inert trigger outside publication; a missing
 // table and its trigger are created together with the actual restore.
 if(await exists(db,name))await db.prepare(sql).run();else setup.push(db.prepare(sql));
 }
 const header=db.prepare("INSERT INTO workspace_recovery_undo(id,store_id,pre_backup,committed_revision,maintenance_revision,post_digest,created_at,state) VALUES(?,?,?,?,?,?,?,'Ready')").bind(r.id,r.store_id,preBackup,r.expected_revision+1,await maintenanceRevision(db,r.store_id),await recoveryDigest(expected),Date.now());
 return {header,setup};
}
export async function undoStatus(db,id){await initRecoveryLifecycle(db);return db.prepare("SELECT * FROM workspace_recovery_undo WHERE id=?").bind(id).first();}
export async function verifyRestoredJournal(db,id,storeId,revision,expected){
 const h=await undoStatus(db,id);
 if(!h||h.state!=="Ready"||h.store_id!==storeId||h.committed_revision!==revision||h.post_digest!==await recoveryDigest(expected))fail("Committed recovery journal identity differs.");
 const names=(await db.prepare("SELECT DISTINCT table_name FROM workspace_recovery_undo_rows WHERE recovery_id=? ORDER BY table_name").bind(id).all()).results.map(x=>x.table_name);
 let rows=0;
 for(const name of names){
  const table=ident(name),projection=body(name,"t");
  const counts=await db.prepare("SELECT (SELECT COUNT(*) FROM workspace_recovery_undo_rows WHERE recovery_id=? AND table_name=?) AS expected,(SELECT COUNT(*) FROM "+table+" t JOIN workspace_recovery_undo_rows j ON j.recovery_id=? AND j.table_name=? AND j.row_id=t.rowid AND j.body="+projection+") AS matched").bind(id,name,id,name).first();
  if(!counts||counts.expected!==counts.matched)fail("Committed independent table evidence differs: "+name);
  rows+=counts.matched;
 }
 return {tables:names.length,rows};
}
export async function rollbackJournal(db,r,snapshot,current){
 const h=await undoStatus(db,r.id);
 if(!h||h.state!=="Ready"||r.status!=="Restored"||h.store_id!==r.store_id||h.pre_backup!==r.pre_backup||Date.now()-h.created_at>WINDOW||snapshot.revision!==h.committed_revision||await recoveryDigest(current)!==h.post_digest)fail("Rollback requires the exact committed tenant and revision within seven days.");
 if(h.maintenance_revision!==null&&await maintenanceRevision(db,r.store_id)!==h.maintenance_revision)fail("Store maintenance was released; automatic rollback is no longer safe.");
 const names=(await db.prepare("SELECT DISTINCT table_name FROM workspace_recovery_undo_rows WHERE recovery_id=? ORDER BY table_name").bind(r.id).all()).results.map(x=>x.table_name);
 const checks=[],deletes=[];
 for(const name of names){
 if(!await exists(db,name))fail("Restored table no longer exists: "+name);
 const table=ident(name),match="j.recovery_id=? AND j.table_name='"+name+"' AND j.row_id=t.rowid AND j.body="+body(name,"t");
 checks.push("(SELECT COUNT(*) FROM "+table+" t JOIN workspace_recovery_undo_rows j ON "+match+")=(SELECT COUNT(*) FROM workspace_recovery_undo_rows WHERE recovery_id=? AND table_name='"+name+"')");
 // Delete only rows inserted by the specific recovery, never a pre-existing row.
 deletes.push({name,statement:db.prepare("DELETE FROM "+table+" AS t WHERE EXISTS(SELECT 1 FROM workspace_recovery_undo_rows j WHERE "+match+")").bind(r.id)});
 }
 // A restored enumeration parent must not acquire any new children.
 if(names.includes("account_enum_runs"))for(const name of ["account_enum_rows","account_enum_tokens","account_enum_done","account_enum_verify"]){if(!await exists(db,name))fail("Enumeration evidence schema changed.");checks.push("NOT EXISTS(SELECT 1 FROM "+ident(name)+" c JOIN account_enum_runs p ON c.run_id=p.run_id JOIN workspace_recovery_undo_rows j ON j.recovery_id=? AND j.table_name='account_enum_runs' AND j.row_id=p.rowid WHERE NOT EXISTS(SELECT 1 FROM workspace_recovery_undo_rows k WHERE k.recovery_id=? AND k.table_name='"+name+"' AND k.row_id=c.rowid))");}
 // Check inside the atomic batch, after workspace CAS but before any deletion.
 const check=db.prepare("UPDATE workspace_recovery_undo SET checked=CASE WHEN "+(checks.length?checks.join(" AND "):"1")+" THEN 1 ELSE NULL END WHERE id=? AND state='Ready'").bind(...checks.flatMap(()=>[r.id,r.id]),r.id);
 deletes.sort((a,b)=>Number(a.name==="account_enum_runs")-Number(b.name==="account_enum_runs"));
 const extra=[check,...deletes.map(x=>x.statement),db.prepare("UPDATE workspace_recovery_undo SET state='RolledBack' WHERE id=? AND state='Ready'").bind(r.id)];
 const guard={before:db.prepare("INSERT INTO workspace_recovery_rollback_guard VALUES(?,?)").bind(r.id,snapshot.revision),after:db.prepare("DELETE FROM workspace_recovery_rollback_guard WHERE id=?").bind(r.id)};
 const history=db.prepare("UPDATE workspace_transactional_recovery SET status='RolledBack',error='' WHERE id=? AND status='Restored'").bind(r.id);
 return {header:h,extra,guard,history,tableCount:names.length};
}
export async function recoveryLifecycleHistory(db,rows){await initRecoveryLifecycle(db);const headers=(await db.prepare("SELECT id,committed_revision,created_at,state FROM workspace_recovery_undo ORDER BY created_at DESC LIMIT 100").all()).results;return rows.map(r=>{const h=headers.find(x=>x.id===r.id);return {...r,canResume:["Preview","Running","Review","Publishing","Quarantined"].includes(r.status)&&Date.now()-r.created_at<DAY,rollbackUntil:h?.state==="Ready"&&r.status==="Restored"?h.created_at+WINDOW:null,committedRevision:h?.committed_revision??null};});}
async function otherDatabaseReferences(env,id){const other=env.RECOVERY_CONTROL_DB||(env.RECOVERY_DB!==env.DB?env.RECOVERY_DB:null);if(!other||other===env.DB)return false;try{return await exists(other,"workspace_transactional_recovery")&&!!await other.prepare("SELECT id FROM workspace_transactional_recovery WHERE id=? AND object_key<>\'\'").bind(id).first();}catch{return true;}}
export async function cleanupRecoveryCandidates(env,{now=Date.now(),limit=8}={}){
 const db=env.DB,bucket=env.WORKSPACE_BACKUPS;if(!bucket||!await exists(db,"workspace_transactional_recovery"))return {cleaned:0,orphans:0,undoExpired:0};
 await initRecoveryLifecycle(db);
 const hasLeases=await exists(db,"tenant_operation_lease"),noLease=hasLeases?" AND NOT EXISTS(SELECT 1 FROM tenant_operation_lease l WHERE l.store_id=workspace_transactional_recovery.store_id)":"";
 const prefix=backupNamespace(env)+"/transactional-recovery/";
 // Expiring is a durable claim. A retry can finish the same idempotent deletion.
 const rows=(await db.prepare("SELECT * FROM workspace_transactional_recovery WHERE status='Expiring' OR status IN ('Preview','Quarantined') AND created_at<? OR status IN ('Review','Running','Publishing') AND created_at<? OR status IN ('Restored','RolledBack') AND object_key<>'' AND created_at<? AND NOT EXISTS(SELECT 1 FROM workspace_recovery_undo u WHERE u.id=workspace_transactional_recovery.id AND u.state='Ready' AND u.created_at>=?) ORDER BY created_at LIMIT ?").bind(now-DAY,now-WINDOW,now-WINDOW,now-WINDOW,limit).all()).results;
 let cleaned=0,orphans=0,undoExpired=0;
 for(const r of rows){
 if(!uuid.test(r.id)||await otherDatabaseReferences(env,r.id))continue;
 const key=prefix+r.id+".enc";if(r.object_key&&r.object_key!==key)continue;
 const claimed=await db.prepare("UPDATE workspace_transactional_recovery SET status=CASE WHEN status IN ('Restored','RolledBack') THEN status ELSE 'Expiring' END,error=CASE WHEN status IN ('Restored','RolledBack') THEN error ELSE 'Candidate retention expired.' END WHERE id=? AND status=?"+noLease+" RETURNING status").bind(r.id,r.status).first();if(!claimed)continue;
 // A committed recovery's history is retained; only its candidate artifact is retired.
 await bucket.delete(key);
 if(await exists(db,"workspace_tenant_external_recovery"))await db.prepare("DELETE FROM workspace_tenant_external_recovery WHERE id=?").bind(r.id).run();
 await db.prepare("UPDATE workspace_transactional_recovery SET status=CASE WHEN status='Expiring' THEN 'Expired' ELSE status END,object_key='',bytes=0 WHERE id=? AND status IN ('Expiring','Restored','RolledBack')").bind(r.id).run();cleaned++;
 }
 const undo=(await db.prepare("SELECT id FROM workspace_recovery_undo WHERE created_at<? AND state IN ('Ready','RolledBack','Expired') AND (state='Ready' OR EXISTS(SELECT 1 FROM workspace_recovery_undo_rows j WHERE j.recovery_id=workspace_recovery_undo.id)) ORDER BY created_at LIMIT ?").bind(now-WINDOW,limit).all()).results;
 for(const h of undo){const claim=await db.prepare("UPDATE workspace_recovery_undo SET state=CASE WHEN state='Ready' THEN 'Expired' ELSE state END WHERE id=? AND created_at<? AND state IN ('Ready','RolledBack','Expired') RETURNING id").bind(h.id,now-WINDOW).first();if(claim){await db.prepare("DELETE FROM workspace_recovery_undo_rows WHERE recovery_id=?").bind(h.id).run();undoExpired++;}}
 // An orphan must have an authenticated environment-bound manifest and be old.
 // Do not touch unknown objects, live backups, or any candidate with a history row.
 if(typeof bucket.list==="function"){
 const prior=await db.prepare("SELECT cursor FROM workspace_recovery_cleanup_cursor WHERE id=1").first();const page=await bucket.list({prefix,limit:Math.min(100,limit*4),...(prior?.cursor?{cursor:prior.cursor}:{})});
 for(const x of page.objects||[]){if(orphans>=limit)break;const id=x.key.slice(prefix.length,-4);if(x.key!==prefix+id+".enc"||!uuid.test(id)||!Number.isFinite(new Date(x.uploaded).getTime())||new Date(x.uploaded).getTime()>now-WINDOW)continue;if(await db.prepare("SELECT id FROM workspace_transactional_recovery WHERE id=?").bind(id).first()||await otherDatabaseReferences(env,id))continue;
 const obj=await bucket.get(x.key);if(!obj)continue;try{const m=JSON.parse(obj.customMetadata?.manifest||"null");if(!m||m.id!==id||m.environment!==backupNamespace(env)||m.scope!=="transactional-recovery"||m.format!==2||!Number.isSafeInteger(m.createdAt)||m.createdAt>now-WINDOW||!Number.isSafeInteger(m.storeId))continue;const data=await openBackup(env,m,await obj.arrayBuffer());if(data?.id!==m.storeId)continue;}catch{continue;}
 if(!await db.prepare("SELECT id FROM workspace_transactional_recovery WHERE id=?").bind(id).first()&&!await otherDatabaseReferences(env,id)){await bucket.delete(x.key);orphans++;}
 }await db.prepare("INSERT INTO workspace_recovery_cleanup_cursor VALUES(1,?) ON CONFLICT(id) DO UPDATE SET cursor=excluded.cursor").bind(orphans>=limit?(prior?.cursor||""):(page.truncated?page.cursor||"":"")).run();}
 return {cleaned,orphans,undoExpired};
}
