import assert from "node:assert/strict";
const base="https://storeengine-api.samar4250.workers.dev",origin="https://storeenginepk.pages.dev";
let last
for(let i=0;i<10;i++){
 try{
 const r=await fetch(base+'/api/auth/login-challenge',{method:'POST',headers:{Origin:origin,'X-NW-Request':'portal','Content-Type':'application/json'},body:'{}',cache:'no-store',redirect:'error'})
 console.log("challenge status",r.status)
 assert.equal(r.status,200)
 const v=await r.json()
 assert.equal(v.id?.length,36)
 assert.equal(v.publicKey?.length,88)
 assert.deepEqual(Object.keys(v).sort(),['id','publicKey'])
 assert.ok(r.headers.get("cache-control")?.includes("no-store"))
 console.log("Public challenge, no-store and response fields verified")
 last=null;break
 }catch(e){last=e;await new Promise(r=>setTimeout(r,12000))}
}
if(last)throw last