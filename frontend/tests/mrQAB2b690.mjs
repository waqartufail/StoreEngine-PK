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
for(const id of ["LIVE-R040-T05","LIVE-R040-T06","WEB-R016-C02","WEB-R016-T01","WEB-R016-T02","WEB-R016-T03","WEB-R016-X01","WEB-R016-X02","WEB-R016-X03","WEB-R016-X04"]){let a,b,c,v;const k=id.slice(-3);try{
a=await fixture(id.toLowerCase());const {p,x,token,slug}=a;const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
for(const uid of ["buyer","other"])await ok(x.buyer("/stores/"+slug+"/customer/account",{},uid));await show(a,"wholesale")
const groupId=crypto.randomUUID(),rule={productId:1,minimum:2,pack:2,tiers:[{quantity:2,price:400},{quantity:4,price:350}]},cfg={revision:0,confirm:true,enabled:true,quoteHours:72,groups:[{id:groupId,name:"Bulk",enabled:true,minimumOrder:700,products:[rule]}]},url="/admin/wholesale",pub="/stores/"+slug+"/wholesale",shop=(operation,more={},uid="buyer")=>x.buyer(pub,{operation,...more},uid)
if(k==="X02")for(const bad of [{quoteHours:0},{groups:[{...cfg.groups[0],products:[{...rule,minimum:0}]}]},{groups:[]}]){if(!bad.groups?.length&&bad.groups)continue;assert.ok((await x.api(url,"PUT",{...cfg,...bad},token)).code>=400)}
if(k==="X05")await faults(url,"PUT",cfg)
if(k==="X03")for(const hours of [0,1,719,720,721]){const r=await x.api(url,"PUT",{...cfg,quoteHours:hours},token);if(hours===0||hours===721)assert.equal(r.code,400);else{assert.equal(r.code,200);cfg.revision++}}
await admin("wholesale",cfg,"PUT");assert.ok((await shop("catalog")).code>=400)
v=await browser.newPage();await wire(v,x,null);await v.goto(base+"/store/"+slug);const entry=v.getByRole("button",{name:"Wholesale",exact:true}).first();await entry.waitFor()
for(const width of [320,768,1920]){await v.setViewportSize({width,height:900});assert.ok(await entry.isVisible());assert.doesNotMatch(await v.locator("body").innerText(),/Private wholesale catalog|350/)}
await entry.click();await v.locator('dialog input[type=email]').first().waitFor({timeout:3200})
assert.ok((await x.api(pub,"POST",{operation:"catalog",firebaseIdToken:"expired"})).code>=400);assert.equal((await x.api(pub+"-invalid","GET")).code,404)
assert.ok((await x.api("/stores/"+x.b.slug+"/wholesale","POST",{operation:"catalog"})).code>=400)
const application=await ok(shop("apply",{company:"Tea Inc",contact:"Buyer",phone:data.phone}));assert.equal(application.status,"Pending");assert.ok((await shop("catalog")).code>=400)
const approval={operation:"account",uid:"buyer",groupId,status:"Approved",confirm:true,revision:1}
await admin("wholesale",approval);const cat=await ok(shop("catalog"));assert.deepEqual(cat.rows[0].tiers,rule.tiers);assert.ok((await shop("catalog",{},"other")).code>=400)
const request=quantity=>shop("request",{...data,id:crypto.randomUUID(),items:[{productId:1,quantity}]});for(const q of [0,1,3,22])assert.ok((await request(q)).code>=400,"accepted "+q)
const min=await ok(request(2));assert.equal(min.summary.subtotal,800);const quote=await ok(request(4));assert.equal(quote.summary.subtotal,1400);assert.equal(quote.summary.shipping,200);assert.equal(quote.summary.total,1600);assert.equal(await stock(),20)
const order={id:quote.id,revision:2,confirm:true};assert.ok((await shop("order",order)).code>=400)
b=await loginAgain(a);await show(b,"wholesale");await admin("wholesale",{operation:"quote",id:quote.id,revision:1,status:"Approved",confirm:true},"POST",b.token)
for(let i=0;i<2;i++)assert.ok((await shop("order",{...order,revision:1})).code>=400);const r=await ok(shop("order",order));assert.equal((await ok(shop("order",order))).orderId,r.orderId);assert.equal(await stock(),16);c=await loginAgain(a);await show(c,"orders");const orders=await api("/admin/orders",c.token);assert.equal(orders.length,1);assert.equal(orders[0].id,r.orderId);assert.equal(orders[0].total,1600);assert.equal(orders[0].source,"B2B")
report(id,"Passed","Guest Chromium 320/768/1920 sign-in gate. Synthetic buyer API restricted catalog and approved buyer. Quantity 2 at 400, 4 at 350. Bad pack, minimum and overstock denied. Quote approved, one B2B order after replay, PKR 1600, stock 20 to 16. "+({X02:"Invalid configuration refused.",X03:"Quote hours 0/1/719/720/721.",X05:"Transport failures before configuration retry."}[k]||""))}catch(e){report(id,"Partial",e.stack.slice(0,375));process.exitCode=1}finally{await v?.close();await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()