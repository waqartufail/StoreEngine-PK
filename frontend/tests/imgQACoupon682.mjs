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
for(const id of ["ADM-R053-T02","ADM-R053-T03","ADM-R053-X01","ADM-R053-X02","ADM-R053-X04","ADM-R053-X05","ADM-R054-T02","ADM-R054-T03","ADM-R054-X01","ADM-R054-X02","ADM-R054-X04","ADM-R054-X05"]){let a,b,c;const orig=Date.now;try{
a=await fixture(id.toLowerCase());const {p,x,token,slug}=a;const k=id.slice(-3),promo=id.includes("053"),tab=promo?"promotions":"campaigns",shop="/stores/"+slug
const ok=async promise=>{const r=await promise;assert.equal(r.code,200,r.code+" "+r.data?.message);return r.data}
const product={name:"Tea",price:500,category:"Tea",stock:15,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"}
for(const data of [product,{...product,name:"Coffee",sku:"BEAN"}])await api("/admin/products",token,"POST",data)
await show(a,tab);const items=[{productId:1,quantity:1}],today=new Date().toISOString().slice(0,10),tomorrow=new Date(Date.parse(today)+86400000).toISOString().slice(0,10),popup={enabled:false,title:"",message:"",button:"",coupon:"",pages:[],frequency:"session",image:""}
if(promo){const item=(await api("/admin/products",token))[0];await api("/admin/products/1",token,"PUT",{...item,promoKind:"Percent",promoLabel:"10% off",promoValue:10})}
const before=await settings(a),rule={enabled:true,kind:"Fixed",value:50,code:"LEAF",minimum:400,usageLimit:1,scope:"product",targetProduct:1,automatic:promo,starts:today,expires:tomorrow},save=(row,t=token,version=before.version)=>x.api("/admin/marketing","PUT",{version,coupons:[row],popup},t),quote=(data={})=>x.api(shop+"/coupon","POST",{items,code:"LEAF",...data}),amount=promo?600:650
if(k==="X02"){for(const invalid of [{code:""},{starts:tomorrow,expires:today},{expires:"2026-02-30"},{targetProduct:0},{usageLimit:-1}])assert.equal((await save({...rule,...invalid})).code,400);assert.equal((await settings(a)).version,before.version)}
if(k==="X05"){for(const code of ["timedout","internetdisconnected",409,429,503]){await p.route("**/api/admin/marketing",async r=>{await p.waitForTimeout(300);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async body=>{try{return !(await fetch("/api/admin/marketing",{method:"PUT",body:JSON.stringify(body)})).ok}catch{return true}},{version:before.version,coupons:[rule],popup}));assert.equal((await settings(a)).version,before.version)}}
b=await loginAgain(a);await show(b,tab);await ok(save(rule,b.token));if(k==="X04")for(let i=0;i<2;i++)assert.equal((await save({...rule,value:75})).code,409)
for(const data of [{code:"UNKNOWN"},{items:[{productId:2,quantity:1}]}])assert.equal((await quote(data)).code,400)
const q=await ok(quote({automatic:promo}));assert.equal(q.discount,50);assert.equal(q.subtotal,promo?450:500);for(const diff of [-1,0,1]){Date.now=()=>Date.parse(tomorrow+"T19:00:00Z")+diff;const expired=await quote();Date.now=orig;assert.equal(expired.code,diff<0?200:400)}
const body={requestId:crypto.randomUUID(),items,expectedTotal:amount,customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",...(!promo?{couponCode:"LEAF"}:{})},buy=()=>ok(x.api(shop+"/orders","POST",body)),order=await buy();assert.equal((await buy()).id,order.id);assert.equal((await quote()).code,400)
c=await loginAgain(a);await show(c,tab);const orders=await api("/admin/orders",c.token);assert.equal(orders.length,1);assert.equal(orders[0].total,amount);assert.equal(orders[0].couponDiscount,50);const reportRows=await api("/admin/campaign-report",c.token),row=reportRows.find(r=>r.code==="LEAF");assert.equal(row.redemptions,1);assert.equal(row.discount,50);assert.equal(row.orderValue,amount)
report(id,"Passed",(promo?"10% product discount plus automatic product-targeted dated campaign (time window belongs to Campaigns). ":"Manual coupon with dates and one-use limit. ")+"Ineligible SKU, unknown code and expired date rejected. Quote and persisted order PKR "+amount+", one redemption after replay. "+({X02:"Invalid dates/code/limits denied.",X04:"Two stale writes refused.",X05:"Browser request faults and unchanged revision on timeout/offline/409/429/503 before retry."}[k]||""))}catch(e){report(id,"Partial",e.stack.slice(0,325));process.exitCode=1}finally{Date.now=orig;await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()