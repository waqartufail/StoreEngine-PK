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
async function api(path,token,method="GET",body){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});assert.ok(r.status===200||r.status===201,method+" "+path+" HTTP "+r.status+(r.ok?"":" "+String((await r.json().catch(()=>null))?.message||"").slice(0,180)));return r.json();}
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
const a=await fixture("feed");await a.p.waitForTimeout(2000);await activate(a,"Scale");
assert.equal((await api("/admin/settings",a.token)).brand.slug,a.slug);
const get=async path=>api(path,a.token);
const product={name:"Independent green tea",price:1499.5,stock:5,category:"QA",weightKg:1,shippingCharge:0,sku:"GT-DEMO",description:"Fresh",imageUrl:"https://example.com/tea.png",published:true,promoKind:"None",promoValue:0,promoLabel:""};
await a.p.close();await new Promise(r=>setTimeout(r,4500));
for(let i=0;i<3;i++){
assert.equal((await get("/admin/settings")).brand.slug,a.slug);
const current=(await get("/admin/products")).filter(x=>x.sku===product.sku||x.name===product.name);assert.ok(current.length<2);if(current.length===1){assert.equal(current[0].sku,product.sku);break}
try{await api("/admin/products",a.token,"POST",product);break}catch(e){if(!e.message.includes("HTTP 409 Store changed while opening")||i===2)throw e;console.log("Snapshot conflict; rechecking SKU before retry");await new Promise(r=>setTimeout(r,4000*(i+1)))}
}
const stored=(await get("/admin/products")).find(x=>x.name===product.name);assert.ok(stored);
const p=await browser.newPage({serviceWorkers:"block",hasTouch:true});p.setDefaultTimeout(24000);
await p.goto(base+"/admin.html");await p.locator("input[name=email]").fill(a.email);await p.locator("input[name=password]").fill(a.password);
const login=response(p,"/auth/admin/login");await p.getByRole("button",{name:"Sign in",exact:true}).click();assert.equal((await login).status(),200);await p.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});
let down=true,writes=0,hits=0;
await p.route("**/api/admin/products*",async r=>{if(r.request().method()!=="GET"){writes++;return r.abort()}
hits++;if(down)return r.fulfill({status:503,json:{message:"Temporary read error"}});return r.continue()});
await p.evaluate(()=>location.hash="/admin#commerceChannels");
const download=p.getByRole("button",{name:"Download product feed",exact:true}),retry=p.getByRole("button",{name:"Retry loading products",exact:true});
await retry.waitFor();assert.ok(await download.isDisabled());assert.ok(hits>0);down=false;
await retry.click();await p.waitForFunction(()=>Array.from(document.querySelectorAll("button")).some(el=>el.innerText==="Download product feed"&&!el.disabled));
assert.equal(writes,0);console.log("PASS manual catalog retry");
const promise=p.waitForEvent("download");await download.click();const dl=await promise;const lines=[];for await(const x of await dl.createReadStream())lines.push(x);
const rows=Buffer.concat(lines).toString("utf8").trim().split("\n").slice(1).map(x=>x.split("\t"));
assert.equal(rows.length,1);const [id,title,desc,url,image,stock,price]=rows[0];assert.equal(id,String(stored.id));assert.equal(title,product.name);assert.equal(desc,product.description);assert.equal(stock,"in_stock");assert.equal(price,"1499.50 PKR");assert.equal(image,product.imageUrl);assert.equal(new URL(url).searchParams.get("product"),stored.seo?.urlSlug||String(stored.id));
report("ADM-R009-C03","Passed","Synthetic QA product read back from API. New browser sign-in, forced 503, export disabled, manual retry, single TSV row matched ID, title, description, link, image, price and stock.");
const cdp=await p.context().newCDPSession(p);
await p.getByRole("button",{name:"Operations & recovery",exact:true}).click();await p.getByRole("heading",{name:"Marketplace operations & recovery",exact:true}).waitFor();
for(let width of [320,360,390,768,1280,1920]){
await p.setViewportSize({width,height:880});await p.waitForTimeout(250);
for(let z of [1,2]){await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:z});const m=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,visualViewport.scale,document.querySelectorAll('.bzCommerceWorkspace button').length]);assert.equal(m[2],z);assert.ok(m[1]<=m[0]+2);assert.ok(m[3]>0);console.log("SIZE",m)}
await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});await download.focus();assert.ok(await download.evaluate(el=>el===document.activeElement));const result=p.waitForEvent("download");if(width<=390)await download.tap();else await p.keyboard.press('Enter');assert.ok(!(await (await result).failure()))}
console.log("PASS QA release narrow page with operations, 12 viewport/zoom vectors and 6 downloads");
}finally{await browser.close()}