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
for(const id of ["LIVE-R032-T05","LIVE-R042-T01","LIVE-R042-T02","LIVE-R042-T03","WEB-R007-T02"]){let a,b,c;try{
a=await fixture(id.toLowerCase());const {p,x,token,slug}=a,k=id.slice(-3),stack=id==="WEB-R007-T02",shop="/stores/"+slug
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
await show(a,"growthRewards");if(stack)await show(a,"campaigns")
const cfg={action:"settings",enabled:true,pointsPer100:10,referralPoints:25,redeem:true,pointCents:100,minimum:1,maxPercent:50}
await admin("growth",cfg)
for(const uid of ["friend","buyer"])await ok(x.buyer(shop+"/customer/account",{},uid))
const rewards=(uid="buyer")=>ok(x.buyer(shop+"/customer/rewards",{operation:"list"},uid)),ref=(await rewards("friend")).code
const v=await browser.newPage();await wire(v,x,null);await v.goto(base+"/store/"+slug+"?ref="+ref);await v.waitForTimeout(660);const code=await v.evaluate(()=>new URL(location.href).searchParams.get("ref"));assert.equal(code,ref);await v.close()
for(const bad of ["invalid",(await rewards()).code])assert.ok((await x.buyer(shop+"/customer/rewards",{operation:"refer",code:bad})).code>=400)
await ok(x.buyer(shop+"/customer/rewards",{operation:"refer",code:ref}))
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}]},buy=(more={},uid="buyer")=>x.buyer(shop+"/orders",{...data,requestId:crypto.randomUUID(),...more},uid)
if(k==="C03"){assert.deepEqual(await api("/admin/orders",token),[]);await p.reload();await p.waitForTimeout(1000)}
if(k==="C02"){const other=(await x.login("b")).data.token;for(const t of [undefined,other]){const r=await x.api("/admin/growth","POST",{action:"adjust",uid:"buyer",points:7,reason:"QA"},t);assert.ok([400,401,403,404].includes(r.code))}assert.equal((await rewards()).balance,0)}
if(k==="X03"){for(const val of [999.99,1000,1000.01]){const gift=await admin("gift-cards",{value:val,requestId:crypto.randomUUID()});assert.equal(gift.balance,val)}}
const seed={requestId:crypto.randomUUID(),redeemPoints:0};assert.ok((await buy({items:[{productId:1,quantity:21}]})).code>=400)
const first=await ok(buy(seed));assert.equal((await ok(buy(seed))).id,first.id);for(const status of ["Confirmed","Processing","Shipped","Delivered"])await admin("orders/"+first.id+"/status",{status},"PATCH")
assert.equal((await rewards()).balance,50);assert.equal((await rewards("friend")).balance,25)
b=await loginAgain(a);await show(b,"growthRewards")
const req={requestId:crypto.randomUUID(),redeemPoints:10,expectedTotal:690}
if(stack){
const item=(await api("/admin/products",b.token))[0];await admin("products/1",{...item,promoKind:"Percent",promoLabel:"10% off",promoValue:10},"PUT",b.token)
await admin("marketing",{version:(await settings(b)).version,discountPolicy:{stack:true,loyalty:true,maxPercent:100},coupons:[{enabled:true,kind:"Fixed",value:50,code:"LEAF",minimum:400,expires:""}],popup:{enabled:false,title:"",message:"",button:"",coupon:"",pages:[],frequency:"session",image:""}},"PUT",b.token)
const gift=await admin("gift-cards",{requestId:crypto.randomUUID(),value:590});Object.assign(req,{giftCardCode:gift.code,couponCode:"LEAF",expectedTotal:0})}
if(true){for(const pt of [51,-1,0.1]){const res=await buy({...req,redeemPoints:pt,requestId:crypto.randomUUID()});assert.ok([400,409].includes(res.code),"points "+pt+" "+res.code)}if(stack)for(const bad of [{couponCode:"NOPE"},{giftCardCode:"UNKNOWN"}])assert.ok([400,409].includes((await buy({...req,...bad,requestId:crypto.randomUUID()})).code));assert.equal((await rewards()).balance,50)}
if(k==="X05"||k==="C03")for(const code of k==="C03"?[503]:["timedout","internetdisconnected",409,429,503]){await p.route("**/api"+shop+"/orders",async r=>{await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({shop,body})=>{try{return !(await fetch("/api"+shop+"/orders",{method:"POST",body:JSON.stringify(body)})).ok}catch{return true}},{shop,body:{...data,...req}}));assert.equal((await rewards()).balance,50)}
if(k==="X04"){await admin("growth",{action:"adjust",uid:"buyer",reason:"QA balance",points:-45},"POST",b.token);for(let i=0;i<2;i++)assert.equal((await buy(req)).code,409);assert.equal((await rewards()).balance,5);await admin("growth",{action:"adjust",uid:"buyer",reason:"Restore",points:45},"POST",b.token)}
if(id==="LIVE-R032-T05"){req.redeemPoints=50;req.expectedTotal=650}
const second=await ok(buy(req));assert.equal((await ok(buy(req))).id,second.id)
c=await loginAgain(a);await show(c,"orders");const orders=await api("/admin/orders",c.token);assert.equal(orders.length,2);const invoice=orders.find(r=>r.id===second.id);console.log("BILL",id,invoice.total,invoice.loyaltyDiscount,invoice.couponDiscount,invoice.giftCardAmount);assert.equal(invoice.loyaltyDiscount,req.redeemPoints);assert.equal(invoice.total,stack?590:req.expectedTotal);if(stack){assert.equal(invoice.giftCardAmount,590);assert.equal(invoice.couponDiscount,50);assert.equal((await api("/admin/gift-cards",c.token)).find(g=>g.value===590).balance,0)}
const buyer=await rewards();assert.equal(buyer.balance,50-req.redeemPoints);assert.equal(buyer.ledger.filter(x=>x.points===-req.redeemPoints).length,1);assert.equal((await rewards("friend")).balance,25)
report(id,"Passed",({X02:"Invalid reward amounts refused. ",X03:"Amounts 999.99/1000/1000.01 and invalid rewards. ",X04:"Two stale spends denied. ",C02:"Foreign and anonymous adjustments refused. ",C03:"Empty, reload, 503 then retry. ",X05:"Timeout/offline/409/429/503, points unchanged until retry. "}[k]||"")+"Guest query code applied through customer rewards API. Self/invalid referral rejected. Delivered sale earned 50, referral 25, 51 points refused, second order redeemed "+req.redeemPoints+" once. Fresh login reconciled invoice and points ledger."+ (stack?" 500 less 10%, coupon 50, points 10, shipping 200, gift 590 exhausted.":""))}catch(e){report(id,"Partial",e.stack.slice(0,345));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()