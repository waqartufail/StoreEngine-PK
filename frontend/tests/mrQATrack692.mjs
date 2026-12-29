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
for(const k of ["T09","C02","T01","T02","T03","X01","X02","X03","X04"]){let a,b,c;const id=k==='T09'?'LIVE-R039-T03':'WEB-R014-'+k;try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"orders");
const shop="/stores/"+slug,orders=()=>api("/admin/orders",token);await ok(x.buyer(shop+"/customer/account",{}))
if(k==="C03"){await show(a,"orders");assert.deepEqual(await orders(),[]);await p.goto(base+"/admin#dashboard");await p.reload();await p.waitForTimeout(1250);await faults(shop+"/orders","POST",data)}
const order=await ok(x.buyer(shop+"/orders",data)),n=order.id,path="/admin/orders/"+n,change=(act,body,method="POST",t=token)=>x.api(path+"/"+act,method,body,t),status=status=>change("status",{status},"PATCH"),track=code=>x.api(shop+"/tracking","POST",{orderId:n,code})
const freshUI=await loginAgain(a);await show(freshUI,"orders");await freshUI.p.close();assert.equal(await stock(),19);assert.equal((await ok(x.buyer(shop+"/orders",data))).id,n)
if(k==="C02"){for(const t of [undefined,(await x.login("b")).data.token])assert.ok([401,403,404].includes((await x.api(path,"GET",undefined,t)).code));assert.equal((await track("not-a-code")).code,404)}
if(k==="X02"){assert.ok((await status("Invalid")).code>=400);assert.ok((await change("returns",{line:0,quantity:1,reason:"Test",requestId:crypto.randomUUID()})).code>=400)}
if(k==="X05")await faults(path+"/status","PATCH",{status:"Confirmed"})
await ok(status("Confirmed"));await ok(status("Processing"));await ok(change("tracking",{tracking:"TEST-100",confirmUnbooked:false}));await ok(status("Shipped"))
const history=()=>ok(x.buyer(shop+"/customer/history",{})),shipped=(await history())[0];assert.equal(shipped.status,"Shipped");const pub=await ok(track(shipped.trackingCode));assert.equal(pub.tracking,"TEST-100");assert.ok(!pub.address&&!pub.phone)

const q=await settings(a);await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...q.brand.homepage,advancedStore:{footer:{enabled:true,track:true}}}})
const ui=async()=>{const page=await browser.newPage();await wire(page,x,null);await page.goto(base+"/store/"+slug);await page.waitForTimeout(680);console.log("STORE",(await page.locator("body").innerText()).slice(-220));await page.getByText(/track (an |your |my )?order/i).first().click({timeout:3000});await page.getByLabel("Order number").fill(String(n));await page.getByLabel("Private tracking code").fill(shipped.trackingCode);return {p:page}}
const submit=async(f,expected)=>{await f.p.locator("dialog").getByRole("button",{name:"Track order"}).click();await f.p.locator("dialog").getByText(new RegExp(expected,"i")).first().waitFor({timeout:3000})}
b=await ui();await submit(b,"Shipped");assert.ok((await b.p.locator("dialog").innerText()).includes("TEST-100"))
for(const bad of [{code:"invalid",orderId:n},{code:shipped.trackingCode,orderId:n+1},{orderId:n}])assert.ok([400,404].includes((await x.api(shop+"/tracking","POST",bad)).code))
assert.equal((await x.buyer(shop+"/customer/history",{},"other")).code,401);await ok(x.buyer(shop+"/customer/account",{},"other"));assert.deepEqual(await ok(x.buyer(shop+"/customer/history",{},"other")),[])
assert.ok((await status("Invalid")).code>=400);await ok(status("Delivered"))
for(let i=0;i<2;i++)await submit(b,"Delivered")
c=await ui();await submit(c,"Delivered")
if(k==="X03"){const pay=(amount,requestId=crypto.randomUUID())=>change("refunds",{requestId,amount,confirmed:true,reason:"QA received",reference:"QA-"+requestId});for(const val of [0,700.01])assert.equal((await pay(val)).code,409);await ok(pay(.01));await ok(pay(699.99));assert.equal((await pay(.01)).code,409);assert.equal((await history()).length,1);const extra=await ok(x.buyer(shop+"/orders",{...data,requestId:crypto.randomUUID()}));const ch=status=>x.api("/admin/orders/"+extra.id+"/status","PATCH",{status},token);await ok(ch("Cancelled"));assert.equal((await ch("Processing")).code,409);assert.equal((await history()).length,2)}
report(id,"Passed","Storefront tracking using private code, TEST-100 synthetic courier. Wrong ID and missing or wrong code denied, second customer history empty. Shipped → Delivered on retry and fresh guest. "+(k==="X03"?"First and last, cancelled reopening 409, refund 0 and 700.01 rejected, 0.01 + balance reached 700.":""))
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()