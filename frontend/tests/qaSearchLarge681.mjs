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

for(const id of ["LIVE-R047-T01","WEB-R003-T03","E2E-R022-T02","E2E-R022-X01","E2E-R022-X02","E2E-R022-X03","E2E-R022-C02","E2E-R022-C03","E2E-R022-X04","E2E-R022-X05"]){
let a,b,v
try{
const k=id.slice(-3),keyboard=id.startsWith("E2E")
a=await fixture(id.toLowerCase());const {x,token,p,slug}=a;p.setDefaultTimeout(5500);p.on("dialog",d=>d.accept())
const orders=()=>api("/admin/orders",token),rows=p.locator(".orderStatusRow"),first=p.getByLabel("Order No",{exact:true}),ctrl=n=>p.getByLabel("Status for order "+n,{exact:true})
const change=(n,status,t=token)=>x.api("/admin/orders/"+n+"/status","PATCH",{status},t)
if(["C03","X03"].includes(k)){await show(a,"orders");assert.equal(await rows.count(),0);await show(a,"dashboard")}
await api("/admin/products",token,"POST",{name:"Leaf tea",price:500,category:"Tea",stock:100,sku:"LEAF",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const make=async i=>{const r=await x.api("/stores/"+slug+"/orders","POST",{customerName:"Customer "+i,phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}]});assert.equal(r.code,200);return r.data.id}

const n=await make(1);const timings=[];for(const size of id==="LIVE-R047-T01"?[1,100,1000]:[1000]){
await raceTransaction(x.db,true,d=>{const s=d.stores.find(r=>r.id===1),seed=s.products[0],order=s.orders[0];s.products=Array.from({length:size},(_,i)=>({...seed,id:i+1,sku:"LEAF"+i,name:"Leaf "+String(i+1).padStart(4,"0")}));s.orders=Array.from({length:size},(_,i)=>({...order,id:i+1,customerName:"Customer "+(i+1),requestId:crypto.randomUUID(),items:[{...order.items[0],productId:i+1,productName:"Leaf "+String(i+1).padStart(4,"0")}]}));s.brand.homepage={...s.brand.homepage,layout:JSON.stringify({catalogLazyLoading:"on",catalogInitialCount:"n12"})}},{id:1})
const records=await orders();assert.equal(records.length,size);assert.equal(records.reduce((v,r)=>v+r.total,0),700*size);assert.equal((await api("/admin/products",token)).length,size)
v=await browser.newPage();await wire(v,x,null);v.setDefaultTimeout(15000)
const cdp=await v.context().newCDPSession(v);await cdp.send("Performance.enable")
const t0=performance.now();await v.goto(base+"/store/"+slug);const catalog=v.locator("#catalog");await catalog.getByText(/^Leaf \d{4}$/).first().waitFor()
const loadMs=Math.round(performance.now()-t0);const heap=(await cdp.send("Runtime.getHeapUsage")).usedSize/1048576
const cards=catalog.locator('a[href*="/products/"]'),ids=()=>cards.evaluateAll(es=>[...new Set(es.map(e=>e.href))])
const shown=(await ids()).length;assert.ok(shown>0);if(size===1000){assert.ok(shown<1000,"expected progressive loading");const more=v.getByRole("button",{name:/Load more products/i}).first()
if(await more.isVisible())await more.click();else await v.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await v.waitForTimeout(780);assert.ok((await ids()).length>shown,"no next batch")}
const find=v.getByRole("searchbox").first();const start=performance.now();await find.fill("Leaf "+String(size).padStart(4,"0"));await v.waitForFunction(num=>{const a=[...document.querySelectorAll('#catalog a[href*="/products/"]')];return new Set(a.map(el=>el.href)).size===1&&a[0].href.endsWith("/products/"+num)},size,{timeout:6500})
const filterMs=Math.round(performance.now()-start);timings.push(size+" products: "+loadMs+" ms to first tile, "+heap.toFixed(1)+" MiB JS heap, "+filterMs+" ms filter, "+shown+" initially.");console.log(id,timings.at(-1));await v.close()}
if(id.startsWith("E2E")){
p.setDefaultTimeout(13500);b=await loginAgain(a);await b.p.waitForTimeout(1150);await b.p.evaluate(()=>location.hash="orders");await b.p.locator(".orderStatusRow").first().waitFor({timeout:20000});assert.equal(await b.p.locator(".orderStatusRow").count(),1000)
await b.p.getByLabel("Order No",{exact:true}).fill("#1000");assert.equal(await b.p.locator(".orderStatusRow").count(),1)
if(k==="C02"){const t=(await x.login("b")).data.token;assert.equal((await x.api("/admin/orders","GET",undefined,t)).data.length,0);assert.ok([401,403,404,409].includes((await change(1000,"Confirmed",t)).code))}
if(k==="X03"){for(const count of [49,50,51]){const r=await x.api("/admin/orders/bulk","POST",{ids:Array.from({length:count},(_,i)=>1+i),status:"Confirmed"},token);assert.ok(count>50?r.code===400:r.code<300);console.log(id,count,r.code)}}
if(k==="X02"||k==="X03"){for(const [key,value] of [[1000,"Bad"],[1001,"Confirmed"]])assert.ok([400,404,409].includes((await change(key,value)).code));assert.ok((await change(1000,"Confirmed")).code<300)}
if(k==="X04"){assert.ok((await change(1000,"Confirmed",b.token)).code<300);for(const r of await Promise.all([orders(),orders()]))assert.equal(r.find(o=>o.id===1000).status,"Confirmed")}
if(k==="C03"||k==="X05"){for(const code of k==="C03"?[503]:["timedout","internetdisconnected",409,429,503]){const path="/api/admin/orders/1000/status";await b.p.route("**"+path,async r=>{await b.p.waitForTimeout(240);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});const status=await b.p.evaluate(async path=>{try{return (await fetch(path,{method:"PATCH",body:JSON.stringify({status:"Confirmed"})})).status}catch{return 0}},path);assert.equal(status,typeof code==="number"?code:0);assert.equal((await orders()).find(o=>o.id===1000).status,"Pending")}assert.ok((await change(1000,"Confirmed")).code<300);assert.equal((await orders()).find(o=>o.id===1000).status,"Confirmed")}
assert.equal((await orders()).length,1000)}
report(id,"Passed",timings.join(" ")+" Per-run Chromium observations, no threshold. "+(id.startsWith("E2E")?"1000 orders in fresh session, exact PKR 700000 source aggregate and last order filter.":""))}
catch(e){report(id,"Partial",e.stack.slice(0,194));process.exitCode=1}finally{await v?.close();await a?.p.close();await b?.p.close()}}
await browser.close()