import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright-core";
const base="https://storeengine-qa-web.pages.dev",expected=process.env.QA_EXPECTED_RELEASE;
const results=[],fixtures=[];let browser,paid=0;
const run=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
function report(id,status,detail){results.push({id,status,detail});console.log("QA06_LIVE "+JSON.stringify(results.at(-1)));}
async function check(id,fn){try{report(id,"Passed",await fn());return true;}catch(e){report(id,"Failed",String(e.message).split("\n")[0].slice(0,200));return false;}}
async function api(path,token,method="GET",body){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});if(!r.ok)console.log("API status",path,r.status,(await r.clone().json().catch(()=>({}))).message?.slice(0,140));assert.equal(r.status,200,path+" HTTP "+r.status);return r.json();}
const response=(p,path,method="POST")=>p.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api"+path&&r.request().method()===method,{timeout:45000});
async function fixture(letter){const slug="qa06-qa-ci-"+run+"-"+letter,email=slug+"@example.com",password="Q!a9"+randomBytes(24).toString("hex");
 const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:"reduce"});p.setDefaultTimeout(30000);
 const f={slug,p,token:null};fixtures.push(f);
 await p.route("**/api/admin/subscription-payments",r=>{if(r.request().method()!=="GET"){paid++;return r.abort();}return r.continue();});
 await p.goto(base+"/admin.html");await p.getByRole("button",{name:/New here\? Create your store/}).click();await p.locator('select[name="businessCountry"]').selectOption("PK");
 for(const [k,v] of Object.entries({adminName:"QA06 CI",name:slug,slug,email,password}))await p.locator('input[name="'+k+'"]').fill(v);
 const signup=response(p,"/auth/signup");await p.locator("form button.cta").click();const registered=await signup;assert.equal(registered.status(),200,"Signup");assert.equal((await registered.json()).slug,slug);
 await p.goto(base+"/admin.html");await p.locator('input[name="email"]').fill(email);await p.locator('input[name="password"]').fill(password);
 const login=response(p,"/auth/admin/login");await p.getByRole("button",{name:"Sign in",exact:true}).click();const logged=await login;assert.equal(logged.status(),200,"Admin login");f.token=(await logged.json()).token;assert.ok(f.token);
 await p.getByRole("heading",{name:"Choose your Buildzy plan"}).waitFor({timeout:60000});assert.equal((await api("/admin/settings",f.token)).brand.slug,slug);return f;}
async function activate(f){await api("/admin/start-tier-trial",f.token,"POST",{name:"Launch"});await f.p.reload();await f.p.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});}
try{
 assert.match(expected||"",/^[a-f0-9]{40}$/);let ready=false;const deadline=Date.now()+600000;
 while(Date.now()<deadline){try{const r=await fetch(base+"/buildzy-release.json",{cache:"no-store",signal:AbortSignal.timeout(12000)});if(r.ok&&(await r.json()).commit===expected){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,15000));}
 assert.ok(ready,"Exact QA deployment not ready; no fixture created");report("QA-RELEASE","Passed",expected);
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});let a;
 if(!await check("QA-01",async()=>{a=await fixture("a");const denied=await fetch(base+"/api/admin/settings",{headers:{Origin:base,"X-NW-Request":"portal"}});assert.equal(denied.status,401);return "Actual registration, password login, tenant settings and anonymous denial";}))throw Error("Login prerequisite failed");
 await check("QA-05",async()=>{const d=await api("/admin/plans",a.token);assert.deepEqual(d.plans.map(x=>x.name).sort(),["Apex","Launch","Momentum","Scale"]);const cards=a.p.locator(".bzFlipPlan");await cards.first().waitFor();assert.equal(await cards.count(),4);for(const name of ["Launch","Momentum","Scale","Apex"]){const card=cards.filter({has:a.p.getByRole("button",{name:"View "+name+" plan details",exact:true})});assert.equal(await card.count(),1);assert.equal(await card.locator(".bzFlipName").textContent(),name);if(name==="Apex")assert.equal(await card.getByRole("button",{name:/Start for Free/}).count(),0);}return "Four real API tiers and rendered cards, no legacy tier or Apex trial";});
 await activate(a);
 const tile=label=>a.p.locator(".metricTile").filter({has:a.p.locator(".metricLabel").getByText(label,{exact:true})});
 await check("QA-02",async()=>{const d=await api("/admin/overview",a.token),s=await api("/admin/settings",a.token);assert.equal(s.brand.slug,a.slug);assert.equal(d.totalOrders,0);assert.deepEqual(d.products,[]);await tile("Total orders").getByText("0",{exact:true}).waitFor();await tile("Products").getByText("No products yet",{exact:true}).waitFor();await tile("Plans").getByText("Launch",{exact:true}).waitFor();if(await tile("Traffic").count()){await tile("Traffic").getByText(String(d.current),{exact:true}).waitFor();}return "Live synthetic empty-store order/product totals and current plan reconcile with API; traffic checked if entitled";});
 await check("QA-03",async()=>{for(const [label,key,heading] of [["Total orders","orders","Orders Status"],["Products","products","Product Addition"],["Plans","plans","Plans"]]){
  console.log("QA06_NAV starting "+key);
  await tile(label).locator(".metricBody").click();
  await a.p.getByRole("heading",{level:1,name:heading,exact:true}).waitFor();
  const hash=new URL(a.p.url()).hash;assert.ok(hash==="#"+key||hash==="#/admin#"+key,"Unexpected route for "+key+": "+hash);
  await a.p.reload();await a.p.getByRole("heading",{level:1,name:heading,exact:true}).waitFor({timeout:60000});assert.equal(new URL(a.p.url()).hash,hash);
  console.log("QA06_NAV verified "+key+" route and reload");
  await a.p.goto(base+"/admin.html"+(hash.startsWith("#/admin#")?"#/admin#dashboard":"#dashboard"));await a.p.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});
 }return "Orders, Products and Plans navigation, exact heading and retained route after reload";});
 await check("QA-04",async()=>{const b=await fixture("b");await activate(b);const sa=await api("/admin/settings",a.token),sb=await api("/admin/settings",b.token);assert.equal(sa.brand.slug,a.slug);assert.equal(sb.brand.slug,b.slug);assert.notEqual(sa.brand.slug,sb.brand.slug);assert.notEqual(a.token,b.token);assert.equal((await api("/admin/overview",a.token)).totalOrders,0);assert.equal((await api("/admin/overview",b.token)).totalOrders,0);const denied=await fetch(base+"/api/owner/stores",{headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+a.token}});assert.equal(denied.status,401);return "Independent tenant sessions and settings scope; Executive access denied. Nonempty data isolation not covered";});
}catch(e){report("QA-SETUP","Failed",String(e.message).split("\n")[0].slice(0,200));}
finally{for(const id of ["QA-01","QA-02","QA-03","QA-04","QA-05"])if(!results.some(r=>r.id===id))report(id,"Blocked","Prerequisite failed");for(const f of fixtures){if(f.token)await fetch(base+"/api/auth/admin/logout",{method:"POST",headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+f.token},signal:AbortSignal.timeout(10000)}).catch(()=>{});}await browser?.close();if(paid)report("QA-SAFETY","Failed","Unexpected payment request blocked");await mkdir("qa-evidence",{recursive:true});await writeFile("qa-evidence/qa06-live-qa.json",JSON.stringify({release:expected,fixtures:fixtures.map(f=>f.slug),results},null,2));if(results.some(r=>r.status!=="Passed"))process.exitCode=1;}
