import {quotaError} from "./d1Budget.mjs";
import {ensureSchema} from "./staticCache.mjs";
// No automatic retries for mutations. No credentials or request bodies in logs.
const retryable=new Set([500,502,503,504]);
export async function recoverRead(send,{attempts=3,wait=ms=>new Promise(r=>setTimeout(r,ms)),onRecovery=()=>{}}={}){
 let last,failed=0;
 for(let i=0;i<attempts;i++){
  try{
   const response=await send();
   if(!retryable.has(response.status)||response.headers?.get?.("Retry-After")||i===attempts-1){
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
  }catch(error){if(quotaError(error))return {status:"unavailable",reason:"daily_capacity",attempts:i+1};if(i<2)await new Promise(r=>setTimeout(r,150*2**i));}
 }
 return {status:"unavailable",reason:"database_unreachable",attempts:3};
}
export async function monitorService(env,now=Date.now()){
 const probe=await probeDatabase(env.DB);
 const observation={...probe,checkedAt:new Date(now).toISOString()};
 if(!env.DB)return observation;
 try{
  await ensureSchema(env.DB,"service_health",()=>env.DB.prepare("CREATE TABLE IF NOT EXISTS service_health (id INTEGER PRIMARY KEY CHECK(id=1), status TEXT NOT NULL, reason TEXT NOT NULL, checked_at TEXT NOT NULL, incidents INTEGER NOT NULL DEFAULT 0, recoveries INTEGER NOT NULL DEFAULT 0)").run());
  await env.DB.prepare("INSERT INTO service_health(id,status,reason,checked_at,incidents,recoveries) VALUES(1,?,?,?, ?,0) ON CONFLICT(id) DO UPDATE SET incidents=service_health.incidents+CASE WHEN service_health.status='ok' AND excluded.status!='ok' THEN 1 ELSE 0 END,recoveries=service_health.recoveries+CASE WHEN service_health.status!='ok' AND excluded.status='ok' THEN 1 ELSE 0 END,status=excluded.status,reason=excluded.reason,checked_at=excluded.checked_at").bind(probe.status,probe.reason,observation.checkedAt,probe.status==="ok"?0:1).run();
 }catch{/* D1-wide outage cannot be recorded in D1; scheduled log remains available. */}
 console.log("Buildzy scheduled health",JSON.stringify(observation));
 return observation;
}
export async function healthHistory(db){
 try{return await db.prepare("SELECT status,reason,checked_at,incidents,recoveries FROM service_health WHERE id=1").first();}catch{return null;}
}

export function createCircuit({threshold=3,cooldown=10000,now=Date.now}={}){
 let failures=0,until=0,probing=false;
 return {
  async run(send,{probe=false}={}){
   if(until&&now()<until&&!probe)return new Response(JSON.stringify({message:"Service recovering. Please retry shortly."}),{status:503,headers:{"Content-Type":"application/json","Retry-After":"10","Cache-Control":"no-store"}});
   if(until&&probing)return new Response(JSON.stringify({message:"Recovery probe in progress."}),{status:503,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
   const half=!!until;if(half)probing=true;
   const failed=()=>{if(++failures>=threshold||half)until=now()+cooldown;};
   try{const res=await send();if(retryable.has(res.status))failed();else if(res.ok){failures=0;until=0;}else if(half){until=now()+cooldown;}return res;}
   catch(e){failed();throw e;}finally{if(half)probing=false;}
  },
  status(){return {state:until?(now()<until?"open":"half-open"):"closed",failures};}
 };
}
export function criticalAlert(live,history,now=Date.now()){
 if(live?.status!=="ok")return {severity:"critical",message:"Database health check failed."};
 if(!history?.checked_at||now-Date.parse(history.checked_at)>15*60000)return {severity:"warning",message:"Scheduled health observation missing or stale."};
 if(history.status!=="ok")return {severity:"warning",message:"Live service recovered; scheduled confirmation pending."};
 return {severity:"normal",message:"No active database incident."};
}
