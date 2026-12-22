const base="https://storeengine-qa-web.pages.dev"
for(const path of ["/buildzy-release.json","/api/connection-health","/api/stores/qa-auth-50889218181-1-qa-verify","/api/registration-markets"]){
const r=await fetch(base+path,{headers:{Origin:base,'X-NW-Request':'portal'},redirect:'error',signal:AbortSignal.timeout(16000)})
const j=await r.json().catch(()=>({}));console.log("READ",path,r.status,j.environment,j.commit,j.initialized,r.headers.get("retry-after"),r.status>=400?String(j.message||'').slice(0,135):'')
if(path.includes('/stores/')&&r.ok)console.log("PUBLIC",j.brand?.slug,j.products?.length)
}