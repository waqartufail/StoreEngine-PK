// No automatic retries for mutations. No credentials or request bodies in logs.
const retryable=new Set([500,502,503,504]);
export async function recoverRead(send,{attempts=3,wait=ms=>new Promise(r=>setTimeout(r,ms)),onRecovery=()=>{}}={}){
 let last,failed=0;
 for(let i=0;i<attempts;i++){
  try{
   const response=await send();
   if(!retryable.has(response.status)||i===attempts-1){
    if(failed&&response.ok)onRecovery(failed);
    return response;
   }
   last=response;failed++;
  }catch(e){failed++;if(i===attempts-1){if(last)return last;throw e;}}
  if(last){try{await last.body?.cancel();}catch{}last=null;}
  await wait(180*2**i);
 }
 throw Error("Service unavailable");
}
export async function probeDatabase(db){
 if(!db)return {status:"unavailable",reason:"binding_missing"};
 for(let i=0;i<3;i++){
  try{
   const row=await db.prepare("SELECT 1 AS connected").first();
   if(row?.connected!==1)throw Error("Unavailable");
   const meta=await db.prepare("SELECT revision FROM workspace_meta WHERE id=1").first();
   return {status:meta?"ok":"unavailable",reason:meta?"healthy":"not_initialized",attempts:i+1};
  }catch{if(i<2)await new Promise(r=>setTimeout(r,150*2**i));}
 }
 return {status:"unavailable",reason:"database_unreachable",attempts:3};
}
export async function monitorService(env,now=Date.now()){
 const probe=await probeDatabase(env.DB);
 const observation={...probe,checkedAt:new Date(now).toISOString()};
 if(!env.DB)return observation;
 try{
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS service_health (id INTEGER PRIMARY KEY CHECK(id=1), status TEXT NOT NULL, reason TEXT NOT NULL, checked_at TEXT NOT NULL, incidents INTEGER NOT NULL DEFAULT 0, recoveries INTEGER NOT NULL DEFAULT 0)").run();
  await env.DB.prepare("INSERT INTO service_health(id,status,reason,checked_at,incidents,recoveries) VALUES(1,?,?,?, ?,0) ON CONFLICT(id) DO UPDATE SET incidents=service_health.incidents+CASE WHEN service_health.status='ok' AND excluded.status!='ok' THEN 1 ELSE 0 END,recoveries=service_health.recoveries+CASE WHEN service_health.status!='ok' AND excluded.status='ok' THEN 1 ELSE 0 END,status=excluded.status,reason=excluded.reason,checked_at=excluded.checked_at").bind(probe.status,probe.reason,observation.checkedAt,probe.status==="ok"?0:1).run();
 }catch{/* D1-wide outage cannot be recorded in D1; scheduled log remains available. */}
 console.log("Buildzy scheduled health",JSON.stringify(observation));
 return observation;
}
export async function healthHistory(db){
 try{return await db.prepare("SELECT status,reason,checked_at,incidents,recoveries FROM service_health WHERE id=1").first();}catch{return null;}
}
