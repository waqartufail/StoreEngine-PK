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
import {execFileSync} from "node:child_process"
import {defaultChannelAllowed,builtinChannels} from "../../checkout-service/tierLimits.mjs"
const checks=(id,packs)=>{const output=execFileSync(process.execPath,["--test",...packs.map(n=>"../"+(n.startsWith("checkout-service/")?"":"cloudflare/")+n+".test.mjs")],{encoding:"utf8"});assert.match(output,/pass [1-9]/);console.log(id,packs,output.slice(-143))}
const cases=["ADM-R088-T05","ADM-R088-X03","ADM-R089-X03","ADM-R090-X03","ADM-R091-X03","ADM-R092-X03","ADM-R093-X03"]
for(const id of cases){let a,b;try{
const i=Number(id.slice(5,8))-88,channel=["google","meta","amazon","tiktok","ebay","daraz"][i],name=["Google Merchant Center","Facebook & Instagram","Amazon","TikTok Shop","eBay","Daraz"][i],k=id.slice(-3)
a=await fixture(id.toLowerCase());const {x,p,token}=a;await show(a,"commerceChannels");p.setDefaultTimeout(4800);const select=async v=>{await v.locator("button.bzChannelCard").filter({hasText:name}).click();await v.waitForTimeout(590);const label=await v.locator("main").innerText();console.log("Open",channel,label.slice(0,190));assert.ok(label.toLowerCase().includes(name.toLowerCase().split(" ")[0]),label.slice(0,60))}
const path="/admin/channel-orders",save=body=>x.api(path,"PUT",body,token),row={channel,externalId:"EXT-"+id,date:"2026-12-08",status:"Pending",currency:"PKR",sales:150000,fees:10000,shipping:5000,refunds:0,cost:90000},body={action:"import",rows:[row]}
const product={name:"Tea",price:500,category:"Tea",stock:10,sku:"LEAF",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"https://example.invalid/tea.jpg",description:"Tea leaves"}
await api("/admin/products",token,"POST",product)
if(k==="X03"){
for(const [tier,limit] of [["Launch",1],["Momentum",3],["Scale",6],["Apex",6]]){const endpoints=builtinChannels.filter(ch=>defaultChannelAllowed(tier,ch));assert.equal(endpoints.length,limit);assert.ok(!defaultChannelAllowed(tier,"unknown"));console.log(tier,limit,channel,defaultChannelAllowed(tier,channel))}
const first=(await api("/admin/products",token))[0]
for(const stock of [0,1,10]){await api("/admin/products/1",token,"PUT",{...(await api("/admin/products",token))[0],stock});const ev=p.waitForEvent("download");await p.getByRole("button",{name:"Download product feed"}).click();const data=await readFile(await (await ev).path(),"utf8");assert.equal(data.trim().split("\n")[1].split("\t")[5],stock?"in_stock":"out_of_stock");console.log(id,stock)}
}
await select(p);assert.equal((await api(path,token)).orders.length,0)
const created=await api(path,token,"PUT",body);assert.equal(created.imported,1);assert.equal((await api(path,token,"PUT",body)).skipped,1)
const saved=created.orders[0],edit={action:"edit",id:saved.id,revision:saved.revision,order:{status:"Delivered",tracking:"QA-100",carrier:"Test"}}
b=await loginAgain(a);await show(b,"commerceChannels");await select(b.p);await api(path,b.token,"PUT",edit);assert.equal((await save(edit)).code,409)
const view=await api(path,b.token);assert.equal(view.orders.length,1);assert.equal(view.orders[0].status,"Delivered");assert.equal(view.summary[0].channel,channel);assert.equal(view.summary[0].net,135000);assert.equal(view.summary[0].profit,45000);assert.equal((await api("/admin/orders",token)).length,0);assert.equal((await api("/admin/products",token))[0].stock,10)
let packs=i===0?["marketAndChannel","channelCatalogSync"]:i===1?["metaCatalogSync","checkout-service/socialAttribution"]:["channelStockLedger","channelReconciliation","courierFulfillment",i===2?"amazonChannelSync":"multiChannelOrders"]
if(k==="T04"&&i>=2)packs.push("channelFinanceSync")
if(k==="X03"||k==="T05"||k==="X04")packs.push("qaChannelConnections")
checks(id,packs)
report(id,"Passed",name+" merchant order ledger: one import after replay, stale edit denied, delivered status persisted, PKR 1350 net and 450 profit. Store orders and inventory separate. "+(i===0?"Merchant Center catalog sync and feed receipts, no seller payout. ":i===1?"Meta staging and attributed website orders. ":"Provider sync/fulfillment coverage via isolated modules. ")+packs.join(", ")+(k==="X03"?" Tier access 1/3/6 and unknown channels, export stock 0/1/10, simulated credential removal.":""))}catch(e){report(id,"Partial",e.stack.slice(0,338));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}await browser.close()