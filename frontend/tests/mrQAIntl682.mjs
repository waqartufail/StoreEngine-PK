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

const snap=x=>raceTransaction(x.db,false,d=>d.stores.find(s=>s.id===1),{id:1})
import {createHmac,timingSafeEqual} from "node:crypto";

import {seed,checkout} from "../../checkout-service/engine.mjs";
import {gatewayCatalog} from "../../checkout-service/paymentCatalog.mjs";
import {paymentProviders} from "../../cloudflare/paymentFoundation.mjs";
import {executableProvider} from "../../cloudflare/paymentAdapters.mjs";
import {createPaymentIntent,attachProviderSession,verifyPayment,reconcilePayment,recordVerifiedRefund} from "../../cloudflare/paymentLifecycle.mjs";
import {sandboxQuote} from "../../cloudflare/sandboxPayments.mjs";
import {saveMarket,convertedEstimate} from "../../checkout-service/marketRules.mjs";
import {trackDhl} from "../../cloudflare/courierAdapters.mjs";

function simulator(p,storeId){
 const key=crypto.randomUUID(),origin="https://"+p.id+".invalid";
 const sign=raw=>createHmac("sha256",key).update(raw).digest();
 let enabled=true;
 return {
   disable(){enabled=false},
   open(intent,credential){
     assert.ok(enabled&&credential===key,"simulator not connected");
     assert.equal(intent.storeId,storeId);
     return attachProviderSession(intent,{transactionId:crypto.randomUUID(),checkoutUrl:origin+"/pay"},[origin]);
   },
   credential:key,
   send(row,patch={}){
     const raw=JSON.stringify({providerId:p.id,environment:"sandbox",storeId,transactionId:row.transactionId,reference:row.id,amount:row.amount,currency:row.currency,status:"paid",...patch});
     return {raw,sig:sign(raw)}
   },
   receive(row,{raw,sig}){
     assert.ok(timingSafeEqual(sig,sign(raw)),"signature mismatch");
     const event=JSON.parse(raw);
     assert.equal(event.storeId,row.storeId);assert.equal(event.providerId,row.providerId);
     assert.equal(event.reference,row.id);assert.equal(event.environment,row.environment);
     return event.status==="refunded"?recordVerifiedRefund(row,event):verifyPayment(row,event);
   }
 }
}

const providers=gatewayCatalog.filter(p=>p.status==="adapter-required"||p.id==="custom");
for(const k of ["X04"]){let f,b;const id="E2E-R013-"+k;try{f=await fixture(id.toLowerCase());await show(f,"markets");const cents=10001;const {x,token}=f
if(k==="C03"||k==="X05"){await show(f,"dashboard");for(const code of ["timedout","internetdisconnected",409,429,503]){const path="**/api/admin/market-rules";let hits=0;await f.p.route(path,async r=>{hits++;await f.p.waitForTimeout(250);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)});await show(f,"markets");await f.p.waitForTimeout(520);assert.ok(hits);await f.p.unroute(path);await show(f,"dashboard");assert.equal((await api("/admin/orders",token)).length,0)}await show(f,"markets")}
if(k==="X04"){b=await loginAgain(f);await show(b,"markets")}
const a=structuredClone(f.x.a),state={...seed(),stores:[a],nextOrder:1},p=providers.find(x=>x.id==="stripe");
 a.products=[{id:1,name:'Tea',category:'Tea',price:500,salePrice:500,weightKg:1,shippingCharge:0,stock:10,version:1,published:true}];
 const [rule]=saveMarket(a,{country:"AE",name:"UAE",enabled:true,shippingEnabled:true,pickup:false,pickupAddress:"",base:100,extraKg:50,includedKg:5,freeShipping:false,freeMinimum:0,taxRate:5,taxShipping:false,maxKg:10,weightTiers:[{upToKg:2,fee:100},{upToKg:5,fee:250}],displayCurrency:"AED",exchangeRate:.013});
 const input={requestId:crypto.randomUUID(),expectedTotal:625,customerName:"Tester",phone:'+971500000000',country:'AE',city:'Dubai',address:'Test address',items:[{productId:1,quantity:1}]};
 const sim=simulator(p,"1"),pending=sim.open(createPaymentIntent({storeId:'1',providerId:p.id,environment:'sandbox',orderId:input.requestId,amount:62500,currency:'PKR'}),sim.credential);
 const quote=sandboxQuote(a,state,input,p,checkout).placed;assert.equal(quote.tax,25);assert.equal(quote.shipping,100);assert.equal(quote.total,625);assert.match(convertedEstimate(rule,625),/8.13/);
 a.config.payments.push({name:p.name,enabled:true,kind:'online',marketGateway:true});
 for(const status of ["declined","timeout","cancelled"])assert.throws(()=>sim.receive(pending,sim.send(pending,{status})));
 if(k==="C02")assert.throws(()=>sim.receive(pending,sim.send(pending,{storeId:"foreign"})))
 if(k==="X04"){const old=structuredClone(rule);saveMarket(a,{...rule,taxRate:6});await raceTransaction(x.db,true,d=>{Object.assign(d.stores.find(s=>s.id===1),{products:a.products,marketRules:a.marketRules,config:a.config});return true},{id:1});for(let i=0;i<2;i++){assert.throws(()=>sandboxQuote(a,state,input,p,checkout));await assert.rejects(raceTransaction(x.db,true,d=>checkout(d.stores.find(s=>s.id===1),d,{...input,paymentMethod:p.name,paymentReference:"old"}),{id:1}));assert.equal((await snap(x)).products[0].stock,10);assert.equal((await snap(x)).orders.length,0)}assert.equal(a.orders.length,0);saveMarket(a,{...a.marketRules[0],taxRate:5})}
 const paid=sim.receive(pending,sim.send(pending));const pay=()=>checkout(a,state,{...input,paymentMethod:p.name,paymentReference:paid.transactionId});
 const order=pay();assert.equal(pay().id,order.id);assert.equal(order.total*100,paid.amount);assert.equal(order.country,'AE');assert.equal(a.orders.length,1);
 const tid='AE'+order.id;const result=await trackDhl("synthetic",tid,"sandbox",async()=>Response.json({shipments:[{id:tid,status:{statusCode:"delivered",status:"Delivered"}}]}));assert.match(JSON.stringify(result),/delivered/i);
 const refund=()=>sim.receive(paid,sim.send(paid,{status:'refunded',amount:cents,refundId:"r"}));if(!cents||cents>62500)assert.throws(refund);else assert.equal(refund().refunded,cents)

await raceTransaction(x.db,true,d=>{const shop=d.stores.find(s=>s.id===1);Object.assign(shop,{orders:a.orders,products:a.products,marketRules:a.marketRules});d.nextOrder=2},{id:1});if(k==="C02")assert.deepEqual((await x.api("/admin/orders","GET",undefined,(await x.login("b")).data.token)).data,[])
if(b)await b.p.close();b=await loginAgain(f);await show(b,"orders");const one=await api("/admin/orders",b.token);assert.equal(one.length,1);assert.equal(one[0].country,"AE");assert.equal(one[0].total,625);assert.equal((await api("/admin/products",b.token))[0].stock,9)
report(id,"Passed","Isolated AE engine fixture, synthetic Stripe payment lifecycle and DHL status. PKR 500 + 100 shipping + 25 tax, AED 8.13 estimate. Replay one order and one stock debit. Loaded result into fresh QA merchant session. Two stale quotes refused. Both Worker transactions rolled back stock. No live AE activation.")}catch(e){report(id,"Partial",e.stack.slice(0,316));process.exitCode=1}finally{await f?.p.close();await b?.p.close()}}await browser.close()