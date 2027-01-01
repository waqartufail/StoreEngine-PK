import {bindingKey} from "./d1Metrics.mjs";
import {archiveVerificationStatus} from "./sqlArchiveManagement.mjs";
import {backupNamespace} from "./workspaceBackups.mjs";
import {validateWorkspaceIdentities} from "./recoveryIdentity.mjs";
import {reconciliationView,advanceReconciliation,assertRecoveryReconciled} from "./recoveryReconciliation.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const MIN_DRAIN=20*60*1000,uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const schema=[
"CREATE TABLE IF NOT EXISTS buildzy_cutover_control(id INTEGER PRIMARY KEY CHECK(id=1),environment TEXT NOT NULL,phase TEXT NOT NULL,revision INTEGER NOT NULL,recovery_id TEXT NOT NULL,frozen_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,archive_digest TEXT NOT NULL,review_reference TEXT NOT NULL,last_action TEXT NOT NULL)",
"CREATE TABLE IF NOT EXISTS buildzy_cutover_history(id INTEGER PRIMARY KEY AUTOINCREMENT,revision INTEGER NOT NULL,phase TEXT NOT NULL,recovery_id TEXT NOT NULL,at INTEGER NOT NULL,archive_digest TEXT NOT NULL,review_reference TEXT NOT NULL,action TEXT NOT NULL)",
"CREATE TRIGGER IF NOT EXISTS buildzy_cutover_history_update AFTER UPDATE ON buildzy_cutover_control BEGIN INSERT INTO buildzy_cutover_history(revision,phase,recovery_id,at,archive_digest,review_reference,action) VALUES(NEW.revision,NEW.phase,NEW.recovery_id,NEW.updated_at,NEW.archive_digest,NEW.review_reference,NEW.last_action); END"
];
const empty=()=>({phase:"Original",revision:0,recovery_id:"",frozen_at:0,archive_digest:"",review_reference:"",updated_at:0});
// The hint chooses a query, never a cached cutover decision. On older
// databases avoid repeatedly throwing for an optional control table.
// A new table (including an empty one) must be detected on the next call.
const checkSchemaFirst=new WeakSet();
export async function readCutover(db){
 const key=bindingKey(db);
 if(checkSchemaFirst.has(key)){
  try{
   const row=await db.prepare("SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE name='buildzy_cutover_control' COLLATE NOCASE) AS present").first();
   if(row?.present===0)return empty();
  }catch(e){
   // Some bindings disallow schema introspection. Keep the direct read
   // authoritative and propagate any control read failure below.
   if(!/not authorized|access .*prohibited|no such table:\s*sqlite_master\b/i.test(String(e)))throw e;
  }
  checkSchemaFirst.delete(key);
 }
 let state;
 try{state=await db.prepare("SELECT * FROM buildzy_cutover_control WHERE id=1").first();}
 catch(e){
  if(!/no such table:\s*buildzy_cutover_control\b/i.test(String(e)))throw e;
  checkSchemaFirst.add(key);
  return empty();
 }
 if(!state)fail("Database cutover control is incomplete.",503);
 return state;
}
export async function initCutover(env){const db=env.DB;for(const q of schema)await db.prepare(q).run();await db.prepare("INSERT OR IGNORE INTO buildzy_cutover_control VALUES(1,?,'Original',0,'',0,0,'','','Initialize')").bind(backupNamespace(env)).run();}
export function isFrozen(state){return ["Maintenance","CandidateMaintenance"].includes(state.phase);}
export function assertCutoverState(state,environment){if(!["Original","Maintenance","CandidateMaintenance","RecoveryActive"].includes(state.phase)||state.environment&&state.environment!==environment||state.phase!=="Original"&&!uuid.test(state.recovery_id))fail("Invalid database cutover state; traffic blocked.",503);}
async function marker(env,state){if(!env.RECOVERY_DB||env.RECOVERY_DB===env.DB)fail("Separate recovery database binding required.",503);const existing=await readCutover(env.RECOVERY_DB);if(existing.environment||existing.revision!==0)fail("Recovery binding points to a control database.",409);let m;try{m=await env.RECOVERY_DB.prepare("SELECT environment,recovery_id FROM buildzy_recovery_marker WHERE id=1").first();}catch{fail("Recovery database identity marker missing.",409);}if(m?.environment!==backupNamespace(env)||m.recovery_id!==state.recovery_id)fail("Recovery database identity mismatch.",409);return m;}
export async function routedEnvironment(env,state){if(state.phase==="Original")return env;assertCutoverState(state,backupNamespace(env));if(isFrozen(state))fail("Database recovery maintenance is in progress.",503);await marker(env,state);return {...env,DB:env.RECOVERY_DB,RECOVERY_CONTROL_DB:env.DB};}
export async function cutoverView(env){const r=await readCutover(env.DB),environment=backupNamespace(env);assertCutoverState(r,environment);let history=[];if(r.environment)history=(await env.DB.prepare("SELECT revision,phase,recovery_id,at,archive_digest,review_reference,action FROM buildzy_cutover_history ORDER BY id DESC LIMIT 50").all()).results;return {environment,phase:r.phase,revision:r.revision,recoveryId:r.recovery_id||null,frozenAt:r.frozen_at||null,updatedAt:r.updated_at||null,archiveDigest:r.archive_digest||null,reviewReference:r.review_reference||null,configured:!!env.RECOVERY_DB&&typeof env.CUTOVER_CONTROL_SECRET==="string"&&env.CUTOVER_CONTROL_SECRET.length>=32,history,reconciliation:await reconciliationView(env,r)};}
export async function authorizeCutover(env,provided){const secret=env.CUTOVER_CONTROL_SECRET;if(env.CUTOVER_OPERATIONS_ENABLED!=="true"||typeof secret!=="string"||secret.length<32||typeof provided!=="string"||provided.length>4096)fail("Cutover operator access unavailable.",403);const enc=new TextEncoder(),a=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(secret))),b=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(provided)));let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];if(diff)fail("Cutover operator access unavailable.",403);}
export function validateTransition(state,b,now=Date.now()){if(!Number.isSafeInteger(b.revision)||b.revision!==state.revision)fail("Cutover revision changed.",409);if(b.action==="freeze"){if(state.phase!=="Original"||!uuid.test(b.recoveryId)||b.confirmation!=="FREEZE-"+b.recoveryId)fail("Invalid freeze confirmation.",409);return "Maintenance";}if(b.recoveryId!==state.recovery_id||!uuid.test(b.recoveryId))fail("Recovery identity changed.",409);if(b.action==="stage"){if(state.phase!=="Maintenance"||now-state.frozen_at<MIN_DRAIN||b.confirmation!=="STAGE-"+b.recoveryId||!/^sha256:[a-f0-9]{64}$/.test(b.archiveDigest||"")||b.drained!==true)fail("Maintenance drain, verified archive digest and explicit stage confirmation required.",409);return "CandidateMaintenance";}if(b.action==="release"){if(state.phase!=="CandidateMaintenance"||b.confirmation!=="RELEASE-"+b.recoveryId||typeof b.reviewReference!=="string"||!/^[A-Za-z0-9._:/-]{8,160}$/.test(b.reviewReference)||b.reconciled!==true)fail("Independent reconciliation and explicit release required.",409);return "RecoveryActive";}if(b.action==="rollback"){if(!isFrozen(state)||b.confirmation!=="ROLLBACK-"+b.recoveryId)fail("Rollback allowed only before recovery traffic is released.",409);return "Original";}fail("Unknown cutover action.");}
// The protected verification workflow authenticates the ZIP digest and encrypted SQL.
export async function verifyPreCutoverArchive(env,state,b,inspect=archiveVerificationStatus){
 if(!Number.isSafeInteger(b.archiveId)||b.archiveId<1)fail("Supply an independently authenticated SQL archive ID.",409);
 const a=await inspect(env,b.archiveId);
 const earliest=state.frozen_at+MIN_DRAIN;
 if(a?.id!==b.archiveId||a.expired||a.workflowStatus!=="completed"||a.workflowConclusion!=="success"||a.digest!==b.archiveDigest||a.verification!=="Encrypted SQL authenticated by protected verification workflow"||!a.verificationRunUrl||!Number.isFinite(Date.parse(a.createdAt))||Date.parse(a.createdAt)<earliest||!Number.isFinite(Date.parse(a.verifiedAt))||Date.parse(a.verifiedAt)<Date.parse(a.createdAt)||Date.parse(a.verifiedAt)>Date.now()+60000)fail("A fresh independently authenticated post-drain SQL archive is required.",409);
 return "artifact:"+a.id;
}
async function clearRestoredSessions(db){const names=(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('auth_sessions','admin_presence','portal_mfa_challenge','portal_mfa_session','portal_trusted_device','portal_trusted_session')").all()).results.map(x=>x.name);if(!names.includes("auth_sessions"))fail("Recovery auth schema unavailable.",409);await db.batch(names.map(n=>db.prepare("DELETE FROM "+n)));}
async function verifyCandidate(env,state,readWorkspace){await marker(env,state);const snapshot=await readWorkspace(env.RECOVERY_DB,{summaryOnly:true});if(!snapshot?.data?.executive?.email||!Array.isArray(snapshot.data.stores)||!Number.isSafeInteger(snapshot.revision))fail("Recovery workspace health check failed.",409);const source=await readWorkspace(env.DB,{summaryOnly:true});if(!source||source.data.executive.email!==snapshot.data.executive.email)fail("Primary Executive identity differs in recovery database.",409);const full=await readWorkspace(env.RECOVERY_DB);if(!full||full.revision!==snapshot.revision)fail("Recovery workspace changed during integrity validation.",409);validateWorkspaceIdentities(full.data);return {revision:snapshot.revision,stores:snapshot.data.stores.length};}
export async function executeCutover(env,b,readWorkspace,deps={}){await initCutover(env);const db=env.DB,environment=backupNamespace(env),state=await readCutover(db);assertCutoverState(state,environment);if(b.action==="reconcile"){await marker(env,state);return {...await cutoverView(env),reconciliation:await advanceReconciliation(env,state,b,readWorkspace)};}const next=validateTransition(state,b),now=Date.now();if(b.action==="release"){await assertRecoveryReconciled(env,state,readWorkspace);const m=/^artifact:([1-9]\d{0,15})$/.exec(state.review_reference);if(!m)fail("Verified archive reference missing; restage recovery.",409);await verifyPreCutoverArchive(env,state,{archiveId:Number(m[1]),archiveDigest:state.archive_digest},deps.archiveVerificationStatus||archiveVerificationStatus);}let health=null,archiveReference="";if(b.action==="stage")archiveReference=await verifyPreCutoverArchive(env,state,b,deps.archiveVerificationStatus||archiveVerificationStatus);if(b.action==="freeze"){await marker(env,{recovery_id:b.recoveryId});}if(b.action==="stage"||b.action==="release"){health=await verifyCandidate(env,state,readWorkspace);if(b.action==="stage")await clearRestoredSessions(env.RECOVERY_DB);}
const recoveryId=b.action==="freeze"?b.recoveryId:state.recovery_id,archive=b.action==="stage"?b.archiveDigest:state.archive_digest,review=b.action==="release"?b.reviewReference:b.action==="stage"?archiveReference:state.review_reference;
const r=await db.prepare("UPDATE buildzy_cutover_control SET phase=?,revision=revision+1,recovery_id=?,frozen_at=?,updated_at=?,archive_digest=?,review_reference=?,last_action=? WHERE id=1 AND revision=? AND phase=? RETURNING revision").bind(next,next==="Original"?"":recoveryId,b.action==="freeze"?now:state.frozen_at,now,b.action==="freeze"?"":archive,b.action==="freeze"?"":review,b.action,state.revision,state.phase).first();if(!r)fail("Concurrent cutover change; inspect status before retry.",409);return {...await cutoverView(env),health};}
