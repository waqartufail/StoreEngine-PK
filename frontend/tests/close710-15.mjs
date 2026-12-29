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

for(const id of ["LIVE-R033-T02"]){
let a,v;try{
const n=+id.slice(5,8),k=id.slice(-3)
a=await fixture(id.toLowerCase());const {x,token,slug}=a
if(id!=="LIVE-R001-T03")await api("/admin/products",token,"POST",{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const q=await settings(a),h=q.brand.homepage||{},layout=JSON.parse(h.layout||"{}");layout.journey={guest:{entry:"drawer",mode:"one",thumbnail:"small"}}
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...h,layout:JSON.stringify(layout)}})
v=await browser.newPage();await wire(v,x,null);const path="/stores/"+slug+"/orders",orders=()=>api("/admin/orders",token),stock=async()=>(await api("/admin/products",token))[0].stock
const button=re=>v.getByRole("button",{name:re}).first(),field=name=>v.locator('[name="'+name+'"]').first(),submit=button(/^Place order$/i)
let body,count=0,errors=[];v.on("pageerror",e=>errors.push(e.message));v.on("request",r=>{if(new URL(r.url()).pathname==="/api"+path&&r.method()==="POST"){body=r.postDataJSON();count++}})
v.setDefaultTimeout(5200);const url=base+"/store/"+slug,publicData=await x.api("/stores/"+slug);assert.equal(publicData.code,200);assert.ok(JSON.stringify(publicData.data).includes(slug))
const pub=publicData.data,providerId=crypto.randomUUID(),gateway={name:"Safepay",providerId,kind:"gateway",adapterId:"safepay",checkoutOrigin:base,checkoutMode:"embedded"},endpoint="/stores/"+slug;let enabled=true,st="pending",draft,charges=0;const logs=[]
await v.addInitScript(()=>{customElements.define("safepay-card-atom",class extends HTMLElement{connectedCallback(){const iframe=document.createElement("iframe");iframe.title="Simulated secure provider";iframe.sandbox="";iframe.srcdoc='<input autocomplete="cc-number" placeholder="Fixture only"/>';this.appendChild(iframe);this.onReady?.()}});customElements.define("safepay-payer-auth-atom",class extends HTMLElement{})})
v.on("console",m=>logs.push(m.text()));await v.route("**/api"+endpoint,r=>r.fulfill({json:{...pub,payments:enabled?[...pub.payments,gateway,{...gateway,name:"Wrong origin",checkoutOrigin:"https://other.example"}]:pub.payments,...(id==="LIVE-R033-T03"?{marketRules:["PK","US"].map(country=>({country,enabled:true,name:country,shipping:200,tax:0}))}:{})}}))
await v.route("**/api"+path,async r=>{const req=r.request().postDataJSON();if(!enabled||req.providerId!==providerId)return r.fulfill({status:409,json:{message:"Payment unavailable"}});if(draft&&req.requestId!==draft.paymentId)return r.fulfill({status:409,json:{message:"Already pending"}});draft={provider:"safepay",paymentId:req.requestId,tracker:"track_test",environment:"sandbox",currency:"PKR",amount:70000,authToken:"fixture"};return r.fulfill({json:{paymentPending:true,paymentId:draft.paymentId,embedded:draft}})})
await v.route("**/api"+endpoint+"/payment-status",r=>{const req=r.request().postDataJSON();if(req.startEmbedded)charges++;if(st==="timeout")return r.abort("timedout");return r.fulfill({json:{status:st,resumeEmbedded:st==="pending",...(req.resumeEmbedded?{embedded:draft}:{})}})})
await v.goto(url);await v.waitForTimeout(760)
if(id==="LIVE-R001-T03"){const catalog=await v.locator("#catalog").innerText();assert.match(catalog,/No products found/i);assert.equal(await v.locator("#catalog a[href*=products]").count(),0);assert.equal(await submit.count(),0);assert.equal((await api("/admin/products",token)).length,0);report(id,"Passed","Empty published store in fresh guest browser, no product links, no order submission button, empty merchant catalog.");continue}
if(id==="LIVE-R023-T06"){await v.goto(url+"/products/999999");await v.waitForTimeout(820);const body=await v.locator("body").innerText();assert.match(body,/not found|unavailable|no longer|couldn.t find/i,body.slice(0,169));assert.equal((await orders()).length,0);report(id,"Passed","Unknown public product ID displayed friendly unavailable page, no order created.");continue}
assert.match(await v.locator("#catalog").innerText(),/Tea/);assert.equal((await api("/admin/products",token)).length,1)
if(id==="LIVE-R023-T03"){await v.goto(url+"/products/1");await v.waitForTimeout(580);assert.match(await v.locator('body').innerText(),/Tea/);console.log("PDP",await v.locator("img").count(),(await v.locator("body").innerText()).slice(0,160));assert.ok(await v.locator("img").count());await v.goto(url)}

if(k==="C03"){assert.equal((await orders()).length,0);await v.reload()}
await button(/Add Tea/).click();await v.waitForTimeout(280)
if(!await field("customerName").isVisible()){if(!await v.getByRole("dialog").isVisible())await button(/Bag .1/i).click();await v.waitForTimeout(340);if(!await field("customerName").isVisible())await button(/Checkout|Continue to Shipping/i).click()}
await field("customerName").fill("Test buyer");if(await submit.isEnabled())await submit.click();if(id==="LIVE-R028-T03")assert.ok(await v.locator(":invalid:visible,[role=alert]:visible").count()>0);assert.equal(count,0);assert.equal(await field("customerName").inputValue(),"Test buyer")
for(const [name,val] of Object.entries({address:"Tea street",phone:"03001234567",city:"Lahore"}))await field(name).fill(val)
const text=await v.locator("body").innerText();assert.match(text,/cash on delivery/i);if(id!=="LIVE-R033-T03")assert.match(text,/700/)

const radio=v.locator(".bzCheckoutMethod").filter({hasText:"Safepay"}).locator('input'),select=v.locator("select").filter({has:v.locator('option[value="Safepay"]')});console.log("CHOICES",id,await radio.count(),await select.count(),text.slice(-355));assert.ok(await radio.count()||await select.count());assert.doesNotMatch(text,/Wrong origin/)
let result=""
if(id==="LIVE-R033-T01")result="COD and eligible Safepay shown. Foreign checkout origin excluded."
else if(id==="LIVE-R033-T02"){enabled=false;const payload={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Safepay",providerId,paymentAccess:crypto.randomUUID(),expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()};const stale=await x.api(path,"POST",payload);console.log("STALE",stale.code,stale.data?.message);assert.equal(stale.code,503);assert.match(stale.data.message,/Sandbox payment service unavailable/);const origin="https://storeengine-dev-web.pages.dev";const denied=await worker.fetch(new Request(origin+"/api"+path,{method:"POST",headers:{Origin:origin,"X-NW-Request":"portal","Content-Type":"application/json"},body:JSON.stringify(payload)}),{...x.env,PAGES_ORIGIN:origin,FIREBASE_PROJECT_ID:"buildzy-dev"});const why=await denied.json();console.log("DENIED",denied.status,why.message);assert.equal(denied.status,409);assert.match(why.message,/Gateway unavailable/);await v.reload();await v.waitForTimeout(650);await button(/Bag .1/i).click();await v.waitForTimeout(370);if(!await field("customerName").isVisible())await button(/Checkout|Continue to Shipping/i).click();await field("customerName").waitFor();assert.equal(await radio.count()+await select.count(),0);result="Removed simulated provider on refresh. Disabled gateway rejected 409 in isolated provider-enabled environment. QA gate returned "+stale.code}
else if(id==="LIVE-R033-T03"){const country=v.locator("select").filter({has:v.locator('option[value="US"]')}).last();for(const code of ["US","PK"]){await country.selectOption(code);await v.waitForTimeout(320);assert.equal(await radio.count()+await select.count(),code==="US"?0:1)}result="PK to US and back toggled Safepay eligibility."}
else{
if(await radio.count())await radio.check();else await select.selectOption("Safepay");await v.waitForTimeout(1180);console.log("PANEL",id,(await v.locator("body").innerText()).slice(-390));const panel=v.locator(".bzSafepayEmbedded");await panel.waitFor({timeout:2400});assert.equal(count,1);assert.equal(body.expectedTotal,700);assert.ok(draft);await panel.getByText(/Ready to pay/).first().waitFor();assert.equal(await v.locator('input[autocomplete^="cc-"]').count(),0);assert.equal(await v.frameLocator("safepay-card-atom iframe").locator('input[autocomplete="cc-number"]').count(),1);assert.doesNotMatch(JSON.stringify([body,logs,await orders()]),/cardNumber|card_number|cvv|cc-number/i);result="Embedded component ready. Card input only in provider fixture iframe. Merchant request and logs clean."
if(id==="LIVE-R035-T04"){await v.reload();await v.getByText(/Resume your existing/).first().waitFor();await button(/Resume/).click();await panel.waitFor();assert.equal(count,1);result="Unsubmitted checkout closed by reload. Resumed same provider draft, one creation and zero submissions."}
if(id==="LIVE-R035-T05"){gateway.checkoutMode="hosted";pub.revision="next";await v.route("**/api"+endpoint+"/revision",r=>r.fulfill({json:"next"}));await v.evaluate(()=>window.dispatchEvent(new Event("pageshow")));await v.waitForTimeout(700);assert.ok(await panel.isVisible());assert.equal(await v.locator(".bzEmbeddedPaymentPanel fieldset").first().evaluate(el=>el.disabled),true);assert.equal(await v.locator(".bzEmbeddedPaymentPanel input[type=radio]:enabled").count(),0);assert.equal(count,1);result="Pending embedded session remains locked after hosted configuration change. No second order request."}
if(id.startsWith("WEB")){for(const [status,pattern] of [["timeout",/verification unavailable/i],["failed",/No order was placed/i],["pending",/Resume your existing/i],["paid",/Sandbox payment verified/i]]){st=status;await v.reload();await v.getByText(pattern).first().waitFor({timeout:3600})}result="Verification timeout, decline, abandoned draft/resume, paid callback with no receipt. No duplicate order."}}
assert.equal(charges,0);assert.equal((await orders()).length,0);assert.equal(await stock(),11);report(id,"Passed","Isolated QA browser + simulated provider and gateway endpoints. "+result)
}catch(e){report(id,"Partial",e.stack.slice(0,207));process.exitCode=1}finally{await a?.p.close();await v?.close()}}
await browser.close()