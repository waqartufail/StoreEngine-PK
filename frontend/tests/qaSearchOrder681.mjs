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

for(const id of ["ADM-R010-T01","ADM-R010-T02","ADM-R010-X01","ADM-R010-X02","ADM-R010-X04","ADM-R010-X05","E2E-R021-C02","E2E-R021-C03","E2E-R021-T02","E2E-R021-X02","E2E-R021-X03","E2E-R021-X04","E2E-R021-X05"]){
let a,b
try{
const k=id.slice(-3),keyboard=id.startsWith("E2E")
a=await fixture(id.toLowerCase());const {x,token,p,slug}=a;p.setDefaultTimeout(5500);p.on("dialog",d=>d.accept())
const orders=()=>api("/admin/orders",token),rows=p.locator(".orderStatusRow"),first=p.getByLabel("Order No",{exact:true}),ctrl=n=>p.getByLabel("Status for order "+n,{exact:true})
const change=(n,status,t=token)=>x.api("/admin/orders/"+n+"/status","PATCH",{status},t)
if(["C03","X03"].includes(k)){await show(a,"orders");assert.equal(await rows.count(),0);await show(a,"dashboard")}
await api("/admin/products",token,"POST",{name:"Leaf tea",price:500,category:"Tea",stock:100,sku:"LEAF",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const make=async i=>{const r=await x.api("/stores/"+slug+"/orders","POST",{customerName:"Customer "+i,phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}]});assert.equal(r.code,200);return r.data.id}
const n=await make(1);assert.equal((await orders()).length,1);const m=await make(2)
if(k==="X03"){await raceTransaction(x.db,true,d=>{const store=d.stores.find(s=>s.id===1);store.orders=Array.from({length:51},(_,i)=>({...store.orders[0],id:n+i,customerName:"Customer "+i}))},{id:1})}
const len=k==="X03"?51:2
await show(a,"orders");await rows.first().waitFor();assert.equal(await rows.count(),len)
if(keyboard){for(const width of [360,768,1280,1920]){await p.setViewportSize({width,height:960});await first.focus();assert.ok(await first.evaluate(e=>document.activeElement===e));await p.keyboard.press("Tab");assert.ok(await p.getByLabel("Product",{exact:true}).first().evaluate(e=>e===document.activeElement));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"viewport "+width);const btn=p.getByRole("button",{name:"Clear filters"});await btn.focus();assert.ok(await btn.evaluate(e=>e===document.activeElement&&e.clientWidth>=e.scrollWidth-2));await p.keyboard.press("Enter")}}
if(k==="C02"){const t=(await x.login("b")).data.token;for(const u of [t,undefined]){const r=await x.api("/admin/orders/"+n,"GET",undefined,u);assert.ok([401,403,404].includes(r.code));assert.ok([401,403,404,409].includes((await x.api("/admin/orders/"+n+"/status","PATCH",{status:"Confirmed"},u)).code))}assert.equal((await x.api("/admin/orders","GET",undefined,t)).data.length,0)}
if(k==="X02"||k==="X03"){for(const [key,value] of [[n,"Bad"],[n,null],[999999,"Confirmed"],["bad","Confirmed"]])assert.ok([400,404,409,422].includes((await change(key,value)).code));assert.ok((await orders()).every(r=>r.status==="Pending"))}
if(k==="X03"){for(const count of [49,50,51]){const list=Array.from({length:count},(_,i)=>n+i);await p.locator('.orderBulkActions input').check();assert.equal(await p.locator('.orderStatusRow input:checked').count(),50);await p.getByRole("button",{name:"Clear filters"}).click();const r=await x.api("/admin/orders/bulk","POST",{ids:list,status:count===50?"Processing":"Confirmed"},token);console.log(id,count,r.code);assert.ok(count===51?r.code===400:r.code<300)}}
if(k==="X04"){b=await loginAgain(a);await show(b,"orders");assert.ok((await change(n,"Confirmed",b.token)).code<300);for(let i=0;i<2;i++){await first.fill("#"+n);await p.getByRole("button",{name:"Clear filters"}).click()}await show(a,"dashboard");await show(a,"orders");assert.equal((await orders()).find(r=>r.id===n).status,"Confirmed");await b.p.close();b=null}
if(["X05","C03"].includes(k)){for(const code of k==="C03"?[503]:["timedout","internetdisconnected",409,429,503]){const url="**/api/admin/orders/"+n+"/status";let hit=0;await p.route(url,async r=>{hit++;await p.waitForTimeout(225);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary QA failure"}}):r.abort(code)},{times:1});await ctrl(n).selectOption("Confirmed");await p.waitForTimeout(530);assert.equal(hit,1);assert.ok((await orders()).every(r=>r.status==="Pending"))}}
if(["X02","T02","X05","C03"].includes(k)){await ctrl(n).selectOption("Confirmed");await p.waitForTimeout(580);assert.equal((await orders()).find(r=>r.id===n).status,"Confirmed");if(k==="T02"){await p.getByLabel("Select order "+m,{exact:true}).check();await p.getByRole("button",{name:"Update selected (1)"}).click();await p.waitForTimeout(580);assert.ok((await orders()).every(r=>r.status==="Confirmed"))}}
await first.fill("#999999");assert.equal(await rows.count(),0);await first.fill("#"+n);await p.getByLabel("Product",{exact:true}).first().fill("leaf");assert.equal(await rows.count(),1)
await p.locator("a.orderLink").first().click();await p.getByRole("button",{name:/Download invoice PDF/}).waitFor();assert.match(await p.locator("main").first().innerText(),/Leaf tea/i);await p.goBack();b=await loginAgain(a);await show(b,"orders");assert.equal((await api("/admin/orders",b.token)).length,len)
report(id,"Passed","Independent orders, absent and matching number plus product filter, detail and fresh session checked. "+(keyboard?"Keyboard focus, labels and unclipped action at 360,768,1280,1920. ":"")+({X02:"Invalid IDs and states denied, valid retry.",X03:"Empty/one/many, bulk 49/50/51.",X04:"Stale filter repeated, second session change persisted.",X05:"Offline, timeout, 409,429,503 retained state then retry.",T02:"Individual and bulk Confirmed persisted.",C02:"Anonymous and other tenant denied.",C03:"Empty to populated, 503 then retry."}[k]||""))
}catch(e){report(id,"Partial",e.stack.slice(0,208));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()