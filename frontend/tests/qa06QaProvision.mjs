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
 const dev=await login("dev"),qa=await login("qa");const source=await request(dev,"/owner/fees"),access=await request(qa,"/owner/access");
 const initial=await request(qa,"/owner/fees");const tiers=["Launch","Momentum","Scale","Apex"];
 for(const name of tiers){try{const prior=initial.find(x=>x.name===name),p=source.find(x=>x.name===name);assert.ok(prior,"QA tier missing");if(Number.isFinite(prior.fee)&&prior.fee>0){report(name,"Passed","Existing QA fee preserved");continue;}
 assert.ok(access.primary===true||access.permissions?.includes("plans.manage"),"QA plans.manage permission required");
 assert.ok(p&&Number.isFinite(p.regularFee)&&p.regularFee>0,"No configured positive DEV source price");
 const latest=await request(qa,"/owner/fees");if(Number.isFinite(latest.find(x=>x.name===name)?.fee)&&latest.find(x=>x.name===name).fee>0){report(name,"Passed","Concurrent QA fee preserved");continue;}
 const payload={action:"Edit",name,fee:p.regularFee,days:p.days,freeDays:p.freeDays,promotion:p.promotionEnabled?{enabled:true,fee:p.promotionFee,label:p.promotionLabel||"Special offer"}:{enabled:false}};
 await request(qa,"/owner/plans","PUT",payload);const saved=(await request(qa,"/owner/fees")).find(x=>x.name===name);assert.equal(saved.fee,p.fee);assert.equal(saved.days,p.days);assert.equal(saved.freeDays,p.freeDays);report(name,"Passed","Missing QA price and term synced from configured DEV tier: PKR "+saved.fee);
 }catch(e){report(name,"Blocked",String(e.message).split("\n")[0]);}}
 try{assert.ok(access.primary===true||access.permissions?.includes("payments.manage"),"QA payments.manage permission required");const providers=await request(qa,"/owner/payment-providers");console.log("QA06_PROVIDER "+JSON.stringify(providers.map(p=>({adapter:p.adapterId,environment:p.environment,checkoutMode:p.checkoutMode,credentialsConfigured:p.credentialsConfigured===true,connectionVerified:!!p.connectionVerifiedAt}))));
 const sandbox=providers.filter(p=>p.adapterId==="safepay"&&p.environment==="sandbox"&&p.checkoutMode==="embedded"&&p.credentialsConfigured===true);
 if(sandbox.length===1&&!sandbox[0].connectionVerifiedAt){const verified=await request(qa,"/owner/payment-providers/test","POST",{id:sandbox[0].id});assert.equal(verified.authenticated,true);assert.equal(verified.environment,"sandbox");report("SAFE-PAY-CONNECTION","Passed","Existing QA-local sandbox credentials authenticated");}
 const methods=await request(qa,"/owner/payment-methods");console.log("QA06_METHOD "+JSON.stringify(methods.map(m=>({adapter:m.adapterId||m.kind,type:m.type,checkoutMode:m.checkoutMode,apiReady:m.apiReady===true,apiRuntimeReady:m.apiRuntimeReady===true,enabled:m.enabled===true,country:m.country||"PK"}))));const candidate=methods.find(m=>m.adapterId==="safepay"&&m.type==="api"&&m.apiReady===true&&m.apiRuntimeReady===true&&m.checkoutMode==="embedded"&&(m.country||"PK")==="PK");
 if(!candidate){report("SAFE-PAY","Blocked","No verified QA-local embedded Safepay sandbox connection. Configure/verify QA provider; no DEV credentials copied.");}
 else if(candidate.enabled){report("SAFE-PAY","Passed","Verified QA embedded sandbox method already enabled");}
 else{const updated=methods.map(m=>({...m,...(m.kind===candidate.kind?{enabled:true,country:"PK"}:{})}));const saved=await request(qa,"/owner/payment-methods","PUT",{methods:updated});assert.ok(saved.some(m=>m.kind===candidate.kind&&m.enabled&&m.apiReady));report("SAFE-PAY","Passed","Existing verified QA embedded sandbox method enabled");}
 }catch(e){report("SAFE-PAY","Blocked",String(e.message).split("\n")[0]);}
}catch(e){report("SETUP","Blocked",String(e.message).split("\n")[0]);}
finally{for(const s of sessions)await request(s,"/auth/owner/logout","POST").catch(()=>{});await browser.close();if(failed)process.exitCode=1;}
