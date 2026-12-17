// QA-only provisioning. Never copy credentials, overwrite existing prices, or enable non-sandbox gateways.
import assert from "node:assert/strict";
import {chromium} from "playwright-core";
const targets={dev:"https://storeengine-dev-web.pages.dev",qa:"https://storeengine-qa-web.pages.dev"};
const expected=process.env.QA_EXPECTED_RELEASE;
const sessions=[];const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
let failed=false;
function report(id,status,detail){console.log("QA06_CONFIG "+JSON.stringify({id,status,detail}));if(status!=="Passed")failed=true;}
async function request(s,path,method="GET",body){const r=await fetch(s.base+"/api"+path,{method,headers:{Origin:s.base,"X-NW-Request":"portal",Authorization:"Bearer "+s.token,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});assert.ok(r.ok,path+" HTTP "+r.status);return r.status===204?null:r.json();}
async function login(target){const prefix=target.toUpperCase(),email=process.env[prefix+"_EXEC_EMAIL"],password=process.env[prefix+"_EXEC_PASSWORD"];assert.ok(email&&password,prefix+" Executive credentials missing");const base=targets[target],page=await browser.newPage();try{await page.goto(base+"/executive.html");await page.locator('input[name="email"]').fill(email);await page.locator('input[name="password"]').fill(password);const pending=page.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api/auth/owner/login"&&r.request().method()==="POST",{timeout:60000});await page.getByRole("button",{name:"Sign in",exact:true}).click();const r=await pending;assert.equal(r.status(),200,prefix+" Executive login");const data=await r.json();assert.ok(data.token&&!data.mfaRequired,prefix+" authorized session required");const s={base,token:data.token,target};sessions.push(s);return s;}finally{await page.close();}}
try{
 assert.match(expected||"",/^[a-f0-9]{40}$/);const release=await fetch(targets.qa+"/buildzy-release.json",{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.ok(release.ok);assert.equal((await release.json()).commit,expected,"QA deployment changed; no configuration writes");
 const qa=await login("qa");const access=await request(qa,"/owner/access");
 try{assert.ok(access.primary===true||access.permissions?.includes("payments.manage"),"QA payments.manage permission required");const providers=await request(qa,"/owner/payment-providers");console.log("QA06_PROVIDER "+JSON.stringify(providers.map(p=>({adapter:p.adapterId,environment:p.environment,checkoutMode:p.checkoutMode,credentialsConfigured:p.credentialsConfigured===true,connectionVerified:!!p.connectionVerifiedAt}))));
 const methods=await request(qa,"/owner/payment-methods");
 console.log("METHODS",JSON.stringify(methods.filter(m=>m.adapterId==="safepay"||m.type==="api").map(m=>({adapter:m.adapterId,keys:Object.keys(m),ready:m.apiReady,runtime:m.apiRuntimeReady,enabled:m.enabled,country:m.country,mode:m.checkoutMode}))));
 console.log("FIELDS",Object.keys(providers.find(p=>p.adapterId==="safepay")||{}).join(","));
 }catch(e){report("SAFE-PAY","Blocked",String(e.message).split("\n")[0]);}
}catch(e){report("SETUP","Blocked",String(e.message).split("\n")[0]);}
finally{for(const s of sessions)await request(s,"/auth/owner/logout","POST").catch(()=>{});await browser.close();if(failed)process.exitCode=1;}
