import assert from "node:assert/strict"
const host="https://storeengine-qa-web.pages.dev"
for(const path of ["/buildzy-release.json","/api/connection-health","/api/registration-markets","/api/auth/owner/google","/api/owner/access","/api/admin/orders"]){
try{const get=async()=>{const r=await fetch(host+path,{signal:AbortSignal.timeout(20000),redirect:"error",headers:{Origin:host,"X-NW-Request":"portal"}}); const d=await r.json();console.log('LIVE',path,r.status,r.headers.get("x-buildzy-environment"));return {code:r.status,d}}
const {code,d}=await get()
assert.equal(code,["/api/owner/access","/api/admin/orders"].includes(path)?401:200)
if(path.includes("release"))assert.equal(d.commit,"e80e32d4d25efa67e9de54a7e3c6a3fd8ff7f6a0")
if(path.includes("connection-health")){assert.equal(d.environment,"qa");assert.equal(d.initialized,true)}
if(path.includes("google")){assert.equal(d.authOrigin,host);assert.ok(d.firebaseApiKey)}
if(path.includes("markets"))assert.ok(d.length>0)
}catch(e){console.log("READ FAILURE",path,e.message.slice(0,96));process.exitCode=1}}