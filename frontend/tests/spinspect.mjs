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
 assert.match(expected||"",/^[a-f0-9]{40}$/);let ready=false;
 for(let i=0;i<40;i++){
  const release=await fetch(targets.qa+"/buildzy-release.json",{cache:"no-store",signal:AbortSignal.timeout(13000)});
  if(release.ok&&(await release.json()).commit===expected){ready=true;break;}
  await new Promise(r=>setTimeout(r,15000));
 }
 assert.ok(ready,"QA deployment not ready; no changes");
 console.log("QA release",expected);
 const qa=await login("qa");const access=await request(qa,"/owner/access");
 
 assert.ok(access.primary||["payments.manage","stores.lifecycle"].every(k=>access.permissions?.includes(k)));
 const slug="qa06-qa-ci-50134166141-5-payments",id="36e40368-cd3f-420e-9c55-a7c8542781da";
 const shop=(await request(qa,"/owner/stores")).find(s=>s.slug===slug&&s.email===slug+"@example.com");
 assert.ok(shop,"Exact fixture missing");
 const read=async()=>{
  const a=(await request(qa,"/owner/payment-history")).filter(p=>p.storeId===shop.id&&p.id===id&&p.subscription&&p.adapterId==="safepay");
  assert.equal(a.length,1);assert.ok(a[0].reference);return a[0];
 };
 const before=await read();
 if(before.status==="Ready to pay — not submitted"){
  const saved=await request(qa,"/owner/subscription-payments","POST",{action:"clearQaFixture",confirm:true,slug,id,storeId:shop.id});
  assert.equal(saved.id,id);assert.equal(saved.transactionId,before.reference);
  assert.ok(["closed_unpaid","discarded_sandbox"].includes(saved.status));
  assert.ok(!saved.captureId&&!saved.embeddedSubmitted&&!saved.capturePresent&&saved.discardedAt);
 }
 const after=await read();assert.equal(after.reference,before.reference);
 assert.ok(["Cleared sandbox session","closed_unpaid"].includes(after.status));
 report("QA-07-PREVIOUS","Passed","Original fixture reloaded, "+after.status+", tracker retained");
}catch(e){report("SETUP","Blocked",String(e.message).split("\n")[0]);}
finally{for(const s of sessions)await request(s,"/auth/owner/logout","POST").catch(()=>{});await browser.close();if(failed)process.exitCode=1;}
