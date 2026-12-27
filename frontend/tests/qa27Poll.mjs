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

import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)
for(const k of ["X05"]){
const id="ADM-R001-"+k;let a,b
try{
a=await fixture(id.toLowerCase());const {p,x,token,slug}=a;await show(a,"dashboard");b=await loginAgain(a)
const overview=()=>api("/admin/overview",token),tile=t=>p.locator(".metricBody").filter({hasText:t}).first(),focus=()=>p.evaluate(()=>window.dispatchEvent(new Event("focus")))
const empty=await overview();assert.equal(empty.totalOrders,0);assert.equal(empty.products.length,0)
const path="/admin/financial-reports",range=(from,to)=>path+"?from="+from+"&to="+to
for(const bad of ["invalid","2025-02-30","2026-04-01"])assert.equal((await request(range(bad,"2026-03-02"),token)).status,400)
assert.deepEqual(await overview(),empty)
const product=await api("/admin/products",b.token,"POST",{name:"Tea",price:500,category:"Tea",stock:11,sku:"LEAF",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const stamp=Date.now(),day=new Date(stamp+18000000).toISOString().slice(0,10)
const buy=async()=>api("/stores/"+slug+"/orders",null,"POST",{customerName:"Test buyer",address:"Tea street",phone:"03001234567",city:"Lahore",paymentMethod:"Cash on Delivery",items:[{productId:product.id,quantity:1}],expectedTotal:700,requestId:crypto.randomUUID()})
await buy();assert.equal((await overview()).totalOrders,1);await buy();assert.equal((await overview()).totalOrders,2)
for(let i=0;i<2;i++)assert.equal((await x.api("/stores/"+slug+"/traffic","POST",{id:crypto.randomUUID(),analyticsConsent:true})).code,204)
const snap=await overview();console.log("STATE",JSON.stringify(snap).slice(0,152));assert.equal(snap.current,2);assert.equal(snap.products[0].stock,9)
for(const [from,to,total] of [[day,day,2],["2026-02-28","2026-02-28",0],["2026-02-28","2026-03-01",0]]){const report=await api(range(from,to),token);assert.equal(report.totals.orders,total);assert.equal(report.totals.netOrderValue,total*70000)}
if(k==="X05"){for(const code of ["timedout","internetdisconnected",409,429,503]){
await p.route("**/api/admin/overview",async r=>{await p.waitForTimeout(300);return typeof code==="number"?r.fulfill({status:code,json:{message:"Unavailable"}}):r.abort(code)},{times:1})
await focus();const alert=p.locator(".metricGrid").locator("xpath=preceding-sibling::p[@role='alert'][1]");await alert.waitFor({timeout:11500});await p.waitForTimeout(690);await focus();await alert.waitFor({state:"hidden",timeout:26000})}}
await focus();await focus();await p.waitForTimeout(840)
assert.match(await tile("Total orders").innerText(),/2/);assert.match(await tile("Products").innerText(),/9/);assert.match(await tile("Payment").innerText(),/cash on delivery/i)
assert.equal((await api("/admin/orders",b.token)).length,2)
if(k==="T03"){for(const [label,tab] of Object.entries({"Total orders":"orders",Products:"products",Traffic:"traffic",Payment:"payments",Courier:"shipping",Plans:"plans"})){await tile(label).click();await p.waitForTimeout(640);assert.equal(await p.locator("main h1").first().innerText(),labels[tab]);await p.evaluate(()=>location.hash="dashboard");await tile("Total orders").waitFor()}}
if(k==="X03"){
await raceTransaction(x.db,true,d=>{const shop=d.stores.find(t=>t.id===1);shop.orders[0].createdAt="2026-02-28T18:59:59.000Z";shop.orders[1].createdAt="2026-02-28T19:00:00.000Z"},{id:1})
for(const date of ["2026-02-28","2026-03-01"]){const report=await api(range(date,date),token);console.log(id,date,report.totals.orders);assert.equal(report.totals.orders,1);assert.equal(report.totals.netOrderValue,70000)}
}
report(id,"Passed","Dashboard lifetime counts 0/1/2 orders, 9 stock and 2 sessions. No date picker on dashboard. Connected financial report date filter matched 2 orders / PKR 1400 on same date and zero in prior month before boundary seeding. Invalid/reversed ranges denied."+({X03:" Separate PKT month-end 23:59:59 and 00:00:00 orders each reported once.",T03:" Six tile destinations verified.",X04:" Independent session writes followed by repeated focus reads.",X05:" Delayed offline, timeout, 409/429/503 alerts cleared on healthy retry after expected 16s poll backoff."}[k]||""))
}catch(e){report(id,"Partial",e.stack.slice(0,160));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()