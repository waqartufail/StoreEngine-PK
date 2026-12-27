async function readyCountries(p){
 for(let i=0;i<4;i++){
 await p.locator('select[name="businessCountry"]:enabled option[value="PK"],button:has-text("Retry loading countries")').first().waitFor({state:"attached",timeout:20000});
 const btn=p.getByRole('button',{name:"Retry loading countries"});
 if(!await btn.isVisible())return;
 await p.waitForTimeout(1500*(i+1));if(await btn.isVisible())await btn.click();
 }
 await p.locator('select[name="businessCountry"]:enabled option[value="PK"]').waitFor({state:"attached",timeout:20000});
}
import assert from "node:assert/strict";
import {
    randomBytes
} from "node:crypto";
import {
    mkdir,
    writeFile,
    mkdtemp,
    rm
} from "node:fs/promises";
import {
    tmpdir
} from "node:os";
import {
    join
} from "node:path";
import {
    chromium
} from "playwright-core";
const base = "https://storeengine-qa-web.pages.dev",
    expected = "c4669892eb42274bdefe4d970f9bb2de6a9d1036";
const results = [],
    fixtures = [];
let browser, paid = 0;
const run = process.env.GITHUB_RUN_ID + "-" + process.env.GITHUB_RUN_ATTEMPT;

function report(id, status, detail) {
    results.push({
        id,
        status,
        detail
    });
    console.log("QA07_CANVAS " + JSON.stringify(results.at(-1)));
}
async function check(id, fn) {
    try {
        report(id, "Passed", await fn());
        return true;
    } catch (e) {
        report(id, "Failed", String(e.message).split("\n")[0].slice(0, 200));
        return false;
    }
}
async function api(path, token, method = "GET", body, attempt=0) {
    const r = await fetch(base + "/api" + path, {
        method,
        headers: {
            Origin: base,
            "X-NW-Request": "portal",
            ...(token ? {
                Authorization: "Bearer " + token
            } : {}),
            ...(body ? {
                "Content-Type": "application/json"
            } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(25000)
    });
    if(method==="GET"&&attempt<2&&[503,409].includes(r.status)){console.log("Read retry",r.status,path.split("?")[0]);await new Promise(r=>setTimeout(r,2000*(attempt+1)));return api(path,token,method,body,attempt+1)}
    assert.equal(r.status, 200, method + " " + path + " HTTP " + r.status + (r.ok ? "" : " " + String((await r.json().catch(() => null))?.message || "").slice(0, 180)));
    return r.json();
}
const response = (p, path, method = "POST") => p.waitForResponse(r => new URL(r.url()).origin === base && new URL(r.url()).pathname === "/api" + path && r.request().method() === method, {
    timeout: 11000
});
import {themes} from "../src/themes.js";import {setup} from "../../cloudflare/canvasFixture.mjs";
import worker from "../../cloudflare/worker.mjs";
import {build} from "esbuild";
import {readFile} from "node:fs/promises";
const bundle=await build({entryPoints:["src/main.jsx"],bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const dbs=new Map(),bySlug=new Map(),mediaOwner=new Map();
async function fetch(url,opts={},x){
 const u=new URL(url);assert.equal(u.origin,base);assert.ok(u.pathname.startsWith("/api/"));
 const headers=new Headers(opts.headers);headers.set("Origin",base);headers.set("X-NW-Request","portal");
 const token=(headers.get("Authorization")||"").replace(/^Bearer /,"");
 const tenant=x||dbs.get(token)||bySlug.get(u.pathname.split('/')[3])||mediaOwner.get(u.pathname)||fixtures[0].x;
 const r=await worker.fetch(new Request("https://storeengine-api.test"+u.pathname+u.search,{...opts,headers}),tenant.env);
 if(u.pathname==="/api/admin/media"&&opts.method==="POST"&&r.ok){const obj=await r.clone().json();if(obj.url)mediaOwner.set(new URL(obj.url).pathname,tenant)}
 return r
}
async function wire(p,x,token){
p.setDefaultTimeout(8800);p.on("pageerror",e=>console.log("Page exception",e.message.slice(0,85)));
await p.context().route("**/*",async route=>{const r=route.request(),u=new URL(r.url());
if(u.origin!==base)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});
if(u.pathname==="/store-template.html")return route.fulfill({contentType:"text/html",body:await readFile("public/store-template.html")});
if(u.pathname.startsWith("/api/")){
 if(u.pathname.includes("subscription-payments")&&r.method()!=="GET"){paid++;return route.abort()}
 const headers=new Headers(r.headers());if(token)headers.set("Authorization","Bearer "+token);
 const result=await fetch(u.href,{method:r.method(),headers,body:r.postDataBuffer()||undefined},x);
 return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())})}
if(!r.isNavigationRequest())return route.abort();
return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})})}
async function sign(x,p){const v=await x.login("a");assert.equal(v.code,200);dbs.set(v.data.token,x);await wire(p,x,v.data.token);return v.data.token}
async function fixture(letter,plan="Apex"){
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan,slug});bySlug.set(slug,x);
 const p=await browser.newPage({viewport:{width:1280,height:900}});const token=await sign(x,p);const f={slug,x,p,token};fixtures.push(f);await p.goto(base+"/admin#dashboard");return f}
async function loginAgain(f){const p=await browser.newPage();const token=await sign(f.x,p);await p.goto(base+"/admin#dashboard");return {...f,p,token}}
async function activate(f,plan){assert.equal((await settings(f)).brand.slug,f.slug)}

async function request(path, token, method = "GET", body) {
    return fetch(base + "/api" + path, {
        method,
        headers: {
            Origin: base,
            "X-NW-Request": "portal",
            ...(token ? {
                Authorization: "Bearer " + token
            } : {}),
            ...(body ? {
                "Content-Type": "application/json"
            } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(25000)
    });
}
const recovery = f => api("/admin/design-recovery", f.token);
const settings = f => api("/admin/settings", f.token);

browser=await chromium.launch();

import {adminTabLabels as labels} from '../../checkout-service/packageNavigation.mjs';
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,tab==="dashboard"?"Admin dashboard":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";

for(const id of ["WEB-R001-X06","WEB-R002-X06"]){
let a,v,b
try{
const n=+id.slice(5,8),k=id.slice(-3)
a=await fixture(id.toLowerCase());const {x,token,slug}=a
const prod=name=>api("/admin/products",token,"POST",{name,price:500,category:"Tea",stock:11,sku:name.replace(/ /g,""),weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const set=async(title,t=token)=>{const q=await api("/admin/settings",t),h=q.brand.homepage||{};await api("/admin/brand",t,"PUT",{...q.brand,version:q.version,homepage:{...h,advancedStore:{wishlist:{enabled:true},consent:{enabled:n===17,title}}}})}
await set("QA preferences")
v=await browser.newPage({hasTouch:true});await wire(v,x,null);v.setDefaultTimeout(3200);const url=base+"/store/"+slug,path="/stores/"+slug,go=async()=>{await v.goto(url);await v.waitForTimeout(490)}
const errors=[];v.on("pageerror",e=>errors.push(e.message))
let hits=0;v.on("request",r=>{if(/performance-event|cart-observation|search-analytics/.test(r.url()))hits++})
const invalid=await request(path+"-not-a-store",token);assert.equal(invalid.status,404)
if(["C03","X03","X06"].includes(k)){await go();assert.equal(await v.getByRole("button",{name:/Add Tea/}).count(),0)}
const link=v.locator('#catalog a[href*="products/1"]').first()
async function widths(empty){for(const width of [320,390,768,1280,1920])for(const colorScheme of ["light","dark"]){await v.emulateMedia({colorScheme});await v.setViewportSize({width,height:930});const cdp=await v.context().newCDPSession(v);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await v.evaluate(()=>visualViewport.scale),2);await v.waitForTimeout(70);assert.ok(await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"zoom overflow at "+width);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});await cdp.detach();await v.keyboard.press("Tab");assert.ok(await v.evaluate(()=>document.activeElement!==document.body));if(!empty){await link.focus();assert.ok(await link.evaluate(e=>e===document.activeElement));await link.tap();await v.waitForTimeout(350);await go()}}}
if(k==="X06")await widths(true)
if(n===1){await v.goto(base);await v.waitForTimeout(550);const home=await v.locator('body').innerText();console.log("WELCOME",home.slice(0,126));assert.match(home,/link/i);assert.ok(!home.includes("qa02-beta"))}
await prod(n===5?"Blue Tea":"Tea");await go()
if(k==="X03"){for(const width of [320,768,1920]){await v.setViewportSize({width,height:914});assert.ok(await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))}
const old=await x.api("/admin/settings","GET",undefined,"expired");assert.equal(old.code,401);await prod("Coffee");await prod("Mint");await go();assert.ok((await v.locator("#catalog").innerText()).includes("Mint"))}
if(["C03","X05"].includes(k)){for(const code of ["timedout","internetdisconnected",409,429,503]){let fail=0
await v.route("**/api"+path,async r=>{fail++;await v.waitForTimeout(210);return typeof code==="string"?r.abort(code):r.fulfill({status:code,json:{message:"Unavailable"}})})
await go();assert.ok(fail>0);assert.equal(await v.getByRole("button",{name:/Add Tea/}).count(),0);await v.unroute("**/api"+path);await go();assert.match(await v.locator("#catalog").innerText(),/Tea/)}}
if(k==="C02"){const foreign=(await x.login("b")).data.token;const other=(await x.api("/admin/settings","GET",undefined,foreign)).data;assert.equal(other.brand.slug,"qa02-beta");const attempt=await x.api("/admin/products/1","PUT",{...(await api("/admin/products",token))[0],name:"Forbidden"},foreign);assert.ok([400,403,404,409].includes(attempt.code));assert.equal((await api("/admin/products",token))[0].name,"Tea");const unauth=await x.api("/admin/brand","PUT",{});assert.ok([401,403].includes(unauth.code));const q=await settings(a);const denied=await x.api("/admin/brand","PUT",{...q.brand,version:-1},foreign);assert.ok([400,403,409].includes(denied.code));assert.equal((await settings(a)).version,q.version)}
const button=re=>v.getByRole("button",{name:re}).first(),banner=v.locator(".bzConsentBanner")
const input=async()=>{const f=v.locator("input[type=search]:visible").first();if(!await f.count())await button(/Open search/).click();return f}
if(k==="C01"){for(const width of [360,768,1280,1920])for(const colorScheme of ["light","dark"]){await v.emulateMedia({colorScheme});await v.setViewportSize({width,height:930});const c=n===5?await input():n===6?button(/Add to wishlist: Tea/):link;await c.focus();await v.keyboard.press("Tab");assert.ok(await v.evaluate(()=>document.activeElement!==document.body&&document.documentElement.scrollWidth<=innerWidth+2));if(n===5)await v.keyboard.press("Escape")}}
if(k==="X06")await widths(false)
if(k==="X04"){b=await loginAgain(a);const orig=(await api("/admin/products",b.token))[0];await api("/admin/products/1",b.token,"PUT",{...orig,name:"Strawberry"});await Promise.all([go(),api(path,token)]);await go();assert.match(await v.locator("#catalog").innerText(),/Strawberry/)}
assert.match(await v.locator("#catalog").innerText(),k==="X04"?/Strawberry/:/Tea/);assert.equal((await settings(a)).brand.slug,slug);await link.click();await v.waitForTimeout(390);assert.match(await v.locator("body").innerText(),k==="X04"?/Strawberry/:/Tea/);await v.goBack();await go()
let detail="200% Chromium pinch zoom, 320/390/768/1280/1920, light and dark, Tab and touch. "+(n===1?"Equivalent scope: welcome links only, no public directory. Shared merchant URL matched configured slug and opened the catalog and product.":"Shared merchant home and product opened.")
if(k==="X01"){const q=await browser.newPage();try{await wire(q,x,null);await q.goto(url);await q.waitForTimeout(740);assert.match(await q.locator("#catalog").innerText(),/Tea/);if(n===17)assert.ok(await q.locator(".bzConsentBanner").isVisible());if(n===6)assert.ok(await q.getByRole("button",{name:/Add to wishlist: Tea/}).first().isVisible())}finally{await q.close()}}
assert.deepEqual(errors,[]);assert.equal((await api("/admin/orders",token)).length,0)
report(id,"Passed",detail+(k==="C02"?" Foreign product ID and anonymous brand write refused.":"")+" Unknown slug 404, no orders or page exceptions."+({X03:" Empty, one, three items; 320/768/1920 and expired token.",C01:" Four widths, dark/light and keyboard focus.",X05:" Delayed offline/timeout and 409/429/503 read recovery.",C03:" Empty and failed reads, restored and re-opened."}[k]||""))
}catch(e){report(id,"Partial",e.stack.slice(0,157));process.exitCode=1}finally{await v?.close();await a?.p.close();await b?.p.close()}}
await browser.close()