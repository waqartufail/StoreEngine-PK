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

for(const suffix of ["C02","C03","T01","T02","X01","X02","X03","X04","X05"]){
const id="E2E-R005-"+suffix;let a,b;try{
a=await fixture(id.toLowerCase());const {p,x,token}=a
const yes=async res=>{const r=await res;assert.ok([200,204].includes(r.code),"unexpected "+r.code+" "+r.data?.message);return r.data}
const beta=(await yes(x.login("b"))).token,other=(path,m="GET",d)=>x.api("/admin/"+path,m,d,beta)
const deny=async r=>{const z=await r;assert.ok([400,401,403,404,409,422].includes(z.code),"wrong response "+z.code);assert.doesNotMatch(JSON.stringify(z.data),/TenantBee|BlueBerry|BlueGate/)}
const read=async t=>Promise.all(["orders","products","payment-providers","media"].map(key=>yes(x.api("/admin/"+key,"GET",undefined,t))))
const empty=await read(token);assert.equal(empty[0].length,0);await show(a,"orders")
const input={name:"BlueBerry",price:500,category:"Tea",stock:100,sku:"BEE",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"}
const prod=await yes(other("products","POST",input))
const place=()=>x.api("/stores/qa02-beta/orders","POST",{customerName:"TenantBee",address:"Tea street",phone:"03001234567",city:"Lahore",paymentMethod:"Cash on Delivery",items:[{productId:prod.id,quantity:1}],expectedTotal:700,requestId:crypto.randomUUID()})
const order=await yes(place())
const provider=(await yes(other("payment-providers","PUT",{name:"BlueGate",action:"save",adapterId:"custom",environment:"sandbox",checkoutMode:"hosted",auth:"Bearer Token",requestedEnabled:false,mapping:{}})))[0]
const media=await yes(other("media","POST",{name:"TenantBee",image:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="}))
const before=await read(beta);assert.ok(before[3].items.some(v=>v.id===media.id));assert.deepEqual(await read(token),empty)
const foreign=(path,m,d)=>x.api("/admin/"+path,m,d,token)
const check=async()=>{
await deny(foreign("products/"+prod.id,"PUT",{...before[1][0],name:"Denied"}))
await deny(foreign("orders/bulk","POST",{ids:[order.id],status:"Confirmed"}))
await deny(foreign("payment-providers","PUT",{...provider,action:"save",name:"Denied"}));assert.deepEqual(await yes(foreign("payment-providers","PUT",{action:"remove",id:provider.id,updatedAt:provider.updatedAt})),[])
await yes(foreign("media?id="+media.id,"DELETE"));await deny(x.api("/owner/backups","GET",undefined,token));await deny(x.api("/owner/backups","POST",{storeId:2,action:"Preview"},token))}
await check();assert.deepEqual(await read(beta),before)
if(suffix==="X03"){await yes(place());for(const size of [0,1,49,50,51]){const r=await foreign("orders/bulk","POST",{ids:Array.from({length:size},(_,j)=>order.id+j),status:"Confirmed"});assert.equal(r.code,size===0||size===51?400:409);console.log(id,size,r.code)}
await deny(foreign("orders/bulk","POST",{ids:[order.id],status:"invalid"}));assert.equal((await yes(other("orders"))).length,2)}
if(suffix==="X04"){await yes(other("products/"+prod.id,"PUT",{...before[1][0],name:"BlueBerry latest"}));const updated=await read(beta);await Promise.all([check(),check()]);assert.deepEqual(await read(beta),updated)}
if(["C03","X05"].includes(suffix)){for(const status of ["internetdisconnected","timedout",409,429,503]){
await p.route("**/api/admin/products/"+prod.id,async r=>{await p.waitForTimeout(290);return typeof status==="number"?r.fulfill({status,json:{message:"Rejected"}}):r.abort(status)},{times:1})
const code=await p.evaluate(async row=>{try{return (await fetch("/api/admin/products/"+row.id,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(row)})).status}catch{return 0}},before[1][0]);assert.equal(code,typeof status==="number"?status:0);await check();assert.deepEqual(await read(beta),before)}
await p.reload();await p.waitForTimeout(880);assert.doesNotMatch(await p.locator("body").innerText(),/BlueBerry|TenantBee/)}
if(suffix==="X02"){for(const invalid of [null,"bad",999999])await deny(foreign("orders/bulk","POST",{ids:[invalid],status:"Confirmed"}));await yes(foreign("products","POST",{...input,name:"Alpha",sku:"ALPHA"}));assert.deepEqual(await read(beta),before)}
b=await loginAgain(a);await show(b,"orders");const result=await read(b.token);assert.doesNotMatch(JSON.stringify(result),/TenantBee|BlueBerry|BlueGate/);assert.ok(!result[3].items.some(r=>r.id===media.id))
report(id,"Passed","Tenant A scoped lists excluded B. Foreign order, product, provider and backup operations denied. Provider and media deletions are scoped no-ops, B library retained file. Independent login verified isolation."+({X04:" Two stale repeats preserved B edit.",X05:" Offline/timeout/409/429/503 followed by denied retries.",X03:" 0/1/49/50/51 bulk and invalid status."}[suffix]||""))
}catch(e){report(id,"Partial",e.stack.slice(0,180));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()