import assert from "node:assert/strict";
const base="https://storeengine-dev-web.pages.dev";
export async function verify(fetcher=fetch){
 const get=async(path)=>{const r=await fetcher(base+path,{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(r.status,200,path);return r;};
 const health=await (await get("/api/connection-health")).json();
 assert.equal(health.status,"ok");assert.equal(health.environment,"dev");assert.equal(health.initialized,true);
 const google=await (await get("/api/auth/owner/google")).json();assert.equal(typeof google.clientId,"string","Google discovery response invalid");assert.equal(google.clientId,"582001343040-thuat59j0c7lc6o7nfc27scu7l1t5oh2.apps.googleusercontent.com","DEV OAuth client must match Firebase provider");
 const unauthorized=await fetcher(base+"/api/admin/settings",{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(unauthorized.status,401,"Admin settings without session must return HTTP 401");assert.equal(typeof (await unauthorized.json()).message,"string");
 const directory=await (await get("/api/directory")).json();assert(Array.isArray(directory),"Invalid directory response");
 const samples=[];
 for(const shop of directory.slice(0,5)){
  assert.match(shop.slug,/^[a-z0-9-]+$/);
  for(const suffix of ["","/revision","/seo"]){const start=performance.now();const response=await get("/api/stores/"+shop.slug+suffix);await response.json();samples.push({route:suffix||"catalog",wallMs:Math.round(performance.now()-start)});}
 }
 console.log("DEV storefront latency samples (wall time, not CPU):",JSON.stringify(samples));
 if(process.env.REQUIRE_PARTITIONS==="1"){const worker=await fetcher("https://storeengine-api-dev.samar4250.workers.dev/health",{signal:AbortSignal.timeout(15000)});assert.equal(worker.status,200);assert.equal(worker.headers.get("X-Buildzy-Storage"),"partitioned","DEV partition migration not activated");assert(directory.length>0,"No active DEV store to verify");}
 const checkFrontend=async(path,marker)=>{
  const html=await (await get(path)).text();
  if(html.includes(marker))return;
  const sources=[...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>new URL(m[1],base+path)).filter(u=>u.origin===base);
  for(const src of sources.slice(0,20)){if((await (await get(src.pathname+src.search)).text()).includes(marker))return;}
  throw Error("Frontend marker missing: "+path+" ["+marker+"]");
 };
 const expected=process.env.GITHUB_SHA;
 if(expected){const release=await (await get("/buildzy-release.json?commit="+expected)).json();assert.equal(release.commit,expected,"Stale Pages deployment");}
 // A missing public promo asset exercises the deployed Worker route without
 // uploading data or needing a merchant account.
 const promo=await fetcher(base+"/api/media/"+"0".repeat(64),{cache:"no-store",signal:AbortSignal.timeout(15000)});
 assert.equal(promo.status,404,"Promo media route returned an unexpected status");
 assert.equal(await promo.text(),"Media not found","Promo media Worker has not yet been deployed");
 await checkFrontend("/index.html","bzPriceSlider");
 await checkFrontend("/index.html","shareStyle");
 await checkFrontend("/admin.html","searchAnalyticsRefresh");
 await checkFrontend("/admin.html","Public API Management");
 await checkFrontend("/admin.html","Webhook Management");
 await checkFrontend("/admin.html","Developer Center");
 await checkFrontend("/admin.html","Application Marketplace");
 await checkFrontend("/admin.html","AI Center");
 await checkFrontend("/admin.html","ML forecasting");
 await checkFrontend("/executive.html","AI provider configuration and diagnostics");
 const aiDenied=await fetcher(base+"/api/admin/ai-center",{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(aiDenied.status,401);
 const aiOwnerDenied=await fetcher(base+"/api/owner/ai-provider",{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(aiOwnerDenied.status,401);
 for(const path of ["/api/admin/app-marketplace","/api/owner/app-marketplace"]){const denied=await fetcher(base+path,{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(denied.status,401);}
 const devManifest=await (await get("/api/developer/manifest")).json();assert.equal(devManifest.environment,"dev");assert.equal(devManifest.authorization.challengeMethod,"S256");assert.equal(devManifest.authorization.browserConsent,true);assert.equal(devManifest.authorization.authorizationEndpoint,base+"/admin.html");assert.equal(devManifest.authorization.refreshRotation,true);for(const [key,marker] of [["javascript","authorizationUrl"],["python","authorization_url"],["guide","Browser authorization"]]){const path=new URL(devManifest.sdk[key]);assert.equal(path.origin,base);assert.ok((await (await get(path.pathname)).text()).includes(marker));}
 const demo=await fetcher(base+"/api/developer/sandbox",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({operation:"products"}),signal:AbortSignal.timeout(15000)});assert.equal(demo.status,200);assert.equal((await demo.json()).synthetic,true);
 const hookDenied=await fetcher(base+"/api/admin/webhooks",{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(hookDenied.status,401,"Webhook management requires Admin authentication");
 const publicSpec=await (await get("/api/v1/openapi.json")).json();assert.equal(publicSpec.openapi,"3.1.0");assert.equal(publicSpec.servers[0].url,base+"/api/v1");assert.ok(publicSpec.paths["/orders/quote"].post);assert.ok(publicSpec.paths["/inventory/{id}"].patch);
 const apiDenied=await fetcher(base+"/api/v1/products",{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(apiDenied.status,401);assert.match(apiDenied.headers.get("WWW-Authenticate")||"",/Bearer/);assert.ok(apiDenied.headers.get("X-Request-Id"));assert.equal((await apiDenied.json()).error.code,401);
 const manifestResponse=await get("/buildzy-mobile.webmanifest?role=admin");assert.match(manifestResponse.headers.get("Content-Type"),/application\/manifest\+json/);const manifest=await manifestResponse.json();assert.equal(manifest.start_url,"/admin.html");assert.equal(manifest.display,"standalone");const mobileWorker=await get("/buildzy-mobile-sw.js");assert.equal(mobileWorker.headers.get("Service-Worker-Allowed"),"/");assert.match(await mobileWorker.text(),/You are offline/);for(const i of manifest.icons){const png=new Uint8Array(await (await get(i.src)).arrayBuffer());assert.deepEqual([...png.slice(0,8)],[137,80,78,71,13,10,26,10]);}
 // Live private portal CSS must be present in the published artifact, not only in JS class names.
 const adminHtml=await (await get("/admin.html")).text();
 const inlineCss=[...adminHtml.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).join("\n");
 let portalCss=inlineCss;
 for(const m of adminHtml.matchAll(/<link\b[^>]*>/gi)){if(!/rel=["\x27]stylesheet["\x27]/i.test(m[0]))continue;const href=m[0].match(/href=["\x27]([^"\x27]+)["\x27]/i)?.[1];if(!href)continue;const u=new URL(href,base);if(u.origin===base)portalCss+="\n"+await (await get(u.pathname+u.search)).text();}
 for(const marker of [".bzBulkImportEditor",".bzBulkImportSubmit",".bzChannelOrdersTable",".bzCertificateHeroBadge",".bzCertificateDetailGrid",".bzCertificateEmbedded"])assert.ok(portalCss.includes(marker),"Published Admin stylesheet missing "+marker);
 console.log("Live Admin bulk import and table CSS present");
 await checkFrontend("/executive.html","System health & recovery");
}
if(process.argv[1]&&import.meta.url===new URL(process.argv[1],"file:").href){
 await verify();console.log("DEV live release verified");
}
