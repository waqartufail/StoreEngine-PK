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
async function fixture(letter){
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan:"Apex",slug});bySlug.set(slug,x);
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
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,labels[tab]);return p}

import {marketTotals} from "../../checkout-service/marketRules.mjs";
import {runWebhookDeliveries} from "../../cloudflare/webhookManagement.mjs";
import {createHmac} from "node:crypto";
for(const [num,tab] of [[61,"shipping"],[62,"markets"],[81,"webhooks"]]){
const id="ADM-R0"+num+(num===81?"-X05":"-X03");try{
const a=await fixture("rates"+num),{token,p,x}=a;await show(a,tab);let detail;
if(num===81){const host="https://listener.example.org",path="/admin/webhooks";Object.assign(x.env,{WEBHOOK_SIGNING_SECRET:crypto.randomUUID(),WEBHOOK_ALLOWED_ORIGINS:host});
const read=()=>api(path,token);for(const fault of ["internetdisconnected","timedout",409,429,503]){
const post=data=>p.evaluate(async data=>{try{const r=await fetch("/api/admin/webhooks",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});return {status:r.status,data:await r.json()}}catch{return {status:0}}},data);
const data={operation:"create",confirm:true,url:host+"/events",name:"Listener "+fault,topics:["product.created"],enabled:true};const total=(await read()).subscriptions.length;await p.route("**/api/admin/webhooks",async route=>{await new Promise(r=>setTimeout(r,360));return typeof fault==="string"?route.abort(fault):route.fulfill({status:fault,json:{message:"offline"}})},{times:1});assert.equal((await post(data)).status,typeof fault==="number"?fault:0);assert.equal((await read()).subscriptions.length,total);const z=await post(data);assert.equal(z.status,200,z.data?.message);const {subscription,secret}=z.data;
const q=await post({operation:"test",confirm:true,id:subscription.id,revision:subscription.revision});assert.equal(q.status,200,q.data?.message);let matches=0;await runWebhookDeliveries(x.env,{load:async()=>true,guard:async(i,fn)=>fn(),fetcher:async(url,opts)=>{const h=new Headers(opts.headers),stamp=h.get("X-Buildzy-Timestamp");if(h.get("X-Buildzy-Signature")==="v1="+createHmac("sha256",secret).update(stamp+"."+opts.body).digest("hex"))matches++;return new Response(null,{status:204})}});assert.equal(matches,1,"signed delivery count");assert.equal((await read()).deliveries.find(d=>d.id===q.data.id).status,"Delivered")}
detail="Browser transport offline, timeout, 409/429/503 after delay, no endpoint left, explicit retry, independently verified signature at isolated receiver and Delivered status for all five."}
else{
if(num===61){const z=await settings(a);z.config.shipping={...z.config.shipping,homeCity:"Lahore",homeCityCharge:100,outCityCharge:200,extraPerKg:50,includedWeight:1};await api('/admin/settings',token,"PUT",{config:z.config,version:z.version});assert.equal((await settings(a)).config.shipping.homeCity,"Lahore");const pr=await api('/admin/products',token,"POST",{name:"Tea",price:500,category:"Tea",stock:8,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"});for(const city of ["Lahore","Karachi"])await api("/stores/"+a.slug+"/orders",null,"POST",{customerName:"Buyer",phone:"03001234567",city,address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:city==="Lahore"?600:700,requestId:crypto.randomUUID(),items:[{productId:pr.id,quantity:1}]})}
const path="/admin/market-rules",data={country:"PK",name:"Pakistan",enabled:true,pickup:false,pickupAddress:"",shippingEnabled:true,base:100,extraKg:50,includedKg:1,freeShipping:true,freeMinimum:1000,taxRate:10,taxShipping:true,weightTiers:[{upToKg:1,fee:100},{upToKg:2,fee:150}]};await api(path,token,"PUT",data);const rules=await api(path,token);
for(const net of [99999,100000,100001])for(const grams of [999,1000,1001]){const v=marketTotals(rules,"PK","delivery",true,grams,net,0);assert.equal(v.shipping,net>=100000?0:grams<=1000?10000:15000);assert.equal(v.tax,Math.round((net+v.shipping)*.1));console.log("RATE",num,grams,net,v.shipping,v.tax)}
assert.throws(()=>marketTotals(rules,"AE","delivery",true,1000,100000,0));detail=(num===61?"Home and away courier orders PKR 600 and 700. ":"")+"Persisted delivery rule PKR 999.99/1000/1000.01 by 999/1000/1001g, shipping and tax, disabled destination rejected."}
report(id,"Passed",detail)
}catch(e){report(id,"Partial",e.message.slice(0,145));process.exitCode=1}}
await browser.close()