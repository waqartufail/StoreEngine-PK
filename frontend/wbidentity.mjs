import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright-core";
const base="https://storeengine-qa-web.pages.dev",expected=process.env.QA_EXPECTED_RELEASE;
const results=[],fixtures=[];let browser,paid=0,ownerToken;
const run=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
function report(id,status,detail){results.push({id,status,detail});console.log("CASE "+JSON.stringify(results.at(-1)));}
async function check(id,fn){try{report(id,"Passed",await fn());return true;}catch(e){report(id,"Failed",String(e.message).split("\n")[0].slice(0,125)+" "+e.stack?.split("\n").find(x=>x.includes(".mjs:"))?.split("/").pop());return false;}}
async function api(path,token,method="GET",body){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});assert.equal(r.status,200,path+" HTTP "+r.status);return r.json();}
const response=(p,path,method="POST")=>p.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api"+path&&r.request().method()===method,{timeout:45000});
async function fixture(letter){const slug="workbook-ci-"+run+"-"+letter,email=slug+"@example.com",password="Q!a9"+randomBytes(24).toString("hex");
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

browser=await chromium.launch();try{
await executiveSession();const list=()=>api("/owner/stores",ownerToken);
const exactly=async f=>{const l=(await list()).filter(s=>s.email===f.email||s.slug===f.slug);assert.equal(l.length,1);assert.equal(l[0].slug,f.slug);assert.equal(l[0].email,f.email);return l[0]};
const enter=async(p,f)=>{await p.goto(base+"/admin.html");await p.getByRole("button",{name:/New here/}).click();await p.locator('select[name=businessCountry]').selectOption("PK");for(let [k,v] of Object.entries({adminName:"QA",name:f.slug,slug:f.slug,email:f.email,password:f.password}))await p.locator("input[name="+k+"]").fill(v)};
const choose=async(f,plan)=>{const s=await exactly(f);const r=await raw("/owner/stores/"+s.id,ownerToken,"PUT",{action:"Activate",plan});assert.equal(r.status,204,"activate "+plan+" HTTP "+r.status);let updated=await exactly(f);assert.equal(updated.plan,plan);assert.equal(updated.status,"Active");return updated};
for(const [tail,email] of [["A02",""],["A03","not-an-email"]])await check("E2E-R001-"+tail,async()=>{
 let p=await browser.newPage(),slug="qa-invalid-"+run+"-"+tail.toLowerCase(),requests=0;await enter(p,{slug,email,password:"Qa!"+randomBytes(16).toString("hex")});p.on("request",r=>{if(r.url().endsWith("/auth/signup"))requests++});await p.locator("form button.cta").click();await p.waitForTimeout(500);assert.ok(await p.locator("input[name=email]").evaluate(x=>!x.validity.valid));assert.equal(requests,0);assert.ok(!(await list()).some(s=>s.slug===slug));await p.close();return "Browser validation, zero signup requests and no merchant in QA directory"});
const f=await fixture("tiers");
await check("E2E-R001-A06",async()=>{await exactly(f);const orders=await raw("/admin/orders",f.token),shop=await raw("/stores/"+f.slug);assert.ok([403,409].includes(orders.status),"orders "+orders.status);assert.ok([403,404,409].includes(shop.status),"public "+shop.status);return "Signed in to plan selection, orders "+orders.status+", public storefront "+shop.status});
await check("E2E-R001-A04",async()=>{const s=await exactly(f),p=await browser.newPage();await enter(p,{...f,slug:"dup-"+f.slug,password:"Q9!"+randomBytes(20).toString("hex")});await p.locator("form button.cta").click();await p.waitForTimeout(2600);assert.equal((await exactly(f)).id,s.id);assert.ok(!(await list()).some(x=>x.slug==="dup-"+f.slug));assert.equal((await api("/admin/settings",f.token)).brand.slug,f.slug);assert.match(await p.locator("body").innerText(),/already|registered|in use|exists/i);await p.close();return "Duplicate rejected, one original identity, store unchanged"});
await check("E2E-R001-A01",async()=>{await choose(f,"Launch");await f.p.reload();await f.p.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor();assert.equal((await api("/admin/settings",f.token)).brand.slug,f.slug);return "Unique tenant and admin, explicit activation, correct dashboard and settings"});
await check("E2E-R004-A05",async()=>{for(const [path,t] of [["/owner/stores",f.token],["/admin/orders",ownerToken]]){const r=await raw(path,t);assert.ok([401,403].includes(r.status));assert.ok(!Array.isArray(r.data))}return "Both role-mismatched requests denied"});
await check("E2E-R004-A04",async()=>{for(const path of ["/owner/stores","/admin/orders","/admin/settings"]){const r=await raw(path);assert.ok([401,403].includes(r.status))}return "No session, all protected APIs rejected"});
await check("E2E-R006-T01",async()=>{
 const sequence=["Launch","Momentum","Scale","Apex","Launch","Scale","Momentum","Apex","Momentum","Launch","Apex","Scale","Launch"],seen=new Set();
 for(let i=1;i<sequence.length;i++){let to=sequence[i],from=sequence[i-1];assert.equal((await exactly(f)).plan,from);await choose(f,to);let s=await api("/admin/settings",f.token);assert.equal(s.plan,to);assert.equal(s.brand.slug,f.slug);seen.add(from+">"+to);console.log("TRANSITION",from,to);await f.p.waitForTimeout(450)}
 assert.equal(seen.size,12);return "All 12 directed changes validated independently through Executive and merchant APIs, identity preserved"});
}finally{for(const f of fixtures)if(f.token)await raw("/auth/admin/logout",f.token,"POST").catch(()=>{});if(ownerToken)await raw("/auth/owner/logout",ownerToken,"POST").catch(()=>{});await browser.close();if(results.some(x=>x.status!=="Passed"))process.exitCode=1}