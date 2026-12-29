import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {chromium} from "playwright-core";
const base="https://storeengine-qa-web.pages.dev",suffix=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
let key,browser,disposable,failed=false;
const report=(id,status,detail)=>{console.log("QA_AUTH_RESULT "+JSON.stringify({id,status,detail}));if(status==="Failed")failed=true;};
async function api(path,method="GET",body,token){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});return {status:r.status,data:await r.json().catch(()=>null)};}
async function fb(action,body){const r=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:"+action+"?key="+encodeURIComponent(key),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});return {status:r.status,data:await r.json().catch(()=>null)};}
async function test(id,fn){try{report(id,"Passed",await fn());}catch(e){report(id,"Failed",String(e.message).split("\n")[0].slice(0,160));}}
async function login(email,password,provider,fn){const p=await browser.newPage();try{await p.goto(base+"/executive.html");await p.getByRole("heading",{name:"Executive sign in",exact:true}).waitFor();await p.locator('input[name="email"]').fill(email);await p.locator('input[name="password"]').fill(password);const pending=p.waitForResponse(r=>r.request().method()==="POST"&&(provider?new URL(r.url()).pathname.endsWith(":signInWithPassword"):new URL(r.url()).pathname==="/api/auth/owner/login"),{timeout:30000});await p.getByRole("button",{name:"Sign in",exact:true}).click();return await fn(p,await pending);}finally{await p.close();}}
async function denied(p){assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith("storeengine.session.")&&k.endsWith(".owner")).length),0);assert.equal((await api("/owner/stores")).status,401);}
try{
const h=await api("/connection-health");assert.equal(h.status,200);assert.equal(h.data.environment,"qa");
const d=await api("/auth/owner/google");assert.equal(d.status,200);key=d.data.firebaseApiKey;
const g=await fb("createAuthUri",{providerId:"google.com",continueUri:"https://buildzy-qa.firebaseapp.com/__/auth/handler"});assert.equal(g.status,200);
const match=new URL(g.data.authUri).searchParams.get("client_id")===d.data.clientId;
report("A01-QA-CONFIG",match?"Passed":"Failed",match?"Live QA OAuth client matches Firebase provider; fresh exchange not verified.":"Live QA still returns stale OAuth client.");
browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
const email="qa-exec-negative-"+suffix+"@example.com",password="Qa9!"+randomBytes(24).toString("hex");
const f=await fb("signUp",{email,password,returnSecureToken:true});assert.equal(f.status,200);disposable=f.data.idToken;assert.ok(disposable);
await test("A05-QA-NEGATIVE",()=>login(email,password+"incorrect",true,async(p,r)=>{assert.equal(r.status(),400);await p.getByText(/Check your email and password in Firebase Authentication/).waitFor();await denied(p);return "Incorrect password HTTP 400, safe browser error, no Executive session; disposable unprivileged QA identity.";}));
await test("A04-QA-ROLE-DENIAL",()=>login(email,password,false,async(p,r)=>{assert.equal(r.status(),401);assert.equal((await r.json()).token,undefined);await denied(p);return "Correct Firebase credentials without Executive grant denied HTTP 401.";}));

 // QA-01-B batch: fresh anonymous browser contexts; never touch the saved Executive session.
 const openForm=async(options={})=>{const p=await browser.newPage(options);await p.goto(base+"/executive.html");await p.getByRole("heading",{name:"Executive sign in",exact:true}).waitFor();return p;};
 const signIn=p=>p.getByRole("button",{name:"Sign in",exact:true});
 const fill=async(p,e,pw)=>{await p.locator('input[name="email"]').fill(e);await p.locator('input[name="password"]').fill(pw);};
 await test("A06-QA-EMPTY",async()=>{const p=await openForm();try{let submits=0;p.on("request",r=>{if(r.method()==="POST"&&(r.url().includes("signInWithPassword")||r.url().includes("/auth/owner/login")))submits++;});await signIn(p).click();assert.equal(await p.locator('input[name="password"]').evaluate(e=>e.validity.valueMissing),true);await denied(p);assert.equal(submits,0);return "Empty credentials blocked by required-field validation; no login request or session.";}finally{await p.close();}});
 await test("X02-QA-INVALID",async()=>{const p=await openForm();try{await fill(p,"not-an-email",password);await signIn(p).click();await denied(p);const missing=await api("/auth/owner/login","POST",{});const malformed=await api("/auth/owner/login","POST",{firebaseIdToken:"invalid-fixture-token"});for(const response of [missing,malformed]){assert.ok([400,401,403].includes(response.status),"Invalid identity HTTP "+response.status);assert.ok(!response.data?.token);}return "Malformed email cannot create session; missing and malformed identity rejected by actual QA API.";}finally{await p.close();}});
 await test("X05-QA-REJECTION",async()=>{const p=await openForm();try{await fill(p,email,password);const pattern=/accounts:signInWithPassword/;let hits=0;const offline=async route=>{hits++;await route.abort("internetdisconnected");};await p.route(pattern,offline);const offlineRequest=p.waitForEvent("requestfailed",{predicate:r=>r.url().includes("accounts:signInWithPassword")});await signIn(p).click();await offlineRequest;await p.waitForFunction(()=>!Array.from(document.querySelectorAll("button")).find(b=>b.textContent.trim()==="Sign in")?.disabled);assert.equal(hits,1);await denied(p);await p.unroute(pattern,offline);const reject=async route=>{hits++;await route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:{message:"SERVICE_UNAVAILABLE"}})});};await p.route(pattern,reject);const rejectedResponse=p.waitForResponse(r=>r.url().includes("accounts:signInWithPassword")&&r.status()===503);await signIn(p).click();await rejectedResponse;await p.waitForFunction(()=>!Array.from(document.querySelectorAll("button")).find(b=>b.textContent.trim()==="Sign in")?.disabled);assert.equal(hits,2);await denied(p);await p.unroute(pattern,reject);const pending=p.waitForResponse(r=>r.request().method()==="POST"&&new URL(r.url()).pathname==="/api/auth/owner/login");await signIn(p).click();assert.equal((await pending).status(),401);await denied(p);return "Browser-injected offline transport and 503 rejection; retry reaches live QA role check and denies unprivileged identity. Timeout not simulated.";}finally{await p.close();}});
 await test("X06-QA-LOGIN-LAYOUT",async()=>{for(const width of [320,390,768,1280,1920]){const p=await openForm({viewport:{width,height:900}});try{for(const selector of ['input[name="email"]','input[name="password"]'])assert.ok(await p.locator(selector).isVisible());assert.ok(await signIn(p).isVisible());const dimensions=await p.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));assert.ok(dimensions.scroll<=dimensions.width+2,"Horizontal overflow at "+width);await p.locator('input[name="email"]').focus();await p.keyboard.press("Tab");assert.ok(await p.locator('input[name="password"]').evaluate(el=>el===document.activeElement),"Keyboard focus order at "+width);}finally{await p.close();}}return "Login at 320/390/768/1280/1920 px; no horizontal page overflow; email-to-password keyboard focus. Authenticated dashboard responsive matrix still pending." ;});

 await test("X06-QA-ALTERNATE",async()=>{const p=await openForm();try{const em=p.locator('input[name="email"]'),pw=p.locator('input[name="password"]');await em.focus();await p.keyboard.press("Tab");assert.ok(await pw.evaluate(e=>e===document.activeElement));await p.keyboard.press("Shift+Tab");assert.ok(await em.evaluate(e=>e===document.activeElement));await fill(p,email,"a".repeat(250));const pending=p.waitForResponse(r=>r.request().method()==="POST"&&r.url().includes("accounts:signInWithPassword"));await pw.press("Enter");assert.equal((await pending).status(),400);await denied(p);}finally{await p.close();}const touch=await openForm({viewport:{width:390,height:844},hasTouch:true,isMobile:true});try{await signIn(touch).tap();assert.equal(await touch.locator('input[name="password"]').evaluate(e=>e.validity.valueMissing),true);await denied(touch);}finally{await touch.close();}return "Live QA keyboard forward/back and Enter submission with long invalid password; mobile touch validation; no session." ;});

 // X05: hold the provider response beyond the application's real 25s AbortSignal deadline.
 await test("X05-QA-TIMEOUT",async()=>{const p=await openForm();try{
  await fill(p,email,password);const pattern=/accounts:signInWithPassword/;let hits=0;
  let release;const held=new Promise(resolve=>{release=resolve;});
  const handler=async route=>{hits++;await held;await route.abort("timedout").catch(()=>{});};
  await p.route(pattern,handler);const start=Date.now();
  try{await signIn(p).click();await p.getByText("Firebase Authentication is unreachable. Try again.",{exact:true}).waitFor({timeout:35000});assert.ok(Date.now()-start>=24000,"Error occurred before real timeout");assert.equal(hits,1);assert.ok(await signIn(p).isEnabled());await denied(p);}
  finally{release();await p.unroute(pattern,handler);}
  const retry=p.waitForResponse(r=>r.request().method()==="POST"&&new URL(r.url()).pathname==="/api/auth/owner/login");await signIn(p).click();assert.equal((await retry).status(),401);await denied(p);
  return "Actual 25-second application deadline elapsed while provider response was withheld; safe error, no session, button re-enabled, retry reaches real QA role denial.";
 }finally{await p.close();}});
 // X06: exercise the deployed QA dashboard UI with synthetic read-only API responses.
 // No real Executive credential/session is exported, and no synthetic authentication reaches the Worker.
 await test("X06-QA-DASHBOARD-FIXTURE",async()=>{const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});try{
  const rows=Array.from({length:8},(_,i)=>({id:i+1,name:i===0?"Long QA store name "+"Sample ".repeat(12):"QA Store "+(i+1),adminName:"QA Fixture",email:"qa-fixture-"+i+"@example.com",slug:"qa-fixture-"+i,status:"Active",plan:"Launch",businessCountry:"PK",expiresAt:"2030-01-01T00:00:00Z",adminOnline:false,staff:[]}));
  let populated=true, mutations=0,errors=[];p.on("pageerror",e=>errors.push(e.name));
  await p.route("**/api/**",async route=>{const req=route.request(),path=new URL(req.url()).pathname;
   if(req.method()!=="GET"){mutations++;return route.fulfill({status:403,json:{message:"Read-only fixture"}});}
   const data={"/api/owner/stores":populated?rows:[],"/api/owner/access":{primary:true,permissions:[]},"/api/owner/presence":{executives:[],admins:[],staff:[],customers:[]},"/api/owner/profile":{name:"QA Fixture",email:"qa-fixture@example.com"},"/api/owner/plans":[],"/api/owner/fees":[{name:"Launch",fee:15000}],"/api/connection-health":{status:"ok",environment:"qa",initialized:true}};
   return route.fulfill({json:data[path]??{}});
  });
  await p.goto(base+"/executive.html");await p.getByRole("heading",{name:"Registered stores (8)",exact:true}).waitFor();
  for(const width of [320,390,768,1280,1920]){
   await p.setViewportSize({width,height:900});
   await p.getByRole("heading",{name:"Store approvals",exact:true}).waitFor();
   assert.equal(await p.locator(".executiveStoreCard").count(),8);
   const m=await p.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth,cards:[...document.querySelectorAll(".executiveStoreCard")].map(e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,width:b.width};})}));
   assert.ok(m.s<=m.w+2,"Dashboard page overflow at "+width+": "+m.s);
   for(const b of m.cards)assert.ok(b.left>=-2&&b.right<=m.w+2&&b.width>0,"Card clipped at "+width);
   const toggle=p.getByRole("button",{name:"Toggle Executive menu"});
   if(await toggle.isVisible()){await toggle.tap();assert.equal(await toggle.getAttribute("aria-expanded"),"true");await p.getByRole("button",{name:"Stores & approvals",exact:true}).click();}
   const card=p.locator(".executiveStoreCard").first();await card.focus();await p.keyboard.press("Enter");await p.getByRole("heading",{name:"Store details",exact:true}).waitFor();const back=p.getByRole("button",{name:/Back to stores/});await back.focus();await p.keyboard.press("Enter");await p.getByRole("heading",{name:"Registered stores (8)",exact:true}).waitFor();
  }
  populated=false;await p.getByRole("button",{name:"Refresh",exact:true}).click();await p.getByText("No stores have registered yet.",{exact:true}).waitFor();assert.equal(await p.locator(".executiveStoreCard").count(),0);
  populated=true;await p.getByRole("button",{name:"Refresh",exact:true}).click();await p.getByRole("heading",{name:"Registered stores (8)",exact:true}).waitFor();
  assert.equal(mutations,0);assert.equal(errors.length,0,"Dashboard page errors: "+errors.join(","));
  return "Deployed QA Executive dashboard UI with synthetic read-only session/data: 5 widths, populated/empty/recovery, long labels, card bounds, mobile menu and keyboard detail navigation. No live authenticated API or business mutations.";
 }finally{await p.close();}});
const e=process.env.BUILDZY_QA_EXECUTIVE_EMAIL,pw=process.env.BUILDZY_QA_EXECUTIVE_PASSWORD;
if(!e||!pw){report("A04-QA-POSITIVE","Blocked","Approved QA Executive credentials not configured.");report("A05-QA-EXECUTIVE","Blocked","Dedicated approved Executive account unavailable.");}
else {
let token;
try{await login(e,pw,false,async(p,r)=>{assert.equal(r.status(),200);const d=await r.json();if(d.mfaRequired&&!d.token){report("A04-QA-POSITIVE","Blocked","Password accepted; authorized MFA input required.");return;}token=d.token;assert.ok(token);assert.equal((await api("/owner/stores","GET",undefined,token)).status,200);await p.reload();assert.equal((await api("/owner/stores","GET",undefined,token)).status,200);report("A04-QA-POSITIVE","Passed","Approved password login and protected API after reload.");});}catch(e){report("A04-QA-POSITIVE","Failed","Authorized password assertion failed.");}finally{if(token)await api("/auth/owner/logout","POST",undefined,token).catch(()=>{});}
await test("A05-QA-EXECUTIVE",()=>login(e,pw+"incorrect",true,async(p,r)=>{assert.equal(r.status(),400);await p.getByText(/Check your email and password in Firebase Authentication/).waitFor();await denied(p);return "Dedicated Executive wrong password rejected with HTTP 400 and no session.";}));
}
report("A01-QA-FRESH","Blocked","Fresh authorized Google account exchange not available to runner.");
}catch(e){report("SETUP","Failed",String(e.message).split("\n")[0].slice(0,160));}
finally{if(disposable){const d=await fb("delete",{idToken:disposable}).catch(()=>({status:0}));report("CLEANUP",d.status===200?"Passed":"Failed","Disposable Firebase identity delete HTTP "+d.status);}await browser?.close();if(failed)process.exitCode=1;}
