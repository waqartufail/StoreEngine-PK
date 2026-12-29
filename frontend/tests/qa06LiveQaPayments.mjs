import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright-core";
const base="https://storeengine-qa-web.pages.dev",expected=process.env.QA_EXPECTED_RELEASE;
const results=[],fixtures=[];let browser,paid=0,ownerToken;
const run=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
function report(id,status,detail){results.push({id,status,detail});console.log("QA06_LIVE "+JSON.stringify(results.at(-1)));}
async function check(id,fn){try{report(id,"Passed",await fn());return true;}catch(e){report(id,"Failed",String(e.message).split("\n")[0].slice(0,200));return false;}}
async function api(path,token,method="GET",body){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});assert.equal(r.status,200,path+" HTTP "+r.status);return r.json();}
const response=(p,path,method="POST")=>p.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api"+path&&r.request().method()===method,{timeout:45000});
async function fixture(letter){const slug="qa06-qa-ci-"+run+"-"+letter,email=slug+"@example.com",password="Q!a9"+randomBytes(24).toString("hex");
 const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:"reduce"});p.setDefaultTimeout(30000);
 const f={slug,p,email,password,token:null};fixtures.push(f);
 await p.route("**/api/admin/subscription-payments",r=>{if(r.request().method()!=="GET"){const b=r.request().postDataJSON();if(b?.action==="resume"&&b.id===f.sandboxId)return r.continue();paid++;return r.abort();}return r.continue();});
 await p.goto(base+"/admin.html");await p.getByRole("button",{name:/New here\? Create your store/}).click();await p.locator('select[name="businessCountry"]').selectOption("PK");
 for(const [k,v] of Object.entries({adminName:"QA06 CI",name:slug,slug,email,password}))await p.locator('input[name="'+k+'"]').fill(v);
 const signup=response(p,"/auth/signup");await p.locator("form button.cta").click();const registered=await signup;assert.equal(registered.status(),200,"Signup");assert.equal((await registered.json()).slug,slug);
 await p.goto(base+"/admin.html");await p.locator('input[name="email"]').fill(email);await p.locator('input[name="password"]').fill(password);
 const login=response(p,"/auth/admin/login");await p.getByRole("button",{name:"Sign in",exact:true}).click();const logged=await login;assert.equal(logged.status(),200,"Admin login");f.token=(await logged.json()).token;assert.ok(f.token);
 await p.getByRole("heading",{name:"Choose your Buildzy plan"}).waitFor({timeout:60000});assert.equal((await api("/admin/settings",f.token)).brand.slug,slug);return f;}
async function activate(f){await api("/admin/start-tier-trial",f.token,"POST",{name:"Launch"});await f.p.reload();await f.p.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});}
async function raw(path,token,method="GET",body){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});return {status:r.status,data:await r.json().catch(()=>null)};}
function blocked(id,detail){report(id,"Blocked",detail);}
async function executiveSession(){
 if(ownerToken)return;
 const {QA_EXEC_EMAIL:email,QA_EXEC_PASSWORD:password}=process.env;
 assert.ok(email&&password,"QA fixture credentials missing");
 const owner=await browser.newPage({viewport:{width:1280,height:900}});try{await owner.goto(base+"/executive.html");await owner.locator('input[name="email"]').fill(email);await owner.locator('input[name="password"]').fill(password);const pending=response(owner,"/auth/owner/login");await owner.getByRole("button",{name:"Sign in",exact:true}).click();const login=await pending;assert.equal(login.status(),200,"Executive browser login");const o=await login.json();assert.ok(!o.mfaRequired,"Executive fixture requires MFA; authorized test session needed");ownerToken=o.token;assert.ok(ownerToken,"Executive session not returned");}finally{await owner.close();}
}
async function cleanupDraft(f,id){
 const history=()=>api("/admin/subscription-payments",f.token);
 const read=async()=>{
  const rows=await history();
  const draft=rows.find(x=>x.id===id);
  assert.ok(draft&&draft.environment==="sandbox"&&draft.adapterId==="safepay"&&draft.checkoutMode==="embedded","Unexpected checkout");
  assert.ok(!draft.embeddedSubmitted&&!draft.captureId&&!draft.capturePresent,"Payment submission detected");
  return draft;
 };
 const before=await read();
 if(before.status==="pending"){
  await executiveSession();
  const stores=await api("/owner/stores",ownerToken);
  const shop=stores.find(s=>s.slug===f.slug&&s.email===f.email);
  assert.ok(shop,"Exact synthetic payment fixture missing");
  const result=await api("/owner/subscription-payments",ownerToken,"POST",{
   action:"clearQaFixture",confirm:true,storeId:shop.id,slug:f.slug,id
  });
  assert.equal(result.id,id);
 }
 const saved=await read();
 assert.ok(["closed_unpaid","discarded_sandbox"].includes(saved.status),"Sandbox draft still open");
 assert.ok(saved.transactionId&&saved.transactionId===before.transactionId,"Tracker history changed");
 return "Verified "+saved.status+" after reload, tracker retained without capture";
}
async function relog(f){await f.p.close();f.p=await browser.newPage({viewport:{width:1280,height:900}});await f.p.route("**/api/admin/subscription-payments",r=>{if(r.request().method()!=="GET"){paid++;return r.abort();}return r.continue();});await f.p.goto(base+"/admin.html");await f.p.locator('input[name="email"]').fill(f.email);await f.p.locator('input[name="password"]').fill(f.password);const pending=response(f.p,"/auth/admin/login");await f.p.getByRole("button",{name:"Sign in",exact:true}).click();const r=await pending;assert.equal(r.status(),200);f.token=(await r.json()).token;await f.p.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});}
try{
 assert.match(expected||"",/^[a-f0-9]{40}$/);let ready=false;const deadline=Date.now()+600000;
 while(Date.now()<deadline){try{const r=await fetch(base+"/buildzy-release.json",{cache:"no-store",signal:AbortSignal.timeout(12000)});if(r.ok&&(await r.json()).commit===expected){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,15000));}
 assert.ok(ready,"Exact QA deployment not ready; no fixture created");report("QA-RELEASE","Passed",expected);
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});const a=await fixture("payments");const catalog=await api("/admin/plans",a.token);const tiers=["Momentum","Launch","Scale","Apex"];const plan=tiers.map(name=>catalog.plans.find(p=>p.name===name)).find(p=>p&&Number.isFinite(p.fee)&&p.fee>0);const expiryTier=plan||catalog.plans.find(p=>p.name==="Momentum")||catalog.plans.find(p=>tiers.includes(p.name));const planName=expiryTier?.name;console.log("QA06_CATALOG "+JSON.stringify({tiers:catalog.plans.map(p=>({name:p.name,fee:p.fee??null,days:p.days??null,freeDays:p.freeDays??null})),selectedPaidTier:plan?.name||null,expiryTier:planName||null,methods:(catalog.paymentMethods||[]).map(m=>({adapter:m.adapterId||m.kind,type:m.type,checkoutMode:m.checkoutMode,country:m.country||"PK"}))}));
 const methods=catalog.paymentMethods||[];const embedded=methods.find(m=>m.type==="api"&&m.adapterId==="safepay"&&m.checkoutMode==="embedded");
 await check("QA-06",async()=>{for(const m of methods){assert.equal(m.enabled,true);assert.equal(m.country||"PK","PK");}const foreign=await raw("/admin/subscription-payments",a.token,"POST",{action:"create",name:plan?.name||planName||"Momentum",fee:plan?.fee??0,paymentMethod:"qa06-unavailable-foreign-method",expectedCheckoutMode:"embedded"});assert.ok([400,409].includes(foreign.status),"Unknown gateway not rejected");assert.match(foreign.data?.message||"",/unavailable for your business country/i);assert.deepEqual(await api("/admin/subscription-payments",a.token),[]);if(!methods.length)report("QA-06-CONFIG","Blocked","No enabled QA payment methods; unavailable gateway rejection verified separately");return "PK methods validated ("+methods.length+"); unavailable gateway rejected before reservation. Non-PK registration is not enabled; cross-country UI coverage pending";});
 if(!plan)blocked("QA-07","No positive configured fee for any current QA tier; configure actual QA pricing before checkout");else if(!embedded)blocked("QA-07","No enabled verified embedded Safepay method in QA; no gateway configuration modified");
 else await check("QA-07",async()=>{let row;try{
 const created=await raw("/admin/subscription-payments",a.token,"POST",{action:"create",name:plan.name,fee:plan.fee,paymentMethod:embedded.kind,expectedCheckoutMode:"embedded"});
 assert.equal(created.status,200,"Sandbox checkout creation HTTP "+created.status);row=created.data;assert.ok(row.id);a.sandboxId=row.id;assert.equal(row.environment,"sandbox");assert.equal(row.checkoutMode,"embedded");assert.equal(row.amount,Math.round(plan.fee*100));assert.ok(row.embedded,"Embedded descriptor missing");assert.equal(row.embeddedSubmitted,false);assert.ok(!row.captureId);
 const repeat=await raw("/admin/subscription-payments",a.token,"POST",{action:"create",name:plan.name,fee:plan.fee,paymentMethod:embedded.kind,expectedCheckoutMode:"embedded"});assert.ok([400,409].includes(repeat.status),"Pending duplicate accepted");assert.match(repeat.data?.message||"",/existing payment/i);
 const rows=await api("/admin/subscription-payments",a.token);assert.equal(rows.length,1);assert.equal(rows[0].id,row.id);assert.equal(rows[0].embeddedSubmitted,false);
 const resumed=await api("/admin/subscription-payments",a.token,"POST",{action:"resume",id:row.id});assert.equal(resumed.id,row.id);assert.ok(resumed.embedded);assert.equal(resumed.embeddedSubmitted,false);
 const verify=await api("/admin/subscription-payments",a.token,"POST",{action:"verify",id:row.id});assert.equal(verify.status,"pending");assert.equal(verify.embeddedSubmitted,false);assert.ok(!verify.captureId);
 return "Actual Safepay sandbox descriptor, amount, pending duplicate rejection, resume and verification; no card submission or capture";
 }finally{
  if(row?.id)await check("QA-07-CLEANUP",()=>cleanupDraft(a,row.id));
  else blocked("QA-07-CLEANUP","No draft identifier returned for verification");
 }});
 const before=await api("/admin/settings",a.token);
 await check("QA-10",async()=>{const initial=await api("/admin/subscription-renewal",a.token);assert.equal(initial.requested,false);assert.equal(initial.contract,null);try{const on=await api("/admin/subscription-renewal",a.token,"PUT",{requested:true});assert.equal(on.requested,true);assert.equal(on.contract,null);assert.equal((await api("/admin/subscription-renewal",a.token)).requested,true);assert.equal(on.automaticChargeAvailable,false);const after=await api("/admin/settings",a.token);assert.equal(after.expiresAt,before.expiresAt);assert.equal(after.plan,before.plan);}finally{const off=await api("/admin/subscription-renewal",a.token,"PUT",{requested:false});assert.equal(off.requested,false);assert.equal(off.contract,null);}return "Live renewal preference persisted and reset; no mandate, charge or expiry change. Current-tier recurring authorization unavailable";});
 const paidFixture=planName?await fixture("paid"):null;const email=process.env.QA_EXEC_EMAIL,password=process.env.QA_EXEC_PASSWORD;
 if(!paidFixture){blocked("QA-08","No current tier available for assignment");blocked("QA-09","No current tier available for expiry test");}else if(!email||!password){blocked("QA-08","Executive fixture credentials missing");blocked("QA-09","Paid-term setup requires authorized Executive");}
 else{
 const ready=await check("QA-PAID-FIXTURE",async()=>{await executiveSession();const access=await api("/owner/access",ownerToken);assert.ok(access.primary===true||access.permissions?.includes("stores.lifecycle"),"Executive lifecycle permission required");const list=await api("/owner/stores",ownerToken);const store=list.find(s=>s.slug===paidFixture.slug&&s.email===paidFixture.email);assert.ok(store,"Exact synthetic fixture not found");const r=await raw("/owner/stores/"+store.id,ownerToken,"PUT",{action:"Activate",plan:planName});assert.equal(r.status,204,"Executive activation");await relog(paidFixture);return "Exact synthetic store assigned "+planName+" by authorized Executive, no payment";});
 if(!ready){blocked("QA-08","Paid fixture unavailable");blocked("QA-09","Paid fixture unavailable");}else{
 if(!plan)blocked("QA-08","No positive configured fee; cannot test valid priced repeat purchase");else await check("QA-08",async()=>{const d=await api("/admin/plans",paidFixture.token),p=d.plans.find(p=>p.name===planName);assert.equal(d.currentPlan.name,planName);assert.equal(d.currentPlan.trialActive,false);assert.equal(p.repeatPaymentBlocked,true);const method=d.paymentMethods.find(m=>m.type==="api");if(method){const r=await raw("/admin/subscription-payments",paidFixture.token,"POST",{action:"create",name:p.name,fee:p.fee,paymentMethod:method.kind,expectedCheckoutMode:method.checkoutMode});assert.ok([400,409].includes(r.status));assert.match(r.data?.message||"",/already active/i);}else{const r=await raw("/admin/plans",paidFixture.token,"PUT",{name:p.name,fee:p.fee,paymentMethod:"bank",paymentReference:"qa06-duplicate-denied"});assert.ok([400,409].includes(r.status));assert.match(r.data?.message||"",/already active/i);}await paidFixture.p.goto(base+"/admin.html#/admin#plans");await paidFixture.p.getByRole("button",{name:"View "+planName+" plan details",exact:true}).click();await paidFixture.p.getByText(/Already active\. Payment available after/).waitFor();assert.ok(await paidFixture.p.getByRole("button",{name:"Already active",exact:true}).isDisabled());return "Active "+planName+" paid-term duplicate rejected by real API and UI";});
 await check("QA-09",async()=>{const s=await api("/admin/settings",paidFixture.token),d=await api("/admin/plans",paidFixture.token);assert.ok(Date.parse(s.expiresAt)>Date.now());assert.equal(s.expiresAt,d.currentPlan.expiresAt);await paidFixture.p.reload();const after=await api("/admin/settings",paidFixture.token);assert.equal(after.expiresAt,s.expiresAt);assert.equal(d.currentPlan.name,planName);assert.equal(d.currentPlan.trialActive,false);return "Actual Executive-assigned "+planName+" non-trial term expiry persists across reload; elapsed-expiry boundary covered by core automated tests, not by live time manipulation";});
 }
 }
}catch(e){report("QA-SETUP","Failed",String(e.message).split("\n")[0].slice(0,200));}
finally{for(const id of ["QA-06","QA-07","QA-08","QA-09","QA-10"])if(!results.some(r=>r.id===id))blocked(id,"Prerequisite failed");for(const f of fixtures){if(f.token)await raw("/auth/admin/logout",f.token,"POST").catch(()=>{});}if(ownerToken)await raw("/auth/owner/logout",ownerToken,"POST").catch(()=>{});await browser?.close();if(paid)report("QA-SAFETY","Failed","Unexpected browser payment request blocked");await mkdir("qa-evidence",{recursive:true});await writeFile("qa-evidence/qa06-live-qa-payments.json",JSON.stringify({release:expected,fixtures:fixtures.map(f=>f.slug),results},null,2));if(results.some(r=>r.status!=="Passed"))process.exitCode=1;}
