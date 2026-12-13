import assert from "node:assert/strict";
import {chromium} from "playwright-core";
const base="https://storeengine-qa-web.pages.dev",host="https://buildzy-qa.firebaseapp.com";
let browser,failed=false;
const report=(id,status,detail)=>{console.log("QA01C_HOSTED "+JSON.stringify({id,status,detail}));if(status==="Failed")failed=true;};
try{
 const response=await fetch(base+"/api/auth/owner/google",{signal:AbortSignal.timeout(15000)});assert.equal(response.status,200);const key=(await response.json()).firebaseApiKey;assert.ok(key);
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 const page=async(expired)=>{
  const p=await browser.newPage();let reads=0,writes=0;
  await p.route("**/*",async route=>{
   const req=route.request(),u=new URL(req.url());
   if(req.method()==="POST"&&(/resetPassword/i.test(u.pathname))){
    let payload={};try{payload=req.postDataJSON()||{};}catch{}
    if(payload.newPassword){writes++;return route.fulfill({status:400,json:{error:{code:400,message:"INVALID_OOB_CODE",errors:[{message:"INVALID_OOB_CODE",domain:"global",reason:"invalid"}]}}});}
    reads++;if(expired)return route.fulfill({status:400,json:{error:{code:400,message:"EXPIRED_OOB_CODE",errors:[{message:"EXPIRED_OOB_CODE",domain:"global",reason:"invalid"}]}}});
    return route.fulfill({status:200,json:{email:"qa-reset-fixture@example.test",requestType:"PASSWORD_RESET"}});
   }
   // No real provider write can escape the fixture browser.
   if(req.method()!=="GET"&&req.method()!=="HEAD"&&req.method()!=="OPTIONS")return route.abort();
   return route.continue();
  });
  const url=new URL("/__/auth/action",host);url.search=new URLSearchParams({mode:"resetPassword",oobCode:"qa-fixture-"+(expired?"expired":"valid")+"-not-a-real-code",apiKey:key,lang:"en"}).toString();
  await p.goto(url.href,{waitUntil:"domcontentloaded"});
  return {p,reads:()=>reads,writes:()=>writes};
 };
 try{const a=await page(true);try{await a.p.getByText(/expired|invalid|no longer valid/i).first().waitFor({timeout:20000});assert.ok(a.reads()>0,"Hosted handler did not consume expired provider fixture");assert.equal(await a.p.locator('input[type=password]:visible').count(),0);assert.equal(a.writes(),0);report("A05","Passed","Actual QA-project hosted action UI rejects injected EXPIRED_OOB_CODE; no password form or write. Real provider elapsed expiry not tested.");}finally{await a.p.close();}}catch(e){report("A05","Blocked","Hosted handler expired-fixture assertion not reached: "+String(e.message).split("\n")[0].slice(0,160));}
 try{const b=await page(false);try{const inputs=b.p.locator('input[type=password]:visible');await inputs.first().waitFor({timeout:20000});assert.ok(b.reads()>0,"Hosted handler did not consume valid verification fixture");const count=await inputs.count();if(count<2){report("A07","Blocked","Actual hosted reset form presents "+count+" password field(s); no separate confirmation control to exercise. No password write.");}else{await inputs.nth(0).fill("FixturePassword!123");await inputs.nth(1).fill("DifferentPassword!123");const btn=b.p.getByRole("button",{name:/save|reset|change|continue/i}).first();await btn.click();await b.p.getByText(/match|same password/i).first().waitFor({timeout:5000});assert.equal(b.writes(),0);report("A07","Passed","Actual hosted reset form rejects mismatched confirmation before provider submission; synthetic code verification only.");}}finally{await b.p.close();}}catch(e){report("A07","Blocked","Hosted confirmation fixture could not be exercised: "+String(e.message).split("\n")[0].slice(0,160));}
}catch(e){report("SETUP","Failed",String(e.message).split("\n")[0].slice(0,160));}
finally{await browser?.close();if(failed)process.exitCode=1;}
