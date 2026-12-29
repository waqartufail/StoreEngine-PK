// Read-only provider re-enumeration and atomic restoration of completed payout evidence.
import {enumerationFingerprint,readAmazonGroupPage,readTikTokStatementPage,readTikTokStatementTransactions} from "./accountTransactionEnumeration.mjs";
import {marketplaceConnectionRevision,amazonCredentials,providerReadCredentials} from "./marketplaceRead.mjs";
import {exactDecimal} from "./recoveryMarketplaceFinance.mjs";
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const specs={
 account_enum_runs:["store_id","channel","payout_id","connection","fingerprint","run_id","revision","phase","cursor","status","updated_at"],
 account_enum_rows:["run_id","scope","id","body","amount","currency"],
 account_enum_tokens:["run_id","scope","token"],
 account_enum_done:["run_id","scope"],
 account_enum_verify:["run_id","scope","last_id","sum","count","currency"]
};
export const enumerationTables=new Set(Object.keys(specs));
const id=x=>typeof x==="string"&&/^[A-Za-z0-9._-]{1,150}$/.test(x);
function exactKeys(row,cols){return row&&Object.keys(row).length===cols.length&&cols.every(k=>Object.hasOwn(row,k));}
const key=(name,row)=>stable((name==="account_enum_runs"?["store_id","channel","payout_id"]:name==="account_enum_rows"?["run_id","scope","id"]:name==="account_enum_tokens"?["run_id","scope","token"]:["run_id","scope"]).map(k=>row[k]));
function sum(rows,currency){if(!rows.length||rows.some(r=>r.currency!==currency))fail("Enumeration currency or coverage mismatch");return rows.reduce((n,r)=>n+BigInt(r.amount),0n);}
function checkedRuns(shop,independent){
 const tables=independent?.tables||{},parents=tables.account_enum_runs||[],out=[],allIds=new Set(),parentKeys=new Set();
 for(const run of parents){
 if(!exactKeys(run,specs.account_enum_runs)||String(run.store_id)!==String(shop.id)||!id(run.run_id)||allIds.has(run.run_id)||parentKeys.has(key("account_enum_runs",run)))fail("Invalid enumeration parent ownership or identity");
 allIds.add(run.run_id);parentKeys.add(key("account_enum_runs",run));
 if(run.status!=="Matched")continue; // never resume an archived in-flight provider operation
 const cfg=shop.accountPayoutObservations?.[run.channel],p=cfg?.rows?.find(p=>p.id===run.payout_id&&p.paid);
 if(!["amazon","tiktok"].includes(run.channel)||!cfg||cfg.status!=="Observed"||cfg.page||!p||cfg.connection!==run.connection||enumerationFingerprint(p,cfg)!==run.fingerprint)continue; // stale or revoked connections remain untouched
 if(run.cursor!==null||!Number.isSafeInteger(run.revision)||run.revision<0||!Number.isSafeInteger(run.updated_at)||run.updated_at<0||run.phase!==(run.channel==="amazon"?"verifyGroup":"verifyStatements"))fail("Invalid completed enumeration state");
 const children={};for(const name of Object.keys(specs).slice(1)){const rows=(tables[name]||[]).filter(r=>r.run_id===run.run_id),seen=new Set();for(const row of rows){if(!exactKeys(row,specs[name])||!id(row.scope)||seen.has(key(name,row)))fail("Invalid enumeration child identity");seen.add(key(name,row));}children[name]=rows;}
 const rows=children.account_enum_rows,scopes=new Map();
 for(const r of rows){if(!id(r.id)||typeof r.body!=="string"||typeof r.amount!=="string"||! /^-?\d+$/.test(r.amount)||! /^[A-Z]{3}$/.test(r.currency))fail("Invalid archived transaction");const body=JSON.parse(r.body);if(body.id!==r.id||body.amount!==r.amount||body.currency!==r.currency)fail("Transaction body mismatch");if(!scopes.has(r.scope))scopes.set(r.scope,[]);scopes.get(r.scope).push(r);}
 const primary=run.channel==="amazon"?"group":"statements",expected=run.channel==="amazon"?p.original:p.settlement,root=scopes.get(primary)||[];
 if(!expected||sum(root,expected.currency)!==BigInt(exactDecimal(String(expected.amount))))fail("Archived payout aggregate mismatch");
 if(run.channel==="amazon"){if(scopes.size!==1||children.account_enum_done.length)fail("Invalid Amazon enumeration scope");}
 else {const done=new Set(children.account_enum_done.map(r=>r.scope));if(done.size!==root.length||scopes.size!==root.length+1)fail("Incomplete archived statement details");for(const st of root){if(!done.has(st.id)||sum(scopes.get(st.id)||[],st.currency)!==BigInt(st.amount))fail("Statement detail total mismatch");}}
 for(const r of children.account_enum_tokens){if(!scopes.has(r.scope)||typeof r.token!=="string"||!r.token||r.token.length>8000)fail("Invalid archived pagination token");}
 for(const v of children.account_enum_verify){const prefix=(scopes.get(v.scope)||[]).filter(r=>r.id<=v.last_id);if(!id(v.last_id)||!prefix.some(r=>r.id===v.last_id)||prefix.length!==v.count||sum(prefix,v.currency)!==BigInt(v.sum))fail("Archived verification checkpoint mismatch");}
 out.push({run,p,cfg,children,scopes,primary});
 }
 for(const name of Object.keys(specs).slice(1))for(const r of tables[name]||[])if(!allIds.has(r.run_id))fail("Orphan archived enumeration evidence");
 return out;
}
export function enumerationRecoveryTasks(shop,independent){
 return checkedRuns(shop,independent).flatMap(({run,p,cfg,scopes,primary})=>[...scopes].sort(([a],[b])=>a.localeCompare(b)).map(([scope,rows])=>({kind:"TenantEnumeration",reference:run.channel+":"+run.payout_id+":"+scope,channel:run.channel,connection:run.connection,payout:p,window:{from:cfg.from,to:cfg.to},scope,statement:scope===primary?null:JSON.parse(scopes.get(primary).find(r=>r.id===scope).body),expected:rows.map(r=>JSON.parse(r.body)).sort((a,b)=>a.id.localeCompare(b.id))})));
}
export async function observeTenantEnumeration(env,shop,t,progress=null,deps={}){
 try{const revision=deps.marketplaceConnectionRevision||marketplaceConnectionRevision;if(await revision(env,shop,t.channel)!==t.connection)fail("Marketplace connection changed");
 const credentials=t.channel==="amazon"?await (deps.amazonCredentials||amazonCredentials)(env,shop,t.connection):await (deps.providerReadCredentials||providerReadCredentials)(env,shop,t.channel,t.connection);
 const page=progress?.page??null,result=t.channel==="amazon"?await (deps.readAmazonGroupPage||readAmazonGroupPage)(credentials,t.payout,page):t.statement?await (deps.readTikTokStatementTransactions||readTikTokStatementTransactions)(credentials,t.statement,page):await (deps.readTikTokStatementPage||readTikTokStatementPage)(credentials,t.payout,t.window,page);
 const expected=new Map(t.expected.map(r=>[r.id,r])),seen=new Set(progress?.seen||[]),tokens=new Set(progress?.tokens||[]);
 if(!Array.isArray(result.rows)||result.rows.length>200||t.statement&&result.total!==expected.size)fail("Provider enumeration incomplete");
 for(const r of result.rows){if(seen.has(r.id)||!expected.has(r.id)||stable(expected.get(r.id))!==stable(r))fail("Provider transaction differs from archived evidence");seen.add(r.id);}
 if(await revision(env,shop,t.channel)!==t.connection)fail("Marketplace connection changed during recovery");
 if(result.nextPage!=null){if(typeof result.nextPage!=="string"||tokens.has(result.nextPage)||tokens.size>=1000)fail("Provider cursor repeated");tokens.add(result.nextPage);return {status:"Continue",continuation:{page:result.nextPage,seen:[...seen],tokens:[...tokens]}};}
 if(seen.size!==expected.size)fail("Provider transaction missing");
 return {status:"Match",reason:"All archived enumeration rows match current read-only provider evidence"};
 }catch{return {status:"Review",reason:"Marketplace enumeration differs, unavailable or incomplete"};}
}
export function tenantEnumerationStatements(db,shop,archive,live){
 const rows=live?.tables||{},pending=Object.fromEntries(Object.keys(specs).map(k=>[k,[]]));
 for(const {run,children} of checkedRuns(shop,archive)){
 const existing=(rows.account_enum_runs||[]).find(r=>key("account_enum_runs",r)===key("account_enum_runs",run));
 if(existing&&existing.run_id!==run.run_id)continue; // do not replace a newer run
 if(existing&&stable(existing)!==stable(run))fail("Existing enumeration state differs");
 if(!existing)pending.account_enum_runs.push(run);
 for(const [name,list] of Object.entries(children)){const old=(rows[name]||[]).filter(r=>r.run_id===run.run_id),by=new Map(list.map(r=>[key(name,r),r]));for(const r of old)if(!by.has(key(name,r))||stable(by.get(key(name,r)))!==stable(r))fail("Existing enumeration evidence differs");const present=new Set(old.map(r=>key(name,r)));for(const r of list)if(!present.has(key(name,r)))pending[name].push(r);}
 }
 const statements=[];
 for(const [name,list] of Object.entries(pending)){if(!list.length)continue;if(!Array.isArray(rows[name]))fail("Enumeration schema missing: "+name);
 const cols=specs[name],extract=k=>"json_extract(value,'$."+k+"')",runId=extract("run_id");
 // Abort, rather than skip, if a concurrent worker owns a run ID or creates a conflicting row.
 const guard=name==="account_enum_runs"?"NOT EXISTS(SELECT 1 FROM account_enum_runs WHERE run_id="+runId+") AND "+Object.keys(specs).slice(1).map(n=>"NOT EXISTS(SELECT 1 FROM "+n+" WHERE run_id="+runId+")").join(" AND "):"EXISTS(SELECT 1 FROM account_enum_runs WHERE run_id="+runId+" AND store_id="+String(shop.id)+" AND status='Matched') AND NOT EXISTS(SELECT 1 FROM account_enum_runs WHERE run_id="+runId+" AND store_id<>"+String(shop.id)+")";
 if(!Number.isSafeInteger(shop.id)||shop.id<1)fail("Invalid tenant identity");
 const sql="INSERT INTO "+name+" ("+cols.join(",")+") SELECT "+cols.map(k=>k==="run_id"?"CASE WHEN "+guard+" THEN "+runId+" ELSE NULL END":extract(k)).join(",")+" FROM json_each(?)";
 let chunk=[],size=2;const flush=()=>{if(chunk.length)statements.push(db.prepare(sql).bind(JSON.stringify(chunk)));chunk=[];size=2;};
 for(const row of list){const n=new TextEncoder().encode(JSON.stringify(row)).length+1;if(n>60000)fail("Enumeration row too large");if(size+n>60000)flush();chunk.push(row);size+=n;}flush();
 }return statements;
}
