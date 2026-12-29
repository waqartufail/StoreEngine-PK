// Live QA only, standard GitHub-hosted Chromium. No TinyFish, payments or privileged bypass.
// One run-specific synthetic merchant. No credentials, tokens or screenshots in reports.
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright-core";
const environment=process.env.QA_TARGET||"qa";
assert.ok(["qa","dev"].includes(environment),"Only DEV/QA allowed");
const base="https://storeengine-"+environment+"-web.pages.dev";
const expected=process.env.QA_EXPECTED_RELEASE;
assert.ok(/^[0-9a-f]{40}$/.test(expected||""),"Exact release required");
const independentSlug=environment==="qa"?"qa-auth-49156666730-1-qa-verify":"qa-auth-49133473804-1";
const suffix=environment+"-"+(process.env.GITHUB_RUN_ID||Date.now())+"-"+(process.env.GITHUB_RUN_ATTEMPT||"1");
const fixture={name:"QA02 CI "+suffix,slug:"qa02-ci-"+suffix,email:"buildzy-qa02-ci-"+suffix+"@example.com",password:"Q!a9"+randomBytes(24).toString("hex")};
const results=[];let browser,admin,owner,adminToken,execToken,fixtureId,failed=false,paidRequests=0,created=false,suspended=false,stage="";
function report(id,status,detail){const row={id,status,detail,environment:environment.toUpperCase(),fixture:fixture.slug};results.push(row);console.log("QA02_LIVE "+JSON.stringify(row));if(status==="Failed")failed=true;}
async function check(id,fn){stage="start";try{report(id,"Passed",await fn());return true;}catch(e){report(id,"Failed",(stage+": "+String(e.message||e).split("\n")[0]).slice(0,240));return false;}}
async function api(path,method="GET",body,token){const res=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})},body:body?JSON.stringify(body):undefined,redirect:"error",signal:AbortSignal.timeout(25000)});return {status:res.status,data:await res.json().catch(()=>null)};}
function response(page,path,method="POST"){return page.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api"+path&&r.request().method()===method,{timeout:45000});}
async function page(){const p=await browser.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(20000);await p.route("**/api/admin/subscription-payments",async route=>{if(route.request().method()==="POST"){paidRequests++;await route.abort();}else await route.continue();});return p;}
async function login(p,role,email,password){await p.goto(base+(role==="owner"?"/executive.html":"/admin.html"));await p.locator('input[name="email"]').fill(email);await p.locator('input[name="password"]').fill(password);const pending=response(p,"/auth/"+role+"/login");await p.getByRole("button",{name:"Sign in",exact:true}).click();const res=await pending;assert.equal(res.status(),200,"Portal login status");const d=await res.json();assert.ok(d.token,"Authorized portal session not returned");return d.token;}
async function row(){const res=await api("/owner/stores","GET",undefined,execToken);assert.equal(res.status,200);const found=res.data.find(s=>s.slug===fixture.slug);assert.ok(found&&found.name===fixture.name&&found.email===fixture.email,"Exact disposable fixture missing");return found;}
async function enabled(locator,description){stage=description;await locator.waitFor({timeout:45000});await locator.evaluate(el=>el.scrollIntoView({block:"center"}));await locator.page().waitForFunction(el=>!el.disabled,await locator.elementHandle(),{timeout:45000});}
async function openExactFixture(reload=false,requireRestored=false){
 stage=reload?"reload and await Executive data":"await Executive data";
 if(reload)await owner.reload();
 const detail=owner.locator(".executiveStoreDetail"),search=owner.getByLabel("Search stores");
 // The heading is rendered before asynchronous store data. Never interpret
 // an absent article during loading as a navigation back to the list.
 await detail.or(search).first().waitFor({state:"visible",timeout:60000});
 if(await search.isVisible()){
  assert.ok(!requireRestored,"Reload unexpectedly returned to the list instead of retained detail");
  stage="locate exact disposable store in list";await search.fill(fixture.slug);
  await owner.locator(".executiveStoreCard").filter({hasText:fixture.slug}).click({timeout:45000});
 }
 stage="wait for exact store detail";await detail.waitFor({timeout:60000});assert.ok((await detail.textContent()).includes(fixture.slug),"Wrong store detail");
}
async function freshAdminLogin(){
 // Each sign-in starts in a new browser context, never in an already
 // authenticated Admin page that has no login form.
 const old=admin,oldToken=adminToken;
 admin=await page();adminToken=await login(admin,"admin",fixture.email,fixture.password);
 if(oldToken&&oldToken!==adminToken)await api("/auth/admin/logout","POST",undefined,oldToken).catch(()=>{});
 await old?.close();
 await admin.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});
}
async function decide(action,title,label,plan){
 const detail=owner.locator(".executiveStoreDetail");assert.ok((await detail.textContent()).includes(fixture.slug),"Wrong store detail");
 if(plan){stage=action+" plan option";await owner.getByLabel("Approval plan").selectOption(plan,{timeout:45000});}
 const button=detail.getByRole("button",{name:action,exact:true});await enabled(button,action+" enabled control");
 stage=action+" dialog";await button.click({timeout:45000});const d=owner.getByRole("dialog",{name:title,exact:true});await d.waitFor({timeout:45000});assert.ok((await d.textContent()).includes(fixture.name));if(plan)assert.ok((await d.textContent()).includes(plan));
 return {dialog:d,confirm:async()=>{const confirm=d.getByRole("button",{name:label,exact:true});await enabled(confirm,action+" confirm control");await confirm.click({timeout:45000});}};
}
async function mutate(action,title,label,plan){
 const d=await decide(action,title,label,plan);const pending=response(owner,"/owner/stores/"+fixtureId,"PUT");await d.confirm();stage=action+" live PUT response";const res=await pending;assert.equal(res.status(),204,"Executive "+action+" status");await d.dialog.waitFor({state:"detached"});
 const result=await row();if(action==="Suspend")suspended=result.status==="Inactive";if(action==="Resume")suspended=result.status==="Inactive";const next=action==="Suspend"?"Resume":action==="Resume"||action==="Activate"||action==="Set plan"?"Set plan":null;
 if(next){stage=action+" post-write UI refresh";await enabled(owner.locator(".executiveStoreDetail").getByRole("button",{name:next,exact:true}),stage);}
 return result;
}
try{
 let ready=false;const deadline=Date.now()+150000;
 while(Date.now()<deadline){try{const release=await fetch(base+"/buildzy-release.json",{cache:"no-store",signal:AbortSignal.timeout(12000)});if(release.ok&&(await release.json()).commit===expected){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,5000));}
 assert.ok(ready,"Exact deployment not ready; no mutations");
 const health=await api("/connection-health");assert.equal(health.status,200);assert.equal(health.data.environment,environment);assert.equal(health.data.initialized,true);
 report("QA02-RELEASE","Passed","Exact QA release and database health verified");
 await check("QA02-ANON",async()=>{assert.equal((await api("/owner/stores")).status,401);assert.equal((await api("/owner/stores","GET",undefined,"invalid-qa02-session")).status,401);assert.equal((await api("/owner/stores/0","PUT",{action:"Suspend"})).status,401);return "Anonymous/invalid session directory and lifecycle requests denied";});
 await check("QA02-EXISTING",async()=>{assert.equal((await api("/stores/"+independentSlug)).status,200);return "Independent existing synthetic catalog accessible";});
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 await check("C01-X06-EXEC-LOGIN",async()=>{
  const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});try{
   await p.goto(base+"/executive.html");await p.getByRole("heading",{name:"Executive sign in",exact:true}).waitFor();
   const em=p.locator('input[name="email"]'),pw=p.locator('input[name="password"]'),btn=p.getByRole("button",{name:"Sign in",exact:true});
   for(const width of [320,390,768,1280,1920]){await p.setViewportSize({width,height:900});for(const field of [em,pw,btn])assert.ok(await field.isVisible(),"Invisible login control");assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),"Login overflow at "+width);}
   await p.setViewportSize({width:390,height:900});await em.tap();assert.ok(await em.evaluate(e=>document.activeElement===e));await p.keyboard.press("Tab");assert.ok(await pw.evaluate(e=>document.activeElement===e));
   await p.setViewportSize({width:1280,height:900});await p.evaluate(()=>document.body.style.zoom="2");assert.ok(await em.isVisible());assert.ok(await pw.isVisible());await p.evaluate(()=>document.body.style.zoom="1");
   return "Deployed Executive login only: five widths, touch focus, keyboard Tab and 200% CSS zoom. Authenticated workspace coverage separate";
  }finally{await p.close();}
 });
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
 await check("X02-MERCHANT-REQUEST-DENIAL",async()=>{
  for(const path of ["/owner/stores/0","/owner/stores/9007199254740992"]){const r=await api(path,"PUT",{action:"Suspend"},adminToken);assert.ok([400,401,403,404].includes(r.status),"Unauthorized request accepted");}
  assert.equal((await api("/admin/settings","GET",undefined,"invalid-qa02-session")).status,401);
  assert.equal((await api("/stores/"+fixture.slug)).status,404);
  const own=await api("/admin/settings","GET",undefined,adminToken);assert.equal(own.status,200);assert.equal(own.data.brand.slug,fixture.slug);assert.equal(own.data.planSelectionRequired,true);
  return "Invalid IDs and invalid session denied in merchant context; original onboarding state unchanged. Executive invalid-input scope separate";
 });
 const email=process.env.QA_EXEC_EMAIL,password=process.env.QA_EXEC_PASSWORD;
 if(!email||!password){
  for(const id of ["DEV-EXEC-008","T02-QA-EXEC-ACTIVATION","T04-QA-PLAN-ASSIGNMENT","T03-QA-SESSION-LOCK","T05-QA-EXEC-DELETE-GUARD","C01-X06-EXEC-WORKSPACE","C03-X05-EXEC-RECOVERY"])report(id,"Blocked","Dedicated QA Executive repository secrets not configured; no privilege bypass");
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
  const access=await api("/owner/access","GET",undefined,execToken);assert.equal(access.status,200);const canLifecycle=access.data.primary===true||access.data.permissions?.includes("stores.lifecycle");report("QA02-EXEC-ACCESS",canLifecycle?"Passed":"Blocked",canLifecycle?"Authenticated Executive has stores.lifecycle permission":"Authenticated Executive lacks stores.lifecycle permission; no writes attempted");
  await check("C01-X06-EXEC-WORKSPACE",async()=>{
   await owner.getByLabel("Search stores").fill(fixture.slug);
   const filters=owner.locator(".bzExecutiveStoreFilters"),card=owner.locator(".executiveStoreCard").filter({hasText:fixture.slug});await card.waitFor();
   for(const width of [320,390,768,1280,1920]){await owner.setViewportSize({width,height:900});assert.ok(await filters.evaluate(e=>e.scrollWidth<=e.clientWidth+2),"Filters overflow at "+width);assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2),"Card overflow at "+width);}
   await owner.setViewportSize({width:1280,height:900});await owner.getByLabel("Search stores").focus();await owner.keyboard.press("Tab");assert.ok(await owner.getByLabel("Store status").evaluate(e=>document.activeElement===e));return "Authenticated filters and exact synthetic card across five widths and keyboard traversal";
  });
  await owner.getByLabel("Search stores").fill(fixture.slug);await owner.locator(".executiveStoreCard").filter({hasText:fixture.slug}).click();
  await check("FC-01-WORKSPACE",async()=>{
   await openExactFixture();await owner.getByRole("button",{name:"Back to stores"}).click();const search=owner.getByLabel("Search stores");await search.fill(fixture.slug);const card=owner.locator(".executiveStoreCard").filter({hasText:fixture.slug});await card.waitFor();
   for(const width of [320,390,768,1280,1920]){await owner.setViewportSize({width,height:900});assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2));assert.ok(await search.isVisible());}
   await owner.setViewportSize({width:1280,height:900});await owner.evaluate(()=>document.body.style.zoom="2");try{assert.ok(await search.isVisible());await card.click();await openExactFixture();}finally{await owner.evaluate(()=>document.body.style.zoom="1");}return "Authenticated workspace five widths and 200% zoom navigation; theme and touch coverage separate";
  });
  await check("FC-02-INVALID-SEARCH",async()=>{
   await openExactFixture();await owner.getByRole("button",{name:"Back to stores"}).click();const search=owner.getByLabel("Search stores");await search.fill("no-match-"+fixture.slug);assert.equal(await owner.locator(".executiveStoreCard").count(),0);await search.fill(fixture.slug);await openExactFixture();return "Unknown search returns no cards; valid exact fixture retry succeeds";
  });
  await check("FC-03-X01-INDEPENDENT-EXEC",async()=>{
   const p=await page();let token;try{token=await login(p,"owner",email,password);await p.getByLabel("Search stores").fill(fixture.slug);await p.locator(".executiveStoreCard").filter({hasText:fixture.slug}).click();await p.locator(".executiveStoreDetail").waitFor();const list=await api("/owner/stores","GET",undefined,token);assert.equal(list.status,200);const actual=list.data.find(x=>x.slug===fixture.slug),original=await row();assert.equal(actual.id,original.id);assert.equal(actual.status,original.status);assert.equal(actual.plan,original.plan);await p.reload();await p.locator(".executiveStoreDetail").waitFor();assert.ok((await p.locator(".executiveStoreDetail").textContent()).includes(fixture.slug));return "Independent Executive login, exact fixture API comparison and detail reload";}finally{if(token)await api("/auth/owner/logout","POST",undefined,token).catch(()=>{});await p.close();}
  });
  await check("FC-06-SEARCH-BOUNDARIES",async()=>{
   await openExactFixture();await owner.getByRole("button",{name:"Back to stores"}).click();const search=owner.getByLabel("Search stores");for(const value of ["",fixture.slug.slice(0,1),fixture.slug,"x".repeat(1024)]){await search.fill(value);assert.equal(await search.inputValue(),value);if(value===fixture.slug)await owner.locator(".executiveStoreCard").filter({hasText:fixture.slug}).waitFor();if(value.length===1024)assert.equal(await owner.locator(".executiveStoreCard").count(),0);}await search.fill(fixture.slug);await openExactFixture();return "Empty, one-character, exact and 1024-character search vectors; no documented maximum asserted";
  });
  const recover=async()=>{
   const refresh=owner.locator(".bzManualHeadingRefresh"),alert=owner.locator(".bzExecutiveStoreError"),url=base+"/api/owner/stores";
   const original=await row();
   for(const code of [409,429,503]){
    let injected=0;const handler=async route=>{if(route.request().method()!=="GET")return route.continue();injected++;await route.fulfill({status:code,contentType:"application/json",body:JSON.stringify({message:"Controlled test rejection "+code})});};
    await owner.route(url,handler);
    try{
     stage="HTTP "+code+" refresh response";const rejection=owner.waitForResponse(r=>r.url()===url&&r.request().method()==="GET"&&r.status()===code,{timeout:45000});await refresh.click();await rejection;
     stage="HTTP "+code+" error alert";await alert.waitFor({timeout:45000});assert.ok(injected>0);
     if(canLifecycle){const action=original.planSelectionRequired?"Activate":original.status==="Inactive"?"Resume":"Set plan";assert.ok(await owner.locator(".executiveStoreDetail").getByRole("button",{name:action,exact:true}).isDisabled());}
    }finally{await owner.unroute(url,handler);}
    stage="HTTP "+code+" real retry";const retry=alert.getByRole("button",{name:"Retry stores"});await enabled(retry,stage);const success=owner.waitForResponse(r=>r.url()===url&&r.request().method()==="GET"&&r.status()===200,{timeout:45000});await retry.click();await success;await alert.waitFor({state:"hidden",timeout:45000});
    if(canLifecycle){const action=original.planSelectionRequired?"Activate":original.status==="Inactive"?"Resume":"Set plan";await enabled(owner.locator(".executiveStoreDetail").getByRole("button",{name:action,exact:true}),"HTTP "+code+" recovered action");}
   }
   await openExactFixture(true,true);const after=await row();assert.equal(after.status,original.status);assert.equal(after.plan,original.plan);assert.equal(after.expiresAt,original.expiresAt);assert.equal(after.planSelectionRequired,original.planSelectionRequired);
   return "Injected 409/429/503 confirmed, stale controls guarded, real 200 retry, detail retained, no lifecycle mutation";
  };
  if(!canLifecycle){
   await check("C03-X05-EXEC-RECOVERY",recover);
   for(const id of ["DEV-EXEC-008","T02-QA-EXEC-ACTIVATION","T04-QA-PLAN-ASSIGNMENT","T03-QA-SESSION-LOCK"])report(id,"Blocked","Executive lacks stores.lifecycle; no permission change or bypass");
   await check("T05-QA-EXEC-DELETE-GUARD",async()=>{assert.ok(await owner.getByRole("button",{name:"Delete permanently"}).isDisabled());return "Active tenant deletion disabled";});
  }else{
  // Run independent lifecycle cases before transport/reload fault injection.
  // A separate recovery case runs after them, even if activation fails.
  const activationPassed=await check("T02-QA-EXEC-ACTIVATION",async()=>{
   await openExactFixture();
   assert.equal(before.planSelectionRequired,true);assert.ok((await owner.locator(".executiveStoreDetail").textContent()).includes("Awaiting plan selection"));assert.ok((await owner.locator(".executiveStoreDetail").textContent()).includes("Not assigned yet"));
   const d=await decide("Activate","Activate store?","Confirm activation","Launch");await d.dialog.getByRole("button",{name:"Cancel",exact:true}).click();assert.equal((await row()).planSelectionRequired,true);
   const after=await mutate("Activate","Activate store?","Confirm activation","Launch");assert.equal(after.status,"Active");assert.equal(after.plan,"Launch");assert.equal(after.planSelectionRequired,false);assert.ok(Date.parse(after.expiresAt)>Date.now());assert.equal((await api("/stores/"+fixture.slug)).status,200);
   await freshAdminLogin();return "Exact dialog cancellation and confirmed activation, public catalog and Admin dashboard";
  });
  // Read the actual persisted state, not the previous test's verdict.
  // If activation was committed but a later assertion failed, continue.
  let current=await row();
  if(current.planSelectionRequired===true){
   await check("QA02-LIFECYCLE-FIXTURE-PREP",async()=>{
    stage="prepare only the run-specific synthetic fixture through authorized free trial";
    const trial=await api("/admin/start-tier-trial","POST",{name:"Launch"},adminToken);assert.equal(trial.status,200);
    await openExactFixture(true);await freshAdminLogin();
    return "Synthetic fixture prepared using normal free merchant trial; T02 Executive result unchanged";
   });
   current=await row();
  }
  const activeReady=current.status==="Active"&&!current.planSelectionRequired&&!!current.plan;
  if(activeReady){
  await check("T04-QA-PLAN-ASSIGNMENT",async()=>{
   await openExactFixture();
   const old=await row();const d=await decide("Set plan","Assign subscription plan?","Confirm plan assignment","Momentum");await d.dialog.getByRole("button",{name:"Cancel",exact:true}).click();assert.equal((await row()).plan,old.plan);assert.equal((await row()).expiresAt,old.expiresAt);
   const after=await mutate("Set plan","Assign subscription plan?","Confirm plan assignment","Momentum");assert.equal(after.plan,"Momentum");assert.ok(Date.parse(after.expiresAt)>Date.now());await openExactFixture(true,true);assert.ok((await owner.locator(".executiveStoreDetail").textContent()).includes("Momentum"));assert.equal((await row()).expiresAt,after.expiresAt);return "Plan cancellation, assignment and expiry persist after reload; no charge";
  });
  await check("FC-07-CONCURRENT-EXEC",async()=>{
   const p=await page();let token;try{token=await login(p,"owner",email,password);await p.getByLabel("Search stores").fill(fixture.slug);await p.locator(".executiveStoreCard").filter({hasText:fixture.slug}).click();await p.locator(".executiveStoreDetail").waitFor();const old=await row();
   await openExactFixture();const changed=await mutate("Set plan","Assign subscription plan?","Confirm plan assignment","Launch");assert.equal(changed.plan,"Launch");
   const refresh=p.locator(".bzManualHeadingRefresh");await enabled(refresh,"second Executive refresh");const pending=response(p,"/owner/stores","GET");await refresh.click();assert.equal((await pending).status(),200);await p.waitForFunction(()=>document.querySelector(".executiveStoreDetail")?.textContent.includes("Launch"));const read=await api("/owner/stores","GET",undefined,token);assert.equal(read.status,200);assert.equal(read.data.find(x=>x.id===fixtureId).plan,changed.plan);
   await mutate("Set plan","Assign subscription plan?","Confirm plan assignment",old.plan);await p.reload();await p.locator(".executiveStoreDetail").waitFor();assert.ok((await p.locator(".executiveStoreDetail").textContent()).includes(old.plan));return "Two Executive sessions converge after authorized plan changes and refresh; concurrent write conflict not asserted";
   }finally{if(token)await api("/auth/owner/logout","POST",undefined,token).catch(()=>{});await p.close();}
  });
  await check("FC-03-EMPTY-DATASET",async()=>{
   const p=await page();let token;try{await p.route(base+"/api/owner/stores",route=>route.request().method()==="GET"?route.fulfill({status:200,contentType:"application/json",body:"[]"}):route.continue());token=await login(p,"owner",email,password);await p.getByText("No stores have registered yet.",{exact:true}).waitFor();assert.equal(await p.locator(".executiveStoreCard").count(),0);await p.unroute(base+"/api/owner/stores");await p.reload();await p.getByLabel("Search stores").fill(fixture.slug);await p.locator(".executiveStoreCard").filter({hasText:fixture.slug}).waitFor();return "Injected empty directory renders explicit empty state; real directory restored after reload";}finally{if(token)await api("/auth/owner/logout","POST",undefined,token).catch(()=>{});await p.close();}
  });
  await check("FC-03-FAILED-WRITE",async()=>{
   await openExactFixture();const old=await row(),url=base+"/api/owner/stores/"+fixtureId;let intercepted=0;const handler=route=>{if(route.request().method()!=="PUT")return route.continue();intercepted++;return route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({message:"Controlled write rejection"})});};await owner.route(url,handler);
   try{const d=await decide("Suspend","Suspend store?","Confirm suspension");const pending=owner.waitForResponse(r=>r.url()===url&&r.request().method()==="PUT"&&r.status()===503);await d.confirm();await pending;assert.equal(intercepted,1);assert.equal((await row()).status,old.status);assert.equal((await api("/stores/"+fixture.slug)).status,200);}finally{await owner.unroute(url,handler);}await openExactFixture(true,true);assert.equal((await row()).plan,old.plan);return "Injected failed suspension write, exactly one intercepted request, persisted status and plan unchanged";
  });
  await check("T05-QA-EXEC-DELETE-GUARD",async()=>{await openExactFixture();assert.ok(await owner.getByRole("button",{name:"Delete permanently"}).isDisabled());return "Active tenant deletion disabled; no deletion attempted";});
  await check("DEV-EXEC-008",async()=>{
   await openExactFixture();await freshAdminLogin();const old=await row();assert.equal(old.status,"Active");
   let writes=0;const watch=req=>{if(req.method()==="PUT"&&new URL(req.url()).pathname.endsWith("/owner/stores/"+fixtureId))writes++;};
   owner.on("request",watch);
   try{const d=await decide("Suspend","Suspend store?","Confirm suspension");await d.dialog.getByRole("button",{name:"Cancel",exact:true}).click();await d.dialog.waitFor({state:"detached"});await openExactFixture(true,true);const after=await row();assert.equal(after.status,old.status);assert.equal(after.plan,old.plan);assert.equal(after.expiresAt,old.expiresAt);assert.equal(writes,0);assert.equal((await api("/stores/"+fixture.slug)).status,200);assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,200);await enabled(owner.locator(".executiveStoreDetail").getByRole("button",{name:"Suspend",exact:true}),"Suspend remains available after cancellation");}
   finally{owner.off("request",watch);}
   return "Exact synthetic store suspension dialog cancelled; zero lifecycle PUT requests; status, plan, expiry, catalog and Admin session unchanged after reload";
  });
  await check("T03-QA-SESSION-LOCK",async()=>{
   await openExactFixture();await freshAdminLogin();const old=await row();
   try{const locked=await mutate("Suspend","Suspend store?","Confirm suspension");suspended=true;assert.equal(locked.status,"Inactive");if(!access.data.primary){assert.ok(await owner.getByRole("button",{name:"Delete permanently"}).isDisabled());report("T05-QA-DELEGATED-SUSPENDED-GUARD","Passed","Delegated Executive deletion disabled even for suspended disposable fixture");}assert.equal((await api("/stores/"+fixture.slug)).status,404);assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,401);}
   finally{const current=await row();if(current.status==="Inactive"){await mutate("Resume","Resume store?","Confirm resume");suspended=false;}}
   const restored=await row();assert.equal(restored.status,"Active");assert.equal(restored.plan,old.plan);assert.equal(restored.expiresAt,old.expiresAt);assert.equal((await api("/stores/"+fixture.slug)).status,200);assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,401);await admin.reload();await admin.getByRole("button",{name:"Sign in",exact:true}).waitFor({timeout:60000});await freshAdminLogin();assert.equal((await api("/admin/products","GET",undefined,adminToken)).status,200);return "Actual suspend/restore, stale merchant token and browser session invalid, fresh login succeeds";
  });
  }else{for(const id of ["DEV-EXEC-008","T04-QA-PLAN-ASSIGNMENT","T03-QA-SESSION-LOCK","T05-QA-EXEC-DELETE-GUARD"])report(id,"Blocked","Exact fixture not active after authorized preparation");}
  await check("C03-X05-EXEC-RECOVERY",async()=>{await openExactFixture();return recover();});
  }
 }
 await check("X01-INDEPENDENT-MERCHANT-SESSION",async()=>{
  const p=await page();let token;
  try{token=await login(p,"admin",fixture.email,fixture.password);assert.notEqual(token,adminToken);const original=await api("/admin/settings","GET",undefined,adminToken),fresh=await api("/admin/settings","GET",undefined,token);
   assert.equal(original.status,200);assert.equal(fresh.status,200);assert.equal(fresh.data.brand.slug,fixture.slug);assert.equal(fresh.data.plan,original.data.plan);assert.equal(fresh.data.expiresAt,original.data.expiresAt);assert.equal(fresh.data.planSelectionRequired,original.data.planSelectionRequired);
   await p.reload();const retained=await api("/admin/settings","GET",undefined,token);assert.equal(retained.status,200);assert.equal(retained.data.brand.slug,fixture.slug);return "Two independently authenticated merchant sessions match persisted fixture plan/expiry and reload; Executive projection separate";
  }finally{if(token)await api("/auth/admin/logout","POST",undefined,token).catch(()=>{});await p.close();}
 });
 await check("X05-CATALOG-TRANSPORT",async()=>{
  const p=await page();const url=base+"/api/stores/"+independentSlug;
  try{
   await p.goto(url);assert.ok(await p.locator("body").textContent());
   for(const code of [409,429,503]){
    const handler=route=>route.fulfill({status:code,contentType:"application/json",body:JSON.stringify({message:"Controlled test transport rejection"})});
    await p.route(url,handler,{times:1});assert.equal((await p.goto(url)).status(),code);
    const retry=await p.goto(url);assert.equal(retry.status(),200);
   }
   await p.context().setOffline(true);let rejected=false;try{await p.goto(url,{timeout:10000});}catch{rejected=true;}finally{await p.context().setOffline(false);}assert.ok(rejected);
   const retry=await p.goto(url);assert.equal(retry.status(),200);return "Browser-injected 409/429/503 and offline, each followed by actual catalog 200; no Executive UI recovery claim";
  }finally{await p.close();}
 });
 await check("QA02-ISOLATION",async()=>{assert.equal((await api("/stores/"+independentSlug)).status,200);assert.equal(paidRequests,0);return "Existing synthetic store unaffected; zero paid checkout requests";});
}catch(e){report("QA02-SETUP","Failed",String(e.message||e).split("\n")[0].slice(0,180));}
finally{
 if(suspended)report("QA02-RESTORE","Failed","Synthetic fixture may require authorized resume; inspect exact fixture");
 if(adminToken)await api("/auth/admin/logout","POST",undefined,adminToken).catch(()=>{});
 if(execToken)await api("/auth/owner/logout","POST",undefined,execToken).catch(()=>{});
 await browser?.close();await mkdir("qa-evidence",{recursive:true});await writeFile("qa-evidence/qa02-live-qa.json",JSON.stringify({environment:environment.toUpperCase(),release:expected,fixture:fixture.slug,created,results},null,2));
 if(failed||results.some(r=>r.status==="Blocked"))process.exitCode=1;
}
