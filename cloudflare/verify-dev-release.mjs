import assert from "node:assert/strict";
const base="https://storeengine-dev-web.pages.dev";
export async function verify(fetcher=fetch){
 const get=async(path)=>{const r=await fetcher(base+path,{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(r.status,200,path);return r;};
 const health=await (await get("/api/connection-health")).json();
 assert.equal(health.status,"ok");assert.equal(health.environment,"dev");assert.equal(health.initialized,true);
 assert(Array.isArray(await (await get("/api/directory")).json()));
 assert((await (await get("/admin.html")).text()).includes("searchAnalyticsRefresh"),"Stale admin frontend");
 assert((await (await get("/executive.html")).text()).includes("System health & recovery"),"Stale executive frontend");
}
if(process.argv[1]&&import.meta.url===new URL(process.argv[1],"file:").href){
 await verify();console.log("DEV live release verified");
}
