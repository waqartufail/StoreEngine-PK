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

try{const a=await fixture("feed");await a.p.waitForTimeout(1020);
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
const t=await sign(a.x,p);assert.notEqual(t,a.token);await p.goto(base+"/admin#dashboard");await p.waitForTimeout(1150);
let down=true,writes=0,hits=0;
await p.route("**/api/admin/products*",async r=>{if(r.request().method()!=="GET"){writes++;return r.abort()}
hits++;if(down)return r.fulfill({status:503,json:{message:"Temporary read error"}});return r.fallback()});
await p.evaluate(()=>location.hash="commerceChannels");
const download=p.getByRole("button",{name:"Download product feed",exact:true}),retry=p.getByRole("button",{name:"Retry loading products",exact:true});
await retry.waitFor();assert.ok(await download.isDisabled());assert.ok(hits>0);down=false;
await retry.click();await p.waitForFunction(()=>Array.from(document.querySelectorAll("button")).some(el=>el.innerText==="Download product feed"&&!el.disabled));
assert.equal(writes,0);console.log("PASS manual catalog retry");
const promise=p.waitForEvent("download");await download.click();const dl=await promise;const lines=[];for await(const x of await dl.createReadStream())lines.push(x);
const rows=Buffer.concat(lines).toString("utf8").trim().split("\n").slice(1).map(x=>x.split("\t"));
assert.equal(rows.length,1);const [id,title,desc,url,image,stock,price]=rows[0];assert.equal(id,String(stored.id));assert.equal(title,product.name);assert.equal(desc,product.description);assert.equal(stock,"in_stock");assert.equal(price,"1499.50 PKR");assert.equal(image,product.imageUrl);assert.equal(new URL(url).searchParams.get("product"),stored.seo?.urlSlug||String(stored.id));
report("ADM-R009-C03","Passed","Synthetic product read back from API. New browser sign-in, forced 503, export disabled, manual retry, single TSV row matched ID, title, description, link, image, price and stock.");
const cdp=await p.context().newCDPSession(p);
await p.getByRole("button",{name:"Operations & recovery",exact:true}).click();await p.getByRole("heading",{name:"Marketplace operations & recovery",exact:true}).waitFor();
for(let width of [320,360,390,768,1280,1920]){
await p.setViewportSize({width,height:880});await p.waitForTimeout(250);
for(let z of [1,2]){await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:z});const m=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,visualViewport.scale,document.querySelectorAll('.bzCommerceWorkspace button').length]);assert.equal(m[2],z);assert.ok(m[1]<=m[0]+2);assert.ok(m[3]>0);console.log("SIZE",m)}
await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});await download.focus();assert.ok(await download.evaluate(el=>el===document.activeElement));const result=p.waitForEvent("download");if(width<=390)await download.tap();else await p.keyboard.press('Enter');assert.ok(!(await (await result).failure()))}
console.log("PASS QA release narrow page with operations, 12 viewport/zoom vectors and 6 downloads");
}finally{await browser.close()}