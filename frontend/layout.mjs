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
import {adminTabLabels as labels} from "../checkout-service/packageNavigation.mjs";import {themes} from "./src/themes.js";
const list=[["ADM-R001-C01","Dashboard"],["ADM-R002-C01","Plans"],["ADM-R006-C01","Product Addition"],["ADM-R007-C01","Product Details"],["ADM-R008-C01","Warehouses"],["ADM-R010-C01","Orders Status"],["ADM-R011-C01","Manual & Draft Orders"],["ADM-R012-C01","Fraud Detection & Review"],["ADM-R013-C01","Point of Sale"],["ADM-R014-C01","Customers / CRM"],["ADM-R015-C01","Customer Support"],["ADM-R016-C01","B2B & Wholesale"],["ADM-R017-C01","Header Designer"],["ADM-R018-C01","Design Studio"],["ADM-R019-C01","Checkout Designer"],["ADM-R020-C01","Sign In / Sign Up Designer"],["ADM-R021-C01","Menu Designer"],["ADM-R022-C01","Store"],["ADM-R023-C01","Business Templates"],["ADM-R024-C01","Hero banner"],["ADM-R025-C01","Category showcase"],["ADM-R026-C01","Featured products"],["ADM-R027-C01","Collection Designer"],["ADM-R028-C01","Wishlist Designer"],["ADM-R029-C01","Product Discovery"],["ADM-R030-C01","Typography & Error Page"],["ADM-R031-C01","Section Animations"],["ADM-R032-C01","Scheduled Publishing"],["ADM-R033-C01","Automated Mobile Testing"],["ADM-R034-C01","Catalog section"],["ADM-R035-C01","Store story"],["ADM-R036-C01","Footer"],["ADM-R037-C01","Languages"],["ADM-R038-C01","Store SEO"],["ADM-R039-C01","Product SEO"],["ADM-R040-C01","Category SEO"],["ADM-R041-C01","Collection SEO"],["ADM-R042-C01","Technical SEO"],["ADM-R043-C01","Redirect Manager"],["ADM-R044-C01","Robots.txt"],["ADM-R045-C01","Analytics Integration"],["ADM-R046-C01","Google Tag Manager"],["ADM-R047-C01","Keyword Tracking"],["ADM-R048-C01","Bulk SEO"],["ADM-R049-C01","Search Console"],["ADM-R050-C01","Performance"],["ADM-R051-C01","SEO Health"],["ADM-R052-C01","Blog Management"],["ADM-R053-C01","Product Promotions"],["ADM-R054-C01","Coupons & Campaigns"],["ADM-R055-C01","Newsletter & Offers"],["ADM-R056-C01","Campaign Performance"],["ADM-R057-C01","Abandoned Checkouts"],["ADM-R058-C01","Marketing Automation"],["ADM-R059-C01","Loyalty & Referrals"],["ADM-R060-C01","Gift Cards"],["ADM-R061-C01","Courier Configuration"],["ADM-R062-C01","Country Shipping & Tax"],["ADM-R063-C01","Payment Gateways"],["ADM-R064-C01","Sales Reports"],["ADM-R065-C01","Profit & Loss"],["ADM-R066-C01","Best-selling Products"],["ADM-R067-C01","Customer Acquisition"],["ADM-R068-C01","Conversion Analytics"],["ADM-R069-C01","Average Order Value"],["ADM-R070-C01","Traffic Sources"],["ADM-R071-C01","Abandoned Carts"],["ADM-R072-C01","Returning Customers"],["ADM-R073-C01","Custom Report Builder"],["ADM-R074-C01","Traffic report"],["ADM-R075-C01","Cookie Consent"],["ADM-R076-C01","Unlock Custom Domain"],["ADM-R077-C01","Domain Configuration"],["ADM-R078-C01","Application Marketplace"],["ADM-R079-C01","Developer Center"],["ADM-R080-C01","Public API"],["ADM-R081-C01","Webhooks"],["ADM-R082-C01","AI Center"],["ADM-R083-C01","Store Settings"],["ADM-R084-C01","My profile"],["ADM-R085-C01","Staff & permissions"],["ADM-R086-C01","Buildzy Support"],["ADM-R087-C01","Mobile App"]], wait=ms=>new Promise(r=>setTimeout(r,ms));
browser=await chromium.launch();
try{const a=await fixture("layout"),p=a.p;await p.waitForTimeout(3200);await activate(a,"Scale");await p.waitForTimeout(1300);
p.on('console',m=>{if(m.text().startsWith('UNNAMED'))console.log(m.text())});const errors=[];p.on("pageerror",e=>errors.push(e.name));p.setDefaultTimeout(5000);
for(const [id,screen] of list.filter(([id])=>["ADM-R020-C01"].includes(id))){
 const tab=Object.keys(labels).find(k=>labels[k]===screen);
 const sizes=[];errors.length=0;
 try{
 assert.ok(tab,"No route for "+screen);
 await p.setViewportSize({width:1280,height:880});
 await p.evaluate(k=>location.hash=window.NW_LOCAL?"/admin#"+k:k,tab);
 await p.waitForFunction(k=>[...document.querySelectorAll("main h1")].some(h=>h.textContent.trim()===k),tab==="dashboard"?"Admin dashboard":screen,{timeout:5000});
 await wait(850);for(const name of ["Sign In","Sign Up"]){await p.getByRole("tab",{name,exact:true}).click();let u=p.getByLabel("Artwork / banner HTTPS URL",{exact:true}),f=p.getByLabel("Upload artwork or banner",{exact:true});assert.equal(await f.getAttribute("type"),"file");await u.focus();await p.keyboard.press("Tab");assert.ok(await f.evaluate(e=>e===document.activeElement));console.log("PASS live label and focus",name)}
 for(const width of [360,768,1280,1920]){
 await p.setViewportSize({width,height:880});
 const t=themes[sizes.length];await p.evaluate(t=>{for(let [k,v] of Object.entries(t.vars))document.documentElement.style.setProperty("--"+k,v);document.documentElement.dataset.storeTheme=t.id},t);
 await wait(110);
 const el=p.locator("main :is(button,a[href],input,select,textarea):visible:not([disabled])").first();await el.focus({timeout:1500});await p.keyboard.press("Tab");
 const r=await p.evaluate(()=>{
 const m=document.querySelector("main"),visible=el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
 const all=[...m.querySelectorAll("button,input,textarea,select,a[href]")].filter(visible);
 const clipped=all.filter(el=>{const b=el.getBoundingClientRect();if(b.left>=-2&&b.right<=innerWidth+2)return false;for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){if(/auto|scroll/.test(getComputedStyle(a).overflowX)&&a.scrollWidth>a.clientWidth)return false}return true});
 const bad=all.filter(e=>!e.labels?.length&&![e.textContent,e.getAttribute("aria-label"),e.getAttribute("aria-labelledby"),e.title,e.placeholder,e.querySelector("img")?.alt].some(x=>x?.trim()));
 for(const e of bad)console.log("UNNAMED",e.outerHTML.slice(0,200));return [document.documentElement.scrollWidth-innerWidth,all.length,clipped.length,bad.length,!!document.activeElement&&document.activeElement!==document.body,m.innerText.length,!!m.innerText.match(/Access denied|failed to load|Upgrade required|not included in your plan/i)]});
 sizes.push([width,...r])
 }
 const detail=JSON.stringify(sizes);
 if(errors.length||sizes.some(([,overflow,count,clip,bad,focus,len,locked])=>overflow>2||count<1||clip||bad||!focus||len<60||locked))report(id,"Review",detail+" "+errors.join(","));else report(id,"Passed",screen+" widths 360/768/1280/1920, 4 themes, focus, names, bounds, no uncaught errors "+detail)
 }catch(e){report(id,"Blocked",screen+" "+await p.locator("main h1").first().innerText({timeout:500}).catch(()=>"none")+" "+e.message.split("\n")[0].slice(0,100))}
}
}finally{await browser.close();if(results.length!==1||results[0].status!=="Passed")process.exitCode=1}
