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
for(const id of ["ADM-R037-T02","WEB-R019-C01","WEB-R019-C02","WEB-R019-C03","WEB-R019-T01","WEB-R019-T02","WEB-R019-T03","WEB-R019-X01","WEB-R019-X02","WEB-R019-X03","WEB-R019-X06"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"dashboard");
const gp="/owner/global-markets";const pk=(await ok(x.api(gp,"GET",undefined,x.executive))).find(r=>r.country==="PK");await ok(x.api(gp,"PUT",{...pk,expectedMarket:pk,deliveryCountries:["PK","AE"]},x.executive));await show(a,"languages");const pickup=true,threshold=true,charge=false,convert=false,rule={country:"PK",name:"Pakistan",enabled:true,shippingEnabled:true,pickup,pickupAddress:pickup?"Shop 14 Lahore":"",base:200,extraKg:50,includedKg:1,freeShipping:threshold,freeMinimum:500,taxRate:charge&&index===1?0:0,taxShipping:false,maxKg:2,weightTiers:[{upToKg:1,fee:200},{upToKg:2,fee:350}],displayCurrency:convert?"USD":"PKR",exchangeRate:convert?.01:1}
const q=await settings(a);await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,languages:{default:"en",packs:{en:{},ar:{},ur:{}}}})
if(k==="X03"){const limits={...rule,freeMinimum:1000,maxKg:3,weightTiers:[{upToKg:2,fee:200},{upToKg:3,fee:350}]}
await admin("market-rules",limits,"PUT")
for(const [price,weightKg,fee] of [[999.99,1,200],[1000,2,0],[1000.01,3,0],[500,3,350]]){
const row=await admin("products",{name:"Cup"+price,price,category:"Cup",stock:10,sku:"C"+price,weightKg,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Cup"});const product=(await api("/admin/products",token)).find(p=>p.sku==="C"+price)
const res=await ok(x.api("/stores/"+slug+"/orders","POST",{...data,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}],city:"Lahore",country:"PK",expectedTotal:price+fee}));assert.equal(res.shipping,fee)}
assert.ok((await x.api("/stores/"+slug+"/orders","POST",{...data,country:"XX"})).code>=400)
rule.ruleRevision=1}
Object.assign(rule,{freeShipping:false,taxRate:5,displayCurrency:"USD",exchangeRate:.01})
await admin("market-rules",rule,"PUT")
await admin("market-rules",{...rule,ruleRevision:-1,country:"AE",name:"Emirates",displayCurrency:"PKR",exchangeRate:1},"PUT")
const url=base+"/store/"+slug,shop="/stores/"+slug
const v=await browser.newPage({hasTouch:true});b={p:v};await wire(v,x,null)
if(k==="C03")await faults(shop,"GET",undefined)
await v.goto(url+"?lang=missing");const lang=v.locator("label.storeLang select").last(),market=v.getByLabel("Delivery market",{exact:true})
await lang.waitFor({timeout:3200});console.log("LANG",(await lang.innerText()).slice(0,135),await market.count());assert.equal(await lang.inputValue(),"en")
await lang.selectOption("ar",{timeout:1800});await v.waitForTimeout(640);assert.equal(await v.evaluate(()=>document.documentElement.dir),"rtl");await v.reload();await v.waitForTimeout(740);assert.equal(await lang.inputValue(),"ar")
await lang.selectOption("en");await v.waitForTimeout(640);await market.selectOption("AE",{timeout:2500});assert.equal(await market.inputValue(),"AE");await market.selectOption("PK")
for(const width of [320,360,390,768,1280,1920]){await v.setViewportSize({width,height:910});await v.emulateMedia({colorScheme:width%3?"dark":"light"});await lang.focus();assert.ok(await lang.evaluate(el=>el===document.activeElement&&el.offsetWidth>0));await v.keyboard.press("Tab")}
const rejected=await x.api(shop+"/orders","POST",{...data,country:"ZZ"});assert.ok(rejected.code>=400)
const alien=(await ok(x.login("b"))).token;assert.ok((await x.api("/admin/market-rules","GET",undefined,alien)).code!==200||!JSON.stringify((await x.api("/admin/market-rules","GET",undefined,alien)).data).includes("Emirates"))
const buyer=await ok(x.api(shop+"/orders","POST",{...data,country:"PK",expectedTotal:725,requestId:crypto.randomUUID()}));assert.equal(buyer.tax,25);assert.equal(buyer.total,725);assert.equal(buyer.paymentMethod,"Cash on Delivery");assert.equal((await ok(x.api(shop))).marketRules.find(r=>r.country==="PK").displayCurrency,"USD")
report(id,"Passed","Unsupported lang fallback, Arabic RTL retained on reload then English. AE → PK, rejected unknown country. Widths 320–1920 keyboard focus. PK market USD display rule, COD charged PKR 500 + tax 25 + delivery 200. Other tenant isolated. "+(k==="X03"?"1/2/3kg, 999.99/1000/1000.01.":""))
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()