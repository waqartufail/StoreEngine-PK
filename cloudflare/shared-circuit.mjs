// Shared outage state independent of merchant workspace. Fail open if D1 itself is unreachable.
export async function sharedCircuit(db,send,{now=Date.now,threshold=3,cooldown=10000}={}){
 if(!db)return send();
 const t=now();let lease=false;
 try{
  await db.prepare("CREATE TABLE IF NOT EXISTS service_circuit (id INTEGER PRIMARY KEY CHECK(id=1), failures INTEGER NOT NULL DEFAULT 0, until_ms INTEGER NOT NULL DEFAULT 0, lease_ms INTEGER NOT NULL DEFAULT 0)").run();
  await db.prepare("INSERT OR IGNORE INTO service_circuit(id) VALUES(1)").run();
  const row=await db.prepare("SELECT failures,until_ms,lease_ms FROM service_circuit WHERE id=1").first();
  const unavailable=()=>Response.json({message:"Service recovering. Retry shortly."},{status:503,headers:{"Retry-After":"10","Cache-Control":"no-store"}});
  if(row.until_ms>t)return unavailable();
  if(row.until_ms){
   const result=await db.prepare("UPDATE service_circuit SET lease_ms=? WHERE id=1 AND until_ms>0 AND until_ms<=? AND lease_ms<=?").bind(t+30000,t,t).run();
   if(!result.meta?.changes)return unavailable();
   lease=true;
  }
 }catch{return send();}
 const failure=async()=>{try{await db.prepare("UPDATE service_circuit SET failures=failures+1,until_ms=CASE WHEN failures+1>=? OR until_ms>0 THEN ? ELSE 0 END,lease_ms=0 WHERE id=1").bind(threshold,now()+cooldown).run();}catch{}};
 try{
  const res=await send();
  if([500,502,503,504].includes(res.status))await failure();
  else if(res.ok){try{await db.prepare("UPDATE service_circuit SET failures=0,until_ms=0,lease_ms=0 WHERE id=1").run();}catch{}}
  else if(lease)await failure();
  return res;
 }catch(e){await failure();throw e;}
}
