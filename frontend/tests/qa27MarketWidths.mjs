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
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);if(!tab.includes("-"))assert.equal(title,tab==="dashboard"?"Admin dashboard":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";

import {channelNames,paymentNames} from "../../checkout-service/packageNavigation.mjs"
for(const [prefix,tabs] of Object.entries({"E2E-R006":["plans","staffAccess"],"E2E-R007":["plans","dashboard"],"E2E-R011":["orders","manualOrders"],"E2E-R012":["promotions","campaigns","growthRewards"],"E2E-R008":["orders","payments"],"E2E-R009":["orders","returningCustomers"],"E2E-R013":["markets","shipping","orders"],"E2E-R015":["domainConfig"],"E2E-R018":["products","details"],"ADM-R109":["payment-custom"],"ADM-R110":["payment-new"],"ADM-R088":["channel-google"],"ADM-R089":["channel-meta"],"ADM-R090":["channel-amazon"],"ADM-R091":["channel-tiktok"],"ADM-R092":["channel-ebay"],"ADM-R093":["channel-daraz"]})){
if(!/^ADM-R(109|110|09[0-3])$/.test(prefix))continue;const id=prefix+"-C01";let a;try{
a=await fixture(id.toLowerCase());const {p,token,slug,x}=a
const errors=[];p.on("pageerror",e=>errors.push(e.message.slice(0,80)))
const prod=await api("/admin/products",token,"POST",{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
if(tabs.includes("orders"))assert.equal((await x.api("/stores/"+slug+"/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:prod.id,quantity:1}]})).code,200)
for(const tab of tabs){
await p.setViewportSize({width:1280,height:920});if(tab.includes("-")){const [g,key]=tab.split("-"),label=(g==="channel"?channelNames:paymentNames)[key];await show(a,g==="channel"?"commerceChannels":"payments");console.log("NAV",tab,(await p.locator("main").first().innerText()).slice(0,440));if(g==="payment"){await p.evaluate(t=>location.hash="payments:"+t,key)}else{const el=p.getByText(label,{exact:true}).filter({visible:true}).first();await el.click({timeout:2500})}await p.waitForTimeout(580);console.log("LOC",tab,new URL(p.url()).hash)}else await show(a,tab)
const m=p.locator("main").first(),title=await m.locator("h1").first().innerText()
if(tab.includes("-")){const [group,key]=tab.split("-"),label=(group==="channel"?channelNames:paymentNames)[key];assert.ok((await m.innerText()).includes(label),title+" lacks "+label)}
console.log("CONTROLS",tab,JSON.stringify((await m.locator("button:visible").allInnerTexts()).slice(0,8)))
for(const width of [360,768,1280,1920]){
await p.setViewportSize({width,height:920});await p.waitForTimeout(130)
const themes=m.locator("button:visible").first()
const target=(await themes.innerText()).includes("Ocean Blue")?"Royal Gold":"Ocean Blue";await themes.click();await m.getByText(target,{exact:true}).first().click({timeout:2100});await p.waitForTimeout(170);assert.ok((await themes.innerText()).includes(target))
const control=m.locator("input:visible:enabled,button:visible:enabled,select:visible:enabled").last()
await control.focus();await p.keyboard.press("Shift+Tab")
const result=await m.evaluate(el=>{const all=Array.from(el.querySelectorAll("input,select,button,textarea")).filter(x=>x.offsetWidth>0&&x.offsetHeight>0)
const bad=all.filter(x=>x.checkVisibility()&&!(x.innerText||x.textContent||"").trim()&&!x.ariaLabel&&!x.title&&!x.labels?.length&&!x.placeholder&&!x.getAttribute("aria-labelledby")&&!x.querySelector("img[alt],svg")&&!["hidden","submit","color"].includes(x.type))
const bounds=all.filter(x=>{if(!x.checkVisibility())return false;let r=x.getBoundingClientRect();return r.width>innerWidth+2&&!x.closest("table")})
return {delta:document.documentElement.scrollWidth-innerWidth,focus:document.activeElement!==document.body,unlabelled:bad.map(x=>x.outerHTML.slice(0,62)).slice(0,2),wide:bounds.length}})
console.log("LAYOUT",tab,width,JSON.stringify(result));assert.ok(result.delta<=2&&result.focus&&result.wide===0&&result.unlabelled.length===0,JSON.stringify(result))}
}
assert.deepEqual(errors,[]);report(id,"Passed",tabs.join(", ")+" verified at 360/768/1280/1920, switched Royal Gold and Ocean Blue, checked focus, labels and page widths.")
}catch(e){report(id,"Partial",e.message.slice(0,145));process.exitCode=1}finally{await a?.p.close()}}
await browser.close()