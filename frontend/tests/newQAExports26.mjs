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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan,slug,orders:seededOrders,reportCosts:{1:[5000]}});bySlug.set(slug,x);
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

import {performanceReport} from "../../cloudflare/performanceAnalytics.mjs"
import {acquisitionRecoveryReport} from "../../cloudflare/acquisitionRecovery.mjs"
const tabs=["","dashboard","plans","launchStudioAI","launchStudio","launchStudioJourney","products","details","warehouses","commerceChannels","orders","manualOrders","fraud","pos","customers","support","wholesale","headerDesigner","designer","journey","customerAuth","menu","store","businessTemplates","hero","collections","featured","collectionDesigner","wishlistDesigner","productDiscovery","siteAppearance","sectionAnimations","designSchedule","mobileTesting","catalog","story","footer","languages","storeSeo","productSeo","categorySeo","collectionSeo","technicalSeo","redirectSeo","robotsSeo","analyticsSeo","tagManager","keywordTracking","bulkSeo","searchConsole","performanceSeo","healthSeo","blogSeo","promotions","campaigns","newsletter","campaignReport","abandoned","marketingAutomation","growthRewards","giftCards","shipping","markets","payments","salesReports","profitLoss","productPerformance","acquisitionReports","conversionReports","averageOrderValue","trafficSources","abandonedReports","returningCustomers","customReportBuilder","traffic","cookieConsent","domainPayment","domainConfig","appMarketplace","developerCenter","publicApi","webhooks","aiCenter","publish","profile","staffAccess","platformSupport","mobileApp"]
const seededOrders=["2026-11-30T18:59:59Z","2026-11-30T19:00:00Z","2026-12-31T18:59:59Z","2026-12-31T19:00:00Z"].map((createdAt,i)=>({id:i+1,createdAt,phone:i===2?"03001234568":"03001234567",requestId:crypto.randomUUID(),status:"Delivered",isCod:true,subtotal:300,total:300,items:[{productId:1,productName:"Leaf",quantity:3,unitPrice:100,listPrice:100}],refunds:i===2?[{amount:100}]:[]}))
seededOrders.push({...seededOrders[1],id:5,status:"Cancelled",total:1200,requestId:crypto.randomUUID()})
for(const id of ["ADM-R064-T02","ADM-R066-T02","ADM-R071-T02","ADM-R071-X01","ADM-R071-X03","ADM-R071-X04","ADM-R073-X01","ADM-R073-X03","ADM-R073-X05"]){
let f,b;try{
const n=+id.slice(5,8),k=id.slice(-3),tab=tabs[n],path=n<66?"financial-reports":n===72?"retention-report":n===71?"acquisition-recovery":"performance-reports"
f=await fixture(id.toLowerCase());const p=f.p,{db,a}=f.x
await performanceReport(db,a,new URLSearchParams());await acquisitionRecoveryReport(db,a,new URLSearchParams())
for(const [i,source] of ["Direct","Organic search","Referral","Paid"].entries()){
const date=i<2?"2026-12-01":"2026-12-31"
await db.prepare("INSERT INTO analytics_sessions(store_id,day,session,source,flags) VALUES(1,?,?,?,?)").bind(date,crypto.randomUUID(),source,[15,7,3,1][i]).run()
const at=i===0?Date.parse("2026-11-30T19:00:00Z"):i===3?Date.parse("2026-12-31T18:59:59Z"):Date.parse(date+"T00:00:00Z")
await db.prepare("INSERT INTO report_carts(store_id,id,source,campaign,stage,value,firstAt,lastAt,abandonedAt) VALUES(1,?,?,?,?,?,?,?,?)").bind(n===67&&i===3?seededOrders[2].requestId:crypto.randomUUID(),source,"","cleared",30000,at,at,at+1800000).run()
}

if(n===73){
await show(f,tab)
const main=p.locator('main').first(),button=main.getByRole("button",{name:"Run report",exact:true})
await main.getByLabel("Report name").fill("Month end")
const form={name:"Month end",dimension:"day",metrics:["orders","net"],dataSource:"orders"}
const run=(from,to)=>request("/admin/custom-reports/run",f.token,"POST",{...form,from,to})
if(k==="X03"){
for(const [from,to,amount] of [["2026-11-25","2026-11-25",0],["2026-12-01","2026-12-01",1],["2026-12-01","2026-12-31",2],["2026-12-31","2026-12-01",-1]]){
const r=await run(from,to);console.log("BOUND",id,r.status,amount)
if(amount<0)assert.equal(r.status,400);else{assert.equal(r.status,200);assert.equal((await r.json()).total.orders,amount)}}}
const dates=main.locator("input[type=date]");await dates.first().fill("2026-12-01");await dates.nth(1).fill("2026-12-31")
if(k==="X05")for(const code of ["timedout","internetdisconnected",409,429,503]){await p.route("**/api/admin/custom-reports/run",async r=>{await new Promise(f=>setTimeout(f,420));return typeof code==="string"?r.abort(code):r.fulfill({status:code,json:{message:"Rejected"}})},{times:1});await button.click();await p.waitForTimeout(100);assert.ok(await button.isDisabled());await p.waitForTimeout(650);assert.ok(await button.isEnabled());assert.ok(await main.locator(".feedback:visible,[role=alert]:visible").count())}
const pending=response(p,"/admin/custom-reports/run");await button.click();const out=await (await pending).json();assert.equal(out.total.orders,2);assert.equal(out.total.net,50000)
if(k==="X01"){const waited=response(p,"/admin/custom-reports");await main.getByRole("button",{name:"Save report"}).click();assert.equal((await waited).status(),200);b=await loginAgain(f);await show(b,tab);const saved=await api("/admin/custom-reports",b.token);assert.equal(saved[0].definition.name,"Month end");assert.deepEqual(saved[0].definition.metrics,["orders","net","aov"])}
report(id,"Passed","Custom report UI, December 2026, 2 eligible orders net PKR 500. "+({X01:"Day dimension and metrics persisted in second session.",X03:"Same day, reversed period, empty/1/2 orders and PKT rollover verified.",X05:"Timeout, offline, 409, 429 and 503 busy state, visible alert and successful retry."})[k]);continue
}
const url=(from,to)=>"/admin/"+path+"?from="+from+"&to="+to
const read=(from,to,t=f.token)=>api(url(from,to),t)
const none=await read('2026-11-27','2026-11-27'),day=await read('2026-12-01','2026-12-01'),all=await read("2026-12-01","2026-12-31")
assert.equal((await request(url("2026-12-31","2026-12-01"),f.token)).status,400)
const count=r=>n<66?r.totals.orders:n===72?r.customers:n===71?r.carts.tracked:r.orders
assert.deepEqual([none,day,all].map(count),n===71?[0,2,4]:[0,1,2])
if(n<66){assert.equal(all.currency,'PKR');assert.equal(all.totals.netOrderValue,50000);assert.equal(all.totals.cancelled,1);assert.equal(all.totals.grossProfit,null)}
else if(n===72){assert.equal(all.returningCustomers,1);assert.equal(all.newCustomers,1);assert.equal(all.returningRate,0.5);assert.equal(none.returningRate,null)}
else if(n!==71){assert.equal(none.aov,null);assert.equal(all.aov,25000);assert.equal(all.products[0].units,6);assert.equal(all.acquisition[0].newCustomers,1);assert.equal(none.funnel.visits,0);assert.deepEqual(all.funnel,{visits:4,carts:3,checkouts:2,purchases:1});assert.equal(all.traffic.length,4)}
await show(f,tab)
const apply=async page=>{
const main=page.locator("main").first();const dates=main.locator("input[type=date]");await dates.nth(0).fill("2026-12-01");await dates.nth(1).fill("2026-12-31")
const wait=page.waitForResponse(r=>new URL(r.url()).pathname==="/api/admin/"+path)
await main.getByRole("button",{name:"Apply filters"}).click();const res=await wait;assert.equal(res.status(),200);assert.equal(count(await res.json()),count(all));await page.waitForTimeout(250);return main}
const main=await apply(p)

if(n===71){assert.equal(all.carts.cleared,4);assert.equal(all.carts.converted,0);assert.equal(all.carts.abandonmentRate,1)
if(k==="X04"){b=await loginAgain(f);await show(b,tab);const at=Date.parse("2026-12-03T00:00:00Z");await db.prepare("INSERT INTO report_carts(store_id,id,source,campaign,stage,value,firstAt,lastAt,abandonedAt) VALUES(1,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),"Paid","","cleared",30000,at,at,at+1800000).run();const data=await Promise.all([read("2026-12-01","2026-12-31",b.token),read("2026-12-01","2026-12-31"),read("2026-12-01","2026-12-31")]);assert.ok(data.every(r=>r.carts.cleared===5));all.carts.tracked=5;await apply(p)}
if(k==="X01"){b=await loginAgain(f);await show(b,tab);await apply(b.p);assert.deepEqual(await read("2026-12-01","2026-12-31",b.token),all)}}
if(k==="T02"){
const d=p.waitForEvent("download");await main.getByRole("button",{name:"Export CSV"}).click();const file=await d;const csv=await readFile(await file.path(),"utf8")
assert.match(csv,/2026-12-01/);assert.match(csv,/2026-12-31/);assert.match(csv,n===64?/500/:n===66?/Leaf/:/Cleared/i)
if(n===64){const pop=p.waitForEvent("popup");await main.getByRole("button",{name:"Export PDF"}).click();const pdf=await pop;await pdf.waitForTimeout(350);const rows=await pdf.locator('table tr').evaluateAll(rs=>rs.map(r=>Array.from(r.cells).map(c=>c.innerText)));assert.ok(rows.length>5)
for(const row of rows)assert.ok(csv.includes(row.map(t=>'"'+t.replaceAll('"','""')+'"').join(',')),JSON.stringify(row).slice(0,90))
const bytes=await pdf.pdf();assert.equal(bytes.subarray(0,4).toString(),"%PDF");await pdf.close()}
}
report(id,"Passed",tab+" independent December window, two eligible orders, four cleared carts. "+({T02:n===64?"Compared all PDF table rows against CSV and generated PDF.":"Verified CSV data and date filters.",X03:"No rows, one day, full month, midnight and reverse range verified.",X01:"Fresh context and API matched initial expected counts.",X04:"Additional cart committed between session reads and three reads converged."})[k])
}catch(e){report(id,"Partial",e.message.slice(0,136));process.exitCode=1}finally{await f?.p.close();await b?.p.close()}}
await browser.close()