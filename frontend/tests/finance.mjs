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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan:"Apex",slug,...shop});bySlug.set(slug,x);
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
const item={productId:1,productName:"Tea",quantity:3,unitPrice:100,listPrice:100};
const order={id:1,createdAt:"2026-11-30T19:00:00Z",status:"Delivered",isCod:true,total:300,subtotal:300,items:[item],phone:"03001234567",requestId:crypto.randomUUID()};
 const shop={orders:[{...order,returns:[{line:0,status:"Received",quantity:1,restocked:true},{line:0,status:"Requested",quantity:1}],refunds:[{amount:100}]},{...order,id:2,status:'Cancelled'},{...order,id:3,items:[{...item,productId:2,productName:'Apple',quantity:2}],total:200,subtotal:200,createdAt:"2026-12-31T18:59:59Z"},{...order,id:4,createdAt:"2026-12-31T19:00:00Z"}],reportCosts:{1:[12000]}};
for(const [num,tab] of [[64,'salesReports'],[65,'profitLoss'],[66,'productPerformance'],[69,'averageOrderValue']]){
const id="ADM-R0"+num+"-T01";try{
const f=await fixture('data'+num),{p,token}=f;
await p.waitForTimeout(900);await p.evaluate(x=>location.hash=x,tab);
const panel=p.locator('.bzAnalyticsWorkspace').first();await panel.getByLabel("From",{exact:true}).fill('2026-12-01');await panel.getByLabel("To",{exact:true}).fill(num<=65?'2026-12-01':'2026-12-31');
if(num===64)await panel.getByLabel('Order status').selectOption('Delivered');
const get=async()=>{const done=p.waitForResponse(r=>r.url().includes(num<=65?"financial-reports?":"performance-reports?")&&r.url().includes('from=2026-12-01'));await panel.getByText('Apply filters').first().click();const r=await done;assert.ok(r.ok());return r.json()};
const d=await get(),t=d.totals;console.log("DATA",num,JSON.stringify(t||[d.orders,d.aov,d.products]).slice(0,500));
await p.waitForTimeout(350);assert.match(await panel.innerText(),/200|120|Tea/);
if(num===64){assert.equal(t.orders,1);assert.equal(t.netOrderValue,20000);assert.equal(t.refunds,10000);await panel.getByLabel('Order status').selectOption('Cancelled');assert.equal((await get()).totals.cancelled,1)}
if(num===65){assert.equal(t.netExTax,20000);assert.equal(t.refunds,10000);assert.equal(t.cogs,12000*2/3);assert.equal(t.estimatedProfit,12000);assert.equal(t.expenseTotal,0)}
if(num===66){for(const opt of ['units','value']){await panel.getByLabel('Sort by').selectOption(opt);const rows=await panel.locator('tbody tr').allInnerTexts();assert.match(rows[0],/Apple/);assert.match(rows[1],/Tea/)}assert.equal(d.products[1].units,2);assert.equal(d.products[0].units,2)}
if(num===69){assert.equal(d.orders,2);assert.equal(d.aov,(30000-10000+20000)/2)}
report(id,"Passed",["Date boundary and status filters, one delivered, one cancelled, 300 PKR less 100 refund","200 PKR net less 80 cost after one restock, zero expenses, 120 profit","Units and revenue sorting, received return vs requested return, tie order Apple then Tea","Two eligible orders, 400 PKR net, average 200 PKR, excluded cancellation and next month"][num===69?3:num-64]+" · Browser and Worker")
}catch(e){report(id,"Partial",e.message.slice(0,145));process.exitCode=1}}
await browser.close()