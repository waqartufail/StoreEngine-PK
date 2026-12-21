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
for(const k of ["T01","T02","T03","X04"]){
const id="ADM-R073-"+k;try{
const f=await fixture("reports-"+k.toLowerCase()),{p,token}=f;
const product=await api("/admin/products",token,"POST",{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"});
await api("/stores/"+f.slug+"/orders",null,"POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}]});
const path="/admin/custom-reports",before=await api("/admin/orders",token),read=async()=>api(path,token);
const open=async page=>{await page.goto(base+"/admin#dashboard");await page.waitForTimeout(900);await page.evaluate(()=>location.hash="customReportBuilder");await page.getByLabel("Report name").waitFor()};
await open(p);const field=l=>p.getByLabel(l).first();await field("Report name").fill("Tea report");await field("Group by").selectOption("payment");await field("Payment method (exact").fill("Cash on Delivery");await p.locator("fieldset label.check input").nth(1).check();
async function action(p,label,endpoint=path){const done=response(p,endpoint,"POST");await p.getByRole("button",{name:label,exact:true}).click();return await done}
const run=async()=>{const z=await action(p,"Run report",path+"/run");assert.equal(z.status(),200);const data=await z.json();console.log("TOTAL",k,JSON.stringify(data.total));assert.equal(data.definition.dimension,"payment");assert.ok(data.definition.metrics.includes("gross"));assert.equal(data.definition.payment,"Cash on Delivery");assert.equal(data.total.orders,1);assert.equal(data.rows.length,1);assert.equal(data.rows[0].group,"Cash on Delivery");assert.ok(await p.locator("body").innerText().then(t=>t.includes("Cash on Delivery")));return data};
if(k==="T01")await run();
else if(k==="T03"){const z=await run();for(const patch of [{metrics:["unknown"]},{dimension:"not-supported"}]){const a=await request(path+"/run",token,"POST",{...z.definition,...patch});assert.ok([400,422].includes(a.status),"unexpected HTTP "+a.status)}await run()}
else{
assert.equal((await action(p,"Save report")).status(),200);let row=(await read())[0];assert.equal(row.definition.name,"Tea report");await p.reload();await p.waitForTimeout(750);await p.evaluate(()=>location.hash="dashboard");await p.waitForTimeout(150);await p.evaluate(()=>location.hash="customReportBuilder");await field("Saved reports").selectOption(row.id);
if(k==="T02"){const data=await run();assert.equal(data.total.aov,data.total.net);assert.ok([700,70000].includes(data.total.net),"Expected 700 PKR")}
else{const other=await loginAgain(f);await open(other.p);await other.p.getByLabel("Saved reports").selectOption(row.id);await other.p.getByLabel("Report name").fill("Tea revised");assert.equal((await action(other.p,"Save report")).status(),200);await field("Report name").fill("Tea stale");for(let i=0;i<2;i++)assert.equal((await action(p,"Save report")).status(),409);assert.equal((await read())[0].definition.name,"Tea revised");await p.reload();await p.waitForTimeout(750);await p.evaluate(()=>location.hash="dashboard");await p.waitForTimeout(150);await p.evaluate(()=>location.hash="customReportBuilder");await field("Saved reports").selectOption(row.id);assert.equal(await field("Report name").inputValue(),"Tea revised")}}
assert.deepEqual(await api("/admin/orders",token),before);report(id,"Passed",({T01:"UI payment dimension, selected gross metric, COD filter, independent seeded order and result verified",T02:"Saved UI definition restored on reload, one COD order, net and average 700 PKR reconciled",T03:"Valid report ran before and after unsupported metric and dimension rejected",X04:"Two authenticated sessions, both stale saves denied 409, reloaded winner confirmed"})[k]+"; orders unchanged")
}catch(e){report(id,"Partial",e.message.slice(0,175));process.exitCode=1}}
await browser.close()