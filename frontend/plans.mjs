import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {mkdir,writeFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {chromium} from "playwright-core";
const base="https://storeengine-qa-web.pages.dev",expected=process.env.QA_EXPECTED_RELEASE;
const results=[],fixtures=[];let browser,paid=0;
const run=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
function report(id,status,detail){results.push({id,status,detail});console.log("QA07_AI "+JSON.stringify(results.at(-1)));}
async function check(id,fn){try{report(id,"Passed",await fn());return true;}catch(e){report(id,"Failed",String(e.message).split("\n")[0].slice(0,200));return false;}}
async function api(path,token,method="GET",body){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});assert.equal(r.status,200,method+" "+path+" HTTP "+r.status+(r.ok?"":" "+String((await r.json().catch(()=>null))?.message||"").slice(0,180)));return r.json();}
const response=(p,path,method="POST")=>p.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api"+path&&r.request().method()===method,{timeout:45000});
async function fixture(letter){const slug="qa07a-ci-"+run+"-"+letter,email=slug+"@example.com",password="Q!a9"+randomBytes(24).toString("hex");
 const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:"reduce"});p.setDefaultTimeout(30000);
 const f={slug,p,email,password,token:null};fixtures.push(f);
 await p.route("**/api/admin/subscription-payments",r=>{if(r.request().method()!=="GET"){paid++;return r.abort();}return r.continue();});
 await p.goto(base+"/admin.html");await p.getByRole("button",{name:/New here\? Create your store/}).click();for(let i=0;i<4;i++){await p.locator('select[name="businessCountry"]:enabled,button:has-text("Retry loading countries")').first().waitFor();const b=p.getByRole('button',{name:'Retry loading countries'});if(!await b.isVisible())break;await p.waitForTimeout(3000);if(await b.isVisible())await b.click()}await p.locator('select[name="businessCountry"]').selectOption("PK");
 for(const [k,v] of Object.entries({adminName:"QA07 AI CI",name:slug,slug,email,password}))await p.locator('input[name="'+k+'"]').fill(v);
 const signup=response(p,"/auth/signup");await p.locator("form button.cta").click();const registered=await signup;assert.equal(registered.status(),200,"Signup");assert.equal((await registered.json()).slug,slug);
 await p.goto(base+"/admin.html");await p.locator('input[name="email"]').fill(email);await p.locator('input[name="password"]').fill(password);
 const login=response(p,"/auth/admin/login");await p.getByRole("button",{name:"Sign in",exact:true}).click();const logged=await login;assert.equal(logged.status(),200,"Admin login");f.token=(await logged.json()).token;assert.ok(f.token);
 await p.getByRole("heading",{name:"Choose your Buildzy plan"}).waitFor({timeout:60000});assert.equal((await api("/admin/settings",f.token)).brand.slug,slug);return f;}
async function activate(f,name){await api("/admin/start-tier-trial",f.token,"POST",{name});await f.p.reload();await f.p.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});}

browser=await chromium.launch();
try{
const a=await fixture("plans"),p=a.p; p.setDefaultTimeout(12000);
async function cards(width){
await p.setViewportSize({width,height:850});const c=p.locator(".bzFlipPlan");await c.first().waitFor();
await p.waitForTimeout(700);
assert.equal(await c.count(),4);assert.deepEqual((await c.locator(".bzFlipName").allTextContents()).sort(),["Apex","Launch","Momentum","Scale"]);
const coords=await c.evaluateAll(cc=>cc.map(el=>{const b=el.getBoundingClientRect();return [b.top,b.width,b.height,b.left]}));
assert.ok(coords.every(([y,w,h])=>Math.abs(y-coords[0][0])<2&&Math.abs(w-coords[0][1])<2&&Math.abs(h-coords[0][2])<2&&w>0&&h>0),JSON.stringify(coords));return coords}
await check("ADM-R002-A01",async()=>JSON.stringify(await cards(1440)));
await check("ADM-R002-A02",async()=>{const coords=await cards(390);
for(const card of await p.locator(".bzFlipPlan").all()){await card.evaluate(el=>el.scrollIntoView({inline:"center",block:"center",behavior:"instant"}));await p.waitForTimeout(350);let b=await card.boundingBox();assert.ok(b.x>=-2&&b.x+b.width<=392,JSON.stringify(b))}
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));return "All four cards scrolled into view "+JSON.stringify(coords)});
await p.setViewportSize({width:1280,height:920});
await check("ADM-R002-A04",async()=>{const compare=p.getByText(/compare plans/i).first();if(await compare.isVisible())await compare.click();await p.waitForTimeout(550);assert.equal(await p.locator('.bzFlipPlan input[type=checkbox],table input[type=checkbox]').count(),0);assert.equal(await p.getByRole("checkbox",{name:/renew|recurring/i}).count(),0);console.log("Comparison",await p.locator("table").count(),await p.locator("td").first().innerHTML({timeout:900}).catch(()=>"absent"));return "No auto-renew enrollment option on initial cards or visible comparison."});
await check("ADM-R002-T01",async()=>{await activate(a,"Scale");await p.getByRole("button",{name:"Plans",exact:true}).first().click();await cards(1440);await p.reload();await cards(1440);let d=await api('/admin/plans',a.token);assert.deepEqual(d.plans.map(x=>x.name).sort(),["Apex","Launch","Momentum","Scale"]);assert.equal(d.currentPlan.name,"Scale");return "Overview to Plans, all four cards on one row before and after refresh, Scale persisted via API"});
}finally{await browser.close();if(results.some(r=>r.status!=="Passed"))process.exitCode=1}