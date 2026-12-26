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

for(const id of ["ADM-R045-T02","ADM-R045-T03","ADM-R046-T02"]){
let a,b,v;try{
a=await fixture(id.toLowerCase());const {p,x,token,slug}=a,gtm=id.includes("046"),tab=gtm?"tagManager":"analyticsSeo",value=gtm?"GTM-TEST27":"G-TEST27"
await api("/admin/products",token,"POST",{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const q=await settings(a),h=q.brand.homepage||{},layout=JSON.parse(h.layout||"{}");layout.journey={guest:{entry:"drawer",mode:"one",thumbnail:"small"}}
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...h,layout:JSON.stringify(layout),advancedStore:{consent:{enabled:true,title:"QA Preferences"}}}})
b=await loginAgain(a);await show(b,tab);const m=b.p.locator("main").first()
if(gtm)await m.getByLabel("Enable GTM-managed analytics").check()
const input=m.getByLabel(gtm?"Web container ID":"Measurement ID"),save=m.getByRole("button",{name:gtm?"Save Tag Manager":"Save GA4 measurement ID"})
const set=async val=>{await input.fill(val);const r=response(b.p,"/admin/seo/store","PUT");await save.click();assert.ok((await r).ok());await b.p.waitForTimeout(480);assert.equal((await settings(a)).brand.seo[gtm?"gtmId":"analyticsId"],val)}
await set(value)
let hits=[];v=await browser.newPage();await wire(v,x,null);await v.route("https://www.googletagmanager.com/**",r=>{hits.push(r.request().url());return r.fulfill({contentType:"text/javascript",body:""})})
await v.goto(base+"/store/"+slug);const banner=v.locator(".bzConsentBanner");await banner.waitFor();assert.equal(hits.length,0)
await banner.getByRole("button",{name:"Essential only"}).click();await v.reload();await v.getByRole('button',{name:"Cookie settings"}).first().click();assert.equal(hits.length,0)
await banner.getByRole("button",{name:"Allow analytics"}).click();await v.waitForTimeout(730);assert.equal(hits.length,1);assert.equal(new URL(hits[0]).searchParams.get("id"),value)
const events=()=>v.evaluate(()=>window.dataLayer.map(x=>x.event?{key:x.event,payload:x.ecommerce}:{key:x[1],payload:x[2]}))
if(id.endsWith("T03")){await set("");await v.reload();await v.waitForTimeout(1150);assert.equal(hits.length,1);assert.equal(await v.locator("script[data-buildzy-ga]").count(),0);assert.equal((await api("/stores/"+slug+"/seo",token)).brand.seo.analyticsId,"")}
else{
const button=re=>v.getByRole("button",{name:re}).first()
await button(/Add Tea/).click();await v.waitForTimeout(260);assert.equal((await events()).filter(e=>e.key==="add_to_cart").length,1)
if(gtm)assert.ok((await events()).some(e=>e.key==="buildzy_page_view"))
else{
if(!await v.locator('[name="customerName"]').isVisible()){if(!await v.getByRole("dialog").isVisible())await button(/Bag .1/i).click();await v.waitForTimeout(340);if(!await v.locator('[name="customerName"]').isVisible())await button(/Checkout|Continue to Shipping/i).click()}
for(const [name,val] of Object.entries({customerName:"Test buyer",address:"Tea street",phone:"03001234567",city:"Lahore"}))await v.locator('[name="'+name+'"]').first().fill(val)
const order=response(v,"/stores/"+slug+"/orders");await button(/^Place order$/i).click();assert.ok((await order).ok());await v.waitForTimeout(800)
const saved=await api("/admin/orders",token),purchase=(await events()).filter(e=>e.key==="purchase")
assert.equal(saved.length,1);assert.equal(purchase.length,1);assert.equal(purchase[0].payload.transaction_id,String(saved[0].id));assert.equal(purchase[0].payload.value,700);assert.equal(purchase[0].payload.send_to,value)
}}
report(id,"Passed","No tag before consent or after reject. Opt-in loaded one intercepted tag. "+(gtm?"GTM page and add-to-cart fired.":id.endsWith("T03")?"Removal persisted and reload sent no additional tag.":"GA4 target, purchase ID and PKR 700 matched one COD order."))
}catch(e){console.log("FORM",id,(await v?.locator("body").innerText())?.slice(-350));report(id,"Partial",e.stack.slice(0,185));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await v?.close()}}
await browser.close()