// Live QA only, standard GitHub-hosted Chromium. No TinyFish, payments or privileged bypass.
// One run-specific synthetic merchant. No credentials, tokens or screenshots in reports.
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright-core";
const base="https://storeengine-qa-web.pages.dev";
const expected=process.env.QA_EXPECTED_RELEASE||"b9408c0fa1d4b4fa239b035cdfe39bb0af203279";
const suffix=(process.env.GITHUB_RUN_ID||Date.now())+"-"+(process.env.GITHUB_RUN_ATTEMPT||"1");
const fixture={name:"QA02 CI "+suffix,slug:"qa02-ci-"+suffix,email:"buildzy-qa02-ci-"+suffix+"@example.com",password:"Q!a9"+randomBytes(24).toString("hex")};
const results=[];let browser,admin,owner,adminToken,execToken,fixtureId,failed=false,paidRequests=0,created=false,suspended=false;
function report(id,status,detail){const row={id,status,detail,environment:"QA",fixture:fixture.slug};results.push(row);console.log("QA02_LIVE "+JSON.stringify(row));if(status==="Failed")failed=true;}
async function check(id,fn){try{report(id,"Passed",await fn());return true;}catch(e){report(id,"Failed",String(e.message||e).split("\n")[0].slice(0,180));return false;}}
async function api(path,method="GET",body,token){const res=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})},body:body?JSON.stringify(body):undefined,redirect:"error",signal:AbortSignal.timeout(25000)});return {status:res.status,data:await res.json().catch(()=>null)};}
function response(page,path,method="POST"){return page.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api"+path&&r.request().method()===method,{timeout:45000});}
async function page(){const p=await browser.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(20000);await p.route("**/api/admin/subscription-payments",async route=>{if(route.request().method()==="POST"){paidRequests++;await route.abort();}else await route.continue();});return p;}
async function login(p,role,email,password){await p.goto(base+(role==="owner"?"/executive.html":"/admin.html"));await p.locator('input[name="email"]').fill(email);await p.locator('input[name="password"]').fill(password);const pending=response(p,"/auth/"+role+"/login");await p.getByRole("button",{name:"Sign in",exact:true}).click();const res=await pending;assert.equal(res.status(),200,"Portal login status");const d=await res.json();assert.ok(d.token,"Authorized portal session not returned");return d.token;}
async function row(){const res=await api("/owner/stores","GET",undefined,execToken);assert.equal(res.status,200);const found=res.data.find(s=>s.slug===fixture.slug);assert.ok(found&&found.name===fixture.name&&found.email===fixture.email,"Exact disposable fixture missing");return found;}
async function decide(action,title,label,plan){if(plan)await owner.getByLabel("Approval plan").selectOption(plan);await owner.getByRole("button",{name:action,exact:true}).click();const d=owner.getByRole("dialog",{name:title,exact:true});await d.waitFor();assert.ok((await d.textContent()).includes(fixture.name));if(plan)assert.ok((await d.textContent()).includes(plan));return {dialog:d,confirm:()=>d.getByRole("button",{name:label,exact:true}).click()};}
async function mutate(action,title,label,plan){const d=await decide(action,title,label,plan);const pending=response(owner,"/owner/stores/"+fixtureId,"PUT");await d.confirm();const res=await pending;assert.equal(res.status(),204,"Executive "+action+" status");await d.dialog.waitFor({state:"detached"});return row();}
try{
 const release=await fetch(base+"/buildzy-release.json",{cache:"no-store",signal:AbortSignal.timeout(15000)});assert.equal(release.status,200);assert.equal((await release.json()).commit,expected,"QA release mismatch; no mutations");
 const health=await api("/connection-health");assert.equal(health.status,200);assert.equal(health.data.environment,"qa");assert.equal(health.data.initialized,true);
 report("QA02-RELEASE","Passed","Exact QA release and database health verified");
 await check("QA02-ANON",async()=>{assert.equal((await api("/owner/stores")).status,401);assert.equal((await api("/owner/stores","GET",undefined,"invalid-qa02-session")).status,401);assert.equal((await api("/owner/stores/0","PUT",{action:"Suspend"})).status,401);return "Anonymous/invalid session directory and lifecycle requests denied";});
 await check("QA02-EXISTING",async()=>{assert.equal((await api("/stores/qa-auth-49156666730-1-qa-verify")).status,200);return "Independent existing synthetic catalog accessible";});
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 admin=await page();
 if(!await check("T02-QA-REGISTRATION",async()=>{
  await admin.goto(base+"/admin.html");await admin.getByRole("button",{name:/New here\? Create your store/}).click();
  await admin.getByRole("heading",{name:"Create your store"}).waitFor();
  await admin.locator('select[name="businessCountry"]').selectOption("PK");
  for(const [k,v] of Object.entries({adminName:"Buildzy QA",name:fixture.name,slug:fixture.slug,email:fixture.email,password:fixture.password}))await admin.locator('input[name="'+k+'"]').fill(v);
  const pending=response(admin,"/auth/signup");await admin.locator("form button.cta").click();const res=await pending;assert.equal(res.status(),200,"Registration status");const d=await res.json();assert.equal(d.slug,fixture.slug);created=true;assert.equal(d.verificationRequired,false);assert.equal(d.approvalRequired,false);assert.equal(d.planSelectionRequired,true);
  adminToken=await login(admin,"admin",fixture.email,fixture.password);await admin.getByRole("heading",{name:"Choose your Buildzy plan"}).waitFor();
  const settings=await api("/admin/settings","GET",undefined,adminToken);assert.equal(settings.status,200);assert.equal(settings.data.brand.slug,fixture.slug);assert.equal(settings.data.planSelectionRequired,true);assert.equal((await api("/stores/"+fixture.slug)).status,404);assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,401);
  return "Actual browser registration, no manual approval, plan selection gate, catalog and product access restricted";
 }))throw Error("Registration prerequisite failed");
 await check("C02-QA-MERCHANT-DENIAL",async()=>{assert.equal((await api("/owner/stores","GET",undefined,adminToken)).status,401);assert.equal((await api("/owner/stores/0","PUT",{action:"Suspend"},adminToken)).status,401);return "Authenticated synthetic merchant denied Executive directory and mutation";});
 const email=process.env.BUILDZY_QA_EXECUTIVE_EMAIL,password=process.env.BUILDZY_QA_EXECUTIVE_PASSWORD;
 if(!email||!password){
  for(const id of ["T02-QA-EXEC-ACTIVATION","T04-QA-PLAN-ASSIGNMENT","T03-QA-SESSION-LOCK","T05-QA-EXEC-DELETE-GUARD"])report(id,"Blocked","Dedicated QA Executive repository secrets not configured; no privilege bypass");
  await check("T02-QA-SELF-SERVICE",async()=>{
   const plans=await api("/admin/plans","GET",undefined,adminToken);assert.equal(plans.status,200);assert.equal(plans.data.trialEligible,true,"Free trial unavailable");
   const trial=await api("/admin/start-tier-trial","POST",{name:"Launch"},adminToken);assert.equal(trial.status,200,"Free trial status");
   await admin.reload();await admin.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:45000});
   const s=await api("/admin/settings","GET",undefined,adminToken);assert.equal(s.status,200);assert.equal(s.data.brand.slug,fixture.slug);assert.equal(s.data.plan,"Launch");assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,200);assert.equal((await api("/stores/"+fixture.slug)).status,200);return "No-charge Launch trial via authorized merchant API, actual Admin dashboard and public catalog accessible; not Executive activation";
  });
 }else{
  owner=await page();execToken=await login(owner,"owner",email,password);
  await owner.getByRole("heading",{name:"Store approvals",exact:true}).waitFor();
  let before=await row();fixtureId=before.id;
  await owner.getByLabel("Search stores").fill(fixture.slug);await owner.locator(".executiveStoreCard").filter({hasText:fixture.slug}).click();
  if(!await check("T02-QA-EXEC-ACTIVATION",async()=>{
   assert.equal(before.planSelectionRequired,true);assert.ok((await owner.locator(".executiveStoreDetail").textContent()).includes("Awaiting plan selection"));assert.ok((await owner.locator(".executiveStoreDetail").textContent()).includes("Not assigned yet"));
   const d=await decide("Activate","Activate store?","Confirm activation","Launch");await d.dialog.getByRole("button",{name:"Cancel",exact:true}).click();assert.equal((await row()).planSelectionRequired,true);
   const after=await mutate("Activate","Activate store?","Confirm activation","Launch");assert.equal(after.status,"Active");assert.equal(after.plan,"Launch");assert.equal(after.planSelectionRequired,false);assert.ok(Date.parse(after.expiresAt)>Date.now());assert.equal((await api("/stores/"+fixture.slug)).status,200);
   adminToken=await login(admin,"admin",fixture.email,fixture.password);await admin.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor();return "Exact dialog cancellation and confirmed activation, public catalog and Admin dashboard";
  }))throw Error("Executive activation prerequisite failed");
  if(!await check("T04-QA-PLAN-ASSIGNMENT",async()=>{
   const old=await row();const d=await decide("Set plan","Assign subscription plan?","Confirm plan assignment","Momentum");await d.dialog.getByRole("button",{name:"Cancel",exact:true}).click();assert.equal((await row()).plan,old.plan);assert.equal((await row()).expiresAt,old.expiresAt);
   const after=await mutate("Set plan","Assign subscription plan?","Confirm plan assignment","Momentum");assert.equal(after.plan,"Momentum");assert.ok(Date.parse(after.expiresAt)>Date.now());await owner.reload();await owner.locator(".executiveStoreDetail").waitFor();assert.ok((await owner.locator(".executiveStoreDetail").textContent()).includes("Momentum"));assert.equal((await row()).expiresAt,after.expiresAt);return "Plan cancellation, assignment and expiry persist after reload; no charge";
  }))throw Error("Plan assignment prerequisite failed");
  await check("T05-QA-EXEC-DELETE-GUARD",async()=>{assert.ok(await owner.getByRole("button",{name:"Delete permanently"}).isDisabled());return "Active tenant deletion disabled; no deletion attempted";});
  await check("T03-QA-SESSION-LOCK",async()=>{
   adminToken=await login(admin,"admin",fixture.email,fixture.password);const old=await row();
   try{const locked=await mutate("Suspend","Suspend store?","Confirm suspension");suspended=true;assert.equal(locked.status,"Inactive");assert.equal((await api("/stores/"+fixture.slug)).status,404);assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,401);}
   finally{const current=await row();if(current.status==="Inactive"){await mutate("Resume","Resume store?","Confirm resume");suspended=false;}}
   const restored=await row();assert.equal(restored.status,"Active");assert.equal(restored.plan,old.plan);assert.equal(restored.expiresAt,old.expiresAt);assert.equal((await api("/stores/"+fixture.slug)).status,200);assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,401);adminToken=await login(admin,"admin",fixture.email,fixture.password);assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,200);return "Actual suspend/restore, stale merchant token invalid, fresh login succeeds";
  });
 }
 await check("QA02-ISOLATION",async()=>{assert.equal((await api("/stores/qa-auth-49156666730-1-qa-verify")).status,200);assert.equal(paidRequests,0);return "Existing synthetic store unaffected; zero paid checkout requests";});
}catch(e){report("QA02-SETUP","Failed",String(e.message||e).split("\n")[0].slice(0,180));}
finally{
 if(suspended)report("QA02-RESTORE","Failed","Synthetic fixture may require authorized resume; inspect exact fixture");
 if(adminToken)await api("/auth/admin/logout","POST",undefined,adminToken).catch(()=>{});
 if(execToken)await api("/auth/owner/logout","POST",undefined,execToken).catch(()=>{});
 await browser?.close();await mkdir("qa-evidence",{recursive:true});await writeFile("qa-evidence/qa02-live-qa.json",JSON.stringify({environment:"QA",release:expected,fixture:fixture.slug,created,results},null,2));
 if(failed)process.exitCode=1;
}
