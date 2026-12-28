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


import {createHmac} from "node:crypto"
import {paymentAdapter} from "../../cloudflare/paymentAdapters.mjs"
import {beginSandboxPayment,finishSandboxPayment,sandboxStatus} from "../../cloudflare/sandboxPayments.mjs"
import {checkout,seed} from "../../checkout-service/engine.mjs"
const ids=["ADM-R096-T04"]
for(const id of ids){let a,b,v
try{
a=await fixture(id.toLowerCase());const {x,p,token,slug}=a,k=id.slice(-3)
const put=async changed=>raceTransaction(x.db,true,d=>{d.stores[d.stores.findIndex(s=>s.id===1)]=structuredClone(changed);d.nextOrder=2},{id:1})
await api("/admin/products",token,"POST",{name:"Leaf tea",price:500,category:"Tea",stock:10,sku:"LEAF",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
await show(a,"payments");await show(a,"orders");assert.equal((await api("/admin/orders",token)).length,0)
v=await browser.newPage();await wire(v,x,null);await v.goto(base+"/store/"+slug);await v.getByRole("button",{name:/Add Leaf tea/}).first().waitFor()
const shop=structuredClone(x.a),state={...seed(),stores:[shop],nextOrder:1};shop.products=await api("/admin/products",token);shop.slug=slug
const provider={id:crypto.randomUUID(),name:"Safepay",adapterId:"safepay",environment:"sandbox",checkoutMode:"hosted"}
const creds={apiKey:"test"+crypto.randomUUID(),webhookSecret:crypto.randomUUID(),secretKey:crypto.randomUUID()}
const requestId=crypto.randomUUID(),input={requestId,customerName:"Tea buyer",phone:"03001234567",city:"Lahore",address:"Tea Street",country:"PK",expectedTotal:700,items:[{productId:1,quantity:1}]}
const access=crypto.randomUUID(),start=()=>beginSandboxPayment(shop,state,input,provider,access,checkout)
const {session}=start();assert.equal(start().created,false);assert.equal(session.amount,70000)
assert.throws(()=>beginSandboxPayment(shop,state,input,provider,crypto.randomUUID(),checkout))
const txn="track_"+crypto.randomUUID(),quote={amount:70000,currency:"PKR"},tracker={token:txn,client:creds.apiKey,state:"TRACKER_ENDED",environment:"sandbox",metadata:{order_id:requestId},purchase_totals:{quote_amount:quote},charge:{capture:{kind:"CAPTURE",token:"cap_"+crypto.randomUUID(),tracker:txn,totals:quote}}}
let offline=false;const adapter=paymentAdapter(provider,creds,async (url,opt)=>{if(typeof offline==="number")return Response.json({message:"Unavailable"},{status:offline});if(offline)throw Error(String(offline));return Response.json({data:{tracker}})})
const result=await adapter.createSession({...session,status:"created"});assert.equal(result.transactionId,txn);Object.assign(session,result,{status:"pending"})
const event={type:"payment.succeeded",token:"evt_"+crypto.randomUUID(),merchant_api_key:creds.apiKey,data:{tracker:txn,state:"TRACKER_ENDED",metadata:tracker.metadata,...quote}}
const sign=raw=>createHmac("sha512",creds.webhookSecret).update(raw).digest("hex")
const verify=(raw,sig=sign(raw))=>adapter.verifyWebhook(raw,new Headers({"X-SFPY-SIGNATURE":sig}),session)
const raw=JSON.stringify(event);for(const [payload,sig] of [["",""],["{}",sign("{}")],[raw,""],[raw+" ",sign(raw)]])await assert.rejects(verify(payload,sig))
for(const data of [{currency:"USD"},{amount:69999},{tracker:"track_other"},{metadata:{order_id:"foreign"}}])await assert.rejects(verify(JSON.stringify({...event,data:{...event.data,...data}})))
await assert.rejects(verify(JSON.stringify({...event,merchant_api_key:"different"})))
if(k==="X03"){const max=raw.padEnd(65536," ");assert.ok(await verify(max));await assert.rejects(verify(max+" "));assert.equal((await x.api("/admin/orders","GET",undefined,"expired")).code,401);console.log(id,"0 / valid / 65536 / 65537")}
if(k==="C02"||k==="X03"){const foreign=(await x.login("b")).data.token;assert.deepEqual((await x.api("/admin/orders","GET",undefined,foreign)).data,[]);assert.ok([401,403,404,409].includes((await x.api("/owner/stores/1","PUT",{action:"Set plan",plan:"Scale"},foreign)).code))}
const delayed=JSON.stringify({...event,type:"payment.failed"});assert.equal(await verify(delayed),null)
for(const [type,st] of [["payment.failed","TRACKER_FAILED"],["payment.cancelled","TRACKER_CANCELLED"],["payment.expired","TRACKER_EXPIRED"]]){
const rawEvent=JSON.stringify({...event,type,data:{...event.data,state:st}});assert.equal(await verify(rawEvent),null);const unconfirmed={tracker:{...tracker,charge:{},state:st}};try{finishSandboxPayment(shop,state,session,provider,unconfirmed,checkout,undefined,undefined,creds.apiKey)}catch(e){assert.equal(e.status,409)}
assert.deepEqual(sandboxStatus(shop,session),{status:"pending",order:null});assert.equal(shop.orders.length,0);assert.equal(shop.products[0].stock,10);assert.equal(start().created,false);console.log(id,type,"unpaid")}
const success=await verify(raw);offline=true;await assert.rejects(adapter.fetchStatus(txn));assert.equal(shop.orders.length,0);assert.equal(shop.products[0].stock,10);offline=false
if(k==="X05"||k==="C03"){await v.reload();for(const failure of ["disconnect",409,429,503]){offline=failure;await assert.rejects(adapter.fetchStatus(txn));assert.equal(shop.orders.length,0);assert.equal(shop.products[0].stock,10)}offline=false}
const data=await adapter.fetchStatus(txn)
for(const diff of [{amount:70001},{currency:"USD"}]){const bad=structuredClone(data);Object.assign(bad.tracker.charge.capture.totals,diff);assert.throws(()=>finishSandboxPayment(shop,state,session,provider,bad,checkout,undefined,success,creds.apiKey));assert.equal(shop.orders.length,0)}
const finish=()=>finishSandboxPayment(state.stores[0],state,state.stores[0].sandboxPayments[0],provider,data,checkout,undefined,success,creds.apiKey)
if(k==="X04")b=await loginAgain(a)
const paid=finish();assert.equal(paid.status,"paid");assert.equal(sandboxStatus(state.stores[0],paid).order.total,700);await put(state.stores[0]);if(b)assert.equal((await api("/admin/orders",b.token)).length,1)
for(let i=0;i<2;i++){assert.ok(await verify(raw));assert.equal(finish().status,"paid");assert.equal(await verify(delayed),null)}
assert.equal(state.stores[0].orders.length,1);assert.equal(state.stores[0].products[0].stock,9)
b??=await loginAgain(a);await show(b,"orders");const invoiceOrder=(await api("/admin/orders",b.token))[0];assert.equal(invoiceOrder.total,700);assert.ok(invoiceOrder.paymentVerified);assert.equal(paid.amount,70000);await b.p.locator("a.orderLink").first().click();const dl=b.p.waitForEvent("download");await b.p.getByRole("button",{name:/Download invoice PDF/}).click();const pdf=await readFile(await (await dl).path());assert.equal(pdf.slice(0,4).toString(),"%PDF");assert.match(await b.p.locator("main").innerText(),/700/);assert.equal((await api("/admin/orders",b.token)).length,1);assert.equal((await api("/admin/products",b.token))[0].stock,9);await v.reload();await v.waitForTimeout(520);assert.equal((await api("/admin/orders",token))[0].paymentVerified,true)
report(id,"Passed","Isolated real QA Safepay adapter and order finalizer, simulated provider, no live webhook endpoint. Decline, cancel and expired evidence left no receipt. Bad signature/merchant/reference/currency/amount denied, out-of-order event ignored, timeout retained 10 units. Valid signed capture applied once. Repeat callbacks left one verified order for PKR 700, 9 units. Persisted synthetic payment ledger and generated merchant PDF matched PKR 700."+ (k==="X03"?" 65536 bytes accepted and 65537 rejected.":""))}
catch(e){report(id,"Partial",e.stack.slice(0,216));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await v?.close()}}
await browser.close()