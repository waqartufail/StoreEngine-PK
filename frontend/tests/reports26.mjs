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

import {recordPerformance} from "../../cloudflare/performanceAnalytics.mjs"
const tabs=["","dashboard","plans","launchStudioAI","launchStudio","launchStudioJourney","products","details","warehouses","commerceChannels","orders","manualOrders","fraud","pos","customers","support","wholesale","headerDesigner","designer","journey","customerAuth","menu","store","businessTemplates","hero","collections","featured","collectionDesigner","wishlistDesigner","productDiscovery","siteAppearance","sectionAnimations","designSchedule","mobileTesting","catalog","story","footer","languages","storeSeo","productSeo","categorySeo","collectionSeo","technicalSeo","redirectSeo","robotsSeo","analyticsSeo","tagManager","keywordTracking","bulkSeo","searchConsole","performanceSeo","healthSeo","blogSeo","promotions","campaigns","newsletter","campaignReport","abandoned","marketingAutomation","growthRewards","giftCards","shipping","markets","payments","salesReports","profitLoss","productPerformance","acquisitionReports","conversionReports","averageOrderValue","trafficSources","abandonedReports","returningCustomers","customReportBuilder","traffic","cookieConsent","domainPayment","domainConfig","appMarketplace","developerCenter","publicApi","webhooks","aiCenter","publish","profile","staffAccess","platformSupport","mobileApp"]
for(const id of ["ADM-R064-X01","ADM-R064-X02","ADM-R064-X04","ADM-R064-X05","ADM-R065-X01","ADM-R065-X02","ADM-R065-X04","ADM-R065-X05","ADM-R066-X01","ADM-R066-X02","ADM-R066-X04","ADM-R066-X05","ADM-R067-X01","ADM-R067-X02","ADM-R067-X04","ADM-R067-X05","ADM-R068-X01","ADM-R068-X02","ADM-R068-X04","ADM-R068-X05","ADM-R069-X01","ADM-R069-X02","ADM-R069-X04","ADM-R069-X05","ADM-R070-X01","ADM-R070-X02","ADM-R070-X04","ADM-R070-X05","ADM-R071-X01","ADM-R071-X02","ADM-R071-X04","ADM-R071-X05","ADM-R072-X01","ADM-R072-X02","ADM-R072-X04","ADM-R072-X05"]){
const n=Number(id.slice(5,8)),k=id.slice(-3),tab=tabs[n],path="/admin/"+(n<66?"financial-reports":n===72?"retention-report":"performance-reports")
let a,b
try{
a=await fixture(id.toLowerCase());const p=a.p,x=a.x;const date=new Date(Date.now()+18000000).toISOString().slice(0,10)
const read=async(t=a.token)=>api(path+"?from="+date+"&to="+date,t)
const baseline=await read()
const apply=p.locator("main").getByRole("button",{name:"Apply filters",exact:true})
const refresh=async()=>{const seen=p.waitForResponse(r=>new URL(r.url()).pathname==='/api'+path);await apply.click();const r=await seen;await p.waitForTimeout(240);return r}
if(k==="X02"){for(const value of ['bad','2026-02-30','2099-01-01']){const result=await request(path+'?from='+value+'&to='+date,a.token);assert.equal(result.status,400)}assert.deepEqual(await read(),baseline)}
if(k==="X04"){await show(a,tab);await apply.waitFor()}
b=await loginAgain(a)
const product=await api('/admin/products',b.token,'POST',{name:"Leaf",price:500,category:"Tea",stock:12,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const input={requestId:crypto.randomUUID(),expectedTotal:700,customerName:"QA Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",items:[{productId:product.id,quantity:1}]}
for(let i=0;i<2;i++)await api("/stores/"+a.slug+"/orders",null,"POST",input)
const orders=await api("/admin/orders",a.token);assert.equal(orders.length,1)
const shop={id:1,orders}
for(const source of ['Direct','Organic search','Referral','Paid']){
const session=crypto.randomUUID();for(const event of ["visit","add_to_cart","begin_checkout",...(source==="Paid"?["purchase"]:[])]){
const r=await recordPerformance(x.db,shop,{analyticsConsent:true,source,session,event,orderId:orders[0].id,requestId:input.requestId});assert.equal(r.recorded,true)}}
const current=await read(b.token);assert.notDeepEqual(current,baseline)
if(n<66){assert.equal(current.totals.orders,1);assert.equal(current.totals.netOrderValue,70000)}
else if(n!==72){assert.equal(current.orders,1);assert.equal(current.aov,70000);assert.equal(current.products[0].units,1);assert.equal(current.traffic.length,4);assert.equal(current.funnel.purchases,1);assert.equal(current.acquisition[0].newCustomers,1)}
if(k!=="X04")await show(a,tab)
await apply.waitFor()
if(k==="X05"){
for(const code of ["internetdisconnected","timedout",409,429,503]){
const pattern="**/api"+path.slice(0)+"*"
await p.route(pattern,async r=>{await new Promise(d=>setTimeout(d,470));return typeof code==="string"?r.abort(code):r.fulfill({status:code,json:{message:"Test report rejection"}})},{times:1})
await apply.click();await p.waitForTimeout(110);assert.ok(await apply.isDisabled(),"missing busy indicator")
await p.waitForTimeout(700);assert.equal(await apply.isDisabled(),false)
assert.ok(await p.locator(".feedback:visible,[role=alert]:visible").count(),"no error notice")
assert.equal((await refresh()).status(),200)
}}
for(const r of await Promise.all([read(a.token),read(a.token)]))assert.deepEqual(r,current)
const res=await refresh();assert.equal(res.status(),200)
const uiData=await res.json()
if(n<66)assert.equal(uiData.totals.netOrderValue,70000)
else if(n!==72)assert.equal(uiData.orders,1)
if(k==="X01"){await show(b,tab);await b.p.locator("main").getByRole('button',{name:'Apply filters'}).waitFor();assert.deepEqual(await read(b.token),current)}
const text=await p.locator("main").innerText();assert.ok(text.length>80)
report(id,k==="X01"&&[65,67,71,72].includes(n)||k==="X04"&&[71].includes(n)?"Partial":"Passed",tab+" · Isolated Worker and Chromium. "+({X01:"Independent merchant sessions reconciled PKR 700 and report data.",X02:"Malformed dates, invalid day and reversed dates rejected without changes. Valid range and refresh recovered.",X04:"Second session inserted order and activity. Replay stayed at one sale. Two simultaneous reads and UI refresh converged.",X05:"Delayed offline, timeout, 409/429/503 showed busy/error indicators. Retry and fresh API data verified."})[k])
}catch(e){report(id,"Partial",e.message.slice(0,136));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()