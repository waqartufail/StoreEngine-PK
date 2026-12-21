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

import {sources} from "../../checkout-service/performanceReports.mjs";
import {customerGrowth,reconcileGrowth} from "../../cloudflare/growth.mjs";
const now=Date.now;
for(const [num,k,tab] of [[53,"T01","promotions"],[53,"X03","promotions"],[54,"T01","campaigns"],[54,"X03","campaigns"],[57,"T01","abandoned"],[59,"T02","growthRewards"],[59,"T03","growthRewards"],[59,"T04","growthRewards"],[60,"T01","giftCards"],[60,"T03","giftCards"],[71,"T01","abandonedReports"]]){
const id='ADM-R0'+num+'-'+k;try{
const a=await fixture("crm"+num+k.toLowerCase()),b=await loginAgain(a),{token,slug,p}=a;
const admin=(path,data,m=data?"PUT":"GET",session=a)=>api("/admin/"+path,session.token,m,data);
const stale=async(path,data,m="PUT")=>{for(let j=0;j<2;j++){const r=await request("/admin/"+path,token,m,data);console.log("STALE",num,r.status);assert.ok([400,409].includes(r.status))}}
const product=await admin("products",{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"},"POST");
const cart=()=>({customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}]});
const buy=data=>api("/stores/"+slug+"/orders",null,"POST",data);

await show(a,tab);let detail;
if(num===57||num===71){const data=cart(),path="/stores/"+slug+(num===57?"/abandoned":"/cart-observation");Date.now=()=>now()-35*60000;
for(const c of [data,cart()]){const res=await api(path,null,"POST",{...c,id:c.requestId,consent:true,analyticsConsent:true,source:sources[0],stage:"checkout"});assert.ok(res.saved||res.recorded)}
Date.now=now;const view=async()=>num===57?admin("abandoned"):(await admin("acquisition-recovery")).carts;const v=await view();await buy(data);const r=await view();console.log("CART",num,num===57?[v.length,r.length]:[v.abandoned,r.abandoned,r.recovered]);if(num===57){assert.equal(v.length,2);assert.equal(r.length,1);assert.notEqual(r[0].id,data.requestId)}else{assert.equal(v.abandoned,2);assert.equal(r.recovered,1);assert.equal(r.abandoned,1);assert.equal(r.converted,1)}detail="Simulated 35 minute inactivity, two abandoned, one matched checkout and one remaining."}
if(num===60){const card=await admin("gift-cards",{requestId:crypto.randomUUID(),value:1400,expires:""},"POST");for(const balance of [700,0]){await buy({...cart(),giftCardCode:card.code,expectedTotal:0});const row=(await admin("gift-cards"))[0];assert.equal(row.balance,balance);const orders=await admin("orders");assert.equal(orders.reduce((n,o)=>n+o.giftCardAmount,0),1400-balance);assert.ok(orders.every(o=>o.giftCardId===card.id))}
assert.equal((await request("/stores/"+slug+"/orders",null,"POST",{...cart(),giftCardCode:card.code,expectedTotal:0})).status,409);assert.equal((await admin("orders")).length,2);detail="PKR 1400 card, two PKR 700 order debits, remaining balance 700 then 0, ledger linked and exhausted reuse rejected."}
if(num===59){let cfg=(await admin('growth')).config;await admin('growth',{...cfg,action:"settings",enabled:true,affiliateEnabled:true},"POST");cfg=(await admin('growth')).config;
if(k==="T03"){const code="QA97DEMO123456789XYZ",model={...a.x.a,slug:"aff"+run,growth:{config:cfg,ledger:[],referrals:{},affiliates:[{uid:'partner',status:"Active",code,kind:"percent",rate:5}],commissions:[]}};const x=await setup(model);bySlug.set(model.slug,x);const t=(await x.login("a")).data.token;dbs.set(t,x);const pr=await api("/admin/products",t,"POST",{...product,name:"Affiliate",sku:"AFF"});const click={code,id:crypto.randomUUID(),analyticsConsent:true};for(let j=0;j<2;j++)await api('/stores/'+model.slug+'/affiliate-click',null,"POST",click);await api('/stores/'+model.slug+'/orders',null,'POST',{...cart(),affiliateCode:code,items:[{productId:pr.id,quantity:1}]});const z=await api("/admin/affiliates",t);assert.equal(z.affiliates[0].clicks,1);assert.equal(z.affiliates[0].orders,1);assert.equal(z.commissions[0].amount,25);detail="Affiliate landing deduplication, order attribution, 5% of PKR 500 = PKR 25."}
else{const ref={uid:"r"},buyer={uid:"c"},shop={orders:[],customerAccounts:[ref,buyer],growth:{config:cfg,ledger:[],referrals:{}}},read=account=>customerGrowth(shop,account,{operation:'list'}),code=read(ref).code,refer=account=>customerGrowth(shop,account,{operation:'refer',code});assert.throws(()=>refer(ref));refer(buyer);assert.throws(()=>refer(buyer));shop.orders.push({id:1,customerUid:"c",createdAt:new Date().toISOString(),status:"Delivered",isCod:true,subtotal:500});reconcileGrowth(shop);reconcileGrowth(shop);assert.equal(read(ref).balance,50);assert.equal(read(buyer).balance,5);if(k==="T04"){shop.orders[0].refunds=[{amount:500}];reconcileGrowth(shop);reconcileGrowth(shop);assert.equal(read(ref).balance,0);assert.equal(read(buyer).balance,0)}detail="Worker settings and isolated growth ledger, self and duplicate denied, 50 referral + 5 order points once."+(k==="T04"?" Full refund reversed both exactly once.":"")}}
if(num===53||num===54){
const automatic=num===53,starts=new Date(now()-86400000).toISOString().slice(0,10),expires=new Date(now()+86400000).toISOString().slice(0,10);
const popup={enabled:false,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"SAVE10",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"};
const coupon={code:"SAVE10",enabled:true,kind:"Percent",value:10,minimum:1000,starts,expires,scope:"product",targetProduct:product.id,usageLimit:1,automatic};await admin("marketing",{version:(await settings(a)).version,coupons:[coupon],popup});const saved=(await settings(b)).coupons;console.log("COUPON",num,!!saved);
const check=async valid=>{const r=await request("/stores/"+slug+"/coupon",null,"POST",{code:"SAVE10",automatic,items:cart().items});const v=await r.json();console.log("VECTOR",id,valid,r.status,v?.discount);if(valid)assert.equal(v?.discount,100);else assert.ok(r.status===400||!v?.discount)};
for(const price of [999.99,1000,1000.01]){const old=(await admin("products"))[0];await admin("products/"+old.id,{...old,price});await check(price>=1000)}
const edge=Date.parse(expires+"T19:00:00Z");for(const delta of [-1,0,1]){Date.now=()=>edge+delta;await check(delta<0)}Date.now=now;await buy({...cart(),couponCode:automatic?"":"SAVE10",expectedTotal:1100.01});await check(false);detail=(automatic?"Equivalent automatic product-scoped coupon":"Manual product coupon")+" dated, PKR 999.99/1000/1000.01, expiry minus/at/plus 1 ms, first use and exhausted quota."}
report(id,"Passed",detail)
}catch(e){report(id,"Partial",e.message.slice(0,154));process.exitCode=1}finally{Date.now=now}}
await browser.close()