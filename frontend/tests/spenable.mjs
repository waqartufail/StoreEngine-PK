// QA-only provisioning. Never copy credentials, overwrite existing prices, or enable non-sandbox gateways.
import assert from "node:assert/strict";
import {chromium} from "playwright-core";
const targets={qa:"https://storeengine-qa-web.pages.dev"};
const expected=process.env.QA_EXPECTED_RELEASE;
const apiKey=process.env.QA_KEY,secretKey=process.env.QA_SECRET;
delete process.env.QA_KEY;delete process.env.QA_SECRET;
if(!apiKey||!secretKey)throw Error("Missing QA sandbox inputs");
const sessions=[];const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
let failed=false;
function report(id,status,detail){console.log("QA06_CONFIG "+JSON.stringify({id,status,detail}));if(status!=="Passed")failed=true;}
async function request(s,path,method="GET",body){const r=await fetch(s.base+"/api"+path,{method,redirect:"error",headers:{Origin:s.base,"X-NW-Request":"portal",Authorization:"Bearer "+s.token,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});if(!r.ok){
 if(r.headers.has("x-buildzy-d1-quota"))throw Error("D1 quota exhausted; retry in "+r.headers.get("retry-after"));const err=await r.json().catch(()=>({}));
 const msg=String(err.message||"");
 const reason=msg.includes("payment encryption is not configured")?"Payment encryption unavailable":/quota|D1|database limit/i.test(msg)?"Database quota":/maintenance/i.test(msg)?"Maintenance":/Safepay rejected/i.test(msg)?"Sandbox rejected credentials":/payment.*unavailable/i.test(msg)?"Payment unavailable":"Request rejected";
 throw Error(method+" "+path+" HTTP "+r.status+" "+reason);
 }return r.status===204?null:r.json();}
async function login(target){const prefix=target.toUpperCase(),email=process.env[prefix+"_EXEC_EMAIL"],password=process.env[prefix+"_EXEC_PASSWORD"];assert.ok(email&&password,prefix+" Executive credentials missing");const base=targets[target],page=await browser.newPage();try{await page.goto(base+"/executive.html");await page.locator('input[name="email"]').fill(email);await page.locator('input[name="password"]').fill(password);const pending=page.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api/auth/owner/login"&&r.request().method()==="POST",{timeout:60000});await page.getByRole("button",{name:"Sign in",exact:true}).click();const r=await pending;if(r.status()!==200)throw Error("QA login HTTP "+r.status()+" quota "+(r.headers()["x-buildzy-d1-quota"]||"no")+" retry "+(r.headers()["retry-after"]||"none"));const data=await r.json();assert.ok(data.token&&!data.mfaRequired,prefix+" authorized session required");const s={base,token:data.token,target};sessions.push(s);return s;}finally{await page.close();}}
try{
 assert.match(expected||"",/^[a-f0-9]{40}$/);const release=await fetch(targets.qa+"/buildzy-release.json",{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.ok(release.ok);assert.equal((await release.json()).commit,expected,"QA deployment changed; no configuration writes");
 const qa=await login("qa");const access=await request(qa,"/owner/access");
 try{assert.ok(access.primary===true||access.permissions?.includes("payments.manage"),"QA payments.manage permission required");
 console.log("QA owner permission checked");const list=()=>request(qa,"/owner/payment-providers");
 const matches=rows=>rows.filter(p=>p.adapterId==="safepay"&&p.environment==="sandbox"&&p.checkoutMode==="embedded");
 let providers=await list();
 console.log('Existing embedded sandbox count',matches(providers).length);let [p]=matches(providers);
 assert.ok(matches(providers).length<=1,"Ambiguous Safepay sandbox selection");
 if(!p){
   assert.ok(!providers.some(v=>v.adapterId==="safepay"),"Existing Safepay configuration preserved");
   const rows=await request(qa,"/owner/payment-providers","PUT",{
    action:"save",name:"Safepay QA",adapterId:"safepay",environment:"sandbox",
    auth:"API Key",checkoutMode:"embedded",requestedEnabled:false,
    credentials:{apiKey,secretKey}
   });
   assert.ok(matches(rows).length===1,"Expected a single QA sandbox");
   [p]=matches(rows);
 }
 assert.ok(p.id&&p.credentialsConfigured&&!p.credentialVault,"Expected sealed QA credentials");
 const test=await request(qa,"/owner/payment-providers/test","POST",{id:p.id});
 assert.ok(test.authenticated&&test.environment==="sandbox","Sandbox authentication failed");
 report("SAFE-PAY-CONNECTION","Passed","QA-only Safepay sandbox authenticated");
 const [now]=matches(await list());assert.ok(now.id===p.id&&now.updatedAt===p.updatedAt&&now.connectionVerifiedAt,"Connection changed");
 const methods=await request(qa,"/owner/payment-methods");
 const target=m=>m.providerId===p.id&&m.type==="api"&&m.adapterId==="safepay"&&m.checkoutMode==="embedded"&&m.apiReady&&m.apiRuntimeReady&&(m.country||"PK")==="PK";
 assert.ok(methods.filter(target).length===1,"QA payment runtime or connection unavailable");
 if(!methods.find(target).enabled){
  const again=await request(qa,"/owner/payment-methods");
  assert.ok(JSON.stringify(methods)===JSON.stringify(again),"Payment configuration changed");
  await request(qa,"/owner/payment-methods","PUT",{methods:methods.map(m=>target(m)?{...m,enabled:true,country:"PK"}:m)});
 }
 const saved=await request(qa,"/owner/payment-methods");
 assert.ok(saved.some(m=>target(m)&&m.enabled),"QA method inactive");
 for(const m of methods.filter(m=>!target(m)))assert.ok(saved.some(s=>s.kind===m.kind&&s.enabled===m.enabled),"Unrelated method changed");
 report("SAFE-PAY","Passed","QA sandbox embedded checkout enabled");
 }catch(e){report("SAFE-PAY","Blocked",String(e.message).split("\n")[0]);}
}catch(e){report("SETUP","Blocked",String(e.message).split("\n")[0]);}
finally{for(const s of sessions)await request(s,"/auth/owner/logout","POST").catch(()=>{});await browser.close();if(failed)process.exitCode=1;}
