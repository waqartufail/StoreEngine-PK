
import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)

const snap=x=>raceTransaction(x.db,false,d=>d.stores.find(s=>s.id===1),{id:1})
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
import {runMarketing} from "../../cloudflare/marketingAutomation.mjs"
for(const k of ["T02","T03","X01","X02","X03","X04","X05"]){const id="ADM-R057-"+k;let a,b,c;const network=globalThis.fetch,RealDate=Date;try{
a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;await show(a,"abandoned")
const ok=async promise=>{const r=await promise;assert.equal(r.code,200,r.code+" "+r.data?.message);return r.data},shop="/stores/"+slug,requestId=crypto.randomUUID(),items=[{productId:1,quantity:1}],phone="+12025550123",data={id:requestId,items,consent:true,smsConsent:true,phone},save=more=>x.api(shop+"/abandoned","POST",{...data,...more}),read=(t=token)=>ok(x.api("/admin/abandoned","GET",undefined,t))
x.env.MARKETING_SMS_TOKEN="synthetic";x.env.MARKETING_SMS_FROM="QA"
await api("/admin/products",token,"POST",{name:"Tea",price:500,category:"Tea",stock:12,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
await ok(x.api("/admin/marketing-automation","POST",{action:"settings",recovery:true,message:"Tea checkout",delay:30},token))
if(k==="X02")for(const invalid of [{consent:false},{phone:""},{id:"unknown"},{items:[]},{items:[{productId:2,quantity:1}]}])assert.equal((await save(invalid)).code,400)
if(k==="X05")for(const code of ["timedout","internetdisconnected",409,429,503]){await p.route("**/api"+shop+"/abandoned",async r=>{await p.waitForTimeout(280);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({shop,data})=>{try{return !(await fetch("/api"+shop+"/abandoned",{method:"POST",body:JSON.stringify(data)})).ok}catch{return true}},{shop,data}));assert.ok(!(await snap(x)).abandonedCheckouts?.length)}
b=await loginAgain(a);await show(b,"abandoned");assert.ok((await ok(save())).saved);assert.ok((await ok(save())).saved);assert.deepEqual(await read(),[])
const record=(await snap(x)).abandonedCheckouts[0],start=Date.parse(record.updatedAt);let now=start
globalThis.Date=class extends RealDate{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
for(const ms of [1799999,1800000,1800001,2591999999,2592000000,2592000001]){now=start+1000;const shift=age=>raceTransaction(x.db,true,d=>{d.stores.find(s=>s.id===1).abandonedCheckouts[0].updatedAt=new Date(now-age).toISOString();return {ok:true}},{id:1});await shift(ms);const rows=await read();await shift(1000);console.log(id,ms,rows.length);assert.equal(rows.length,ms<1800000||ms>=2592000000?0:1)}
now=start+1860000;let deliveries=[];globalThis.fetch=async(url,opts)=>{if(url!=="https://api.vonage.com/v1/messages")throw Error("No network");deliveries.push(JSON.parse(opts.body));return Response.json({id:"mock"})};for(let i=0;i<2;i++)await runMarketing(x.env,async()=>snap(x));globalThis.fetch=network;assert.equal(deliveries.length,1);assert.ok(deliveries[0].text.includes("Tea checkout"));const accepted=await x.db.prepare("SELECT id FROM report_recovery_acceptance WHERE store_id=?").bind("1").all();assert.deepEqual(accepted.results.map(r=>r.id),["recovery:1:"+requestId])
const buy=()=>ok(x.api(shop+"/orders","POST",{customerName:"Test buyer",address:"Tea street",city:"Lahore",phone,items,requestId,paymentMethod:"Cash on Delivery",expectedTotal:700}));const o=await buy();assert.equal((await buy()).id,o.id);assert.equal((await ok(save())).saved,false);assert.deepEqual(await read(b.token),[]);globalThis.Date=RealDate;c=await loginAgain(a);await show(c,"abandoned");const orders=await api("/admin/orders",c.token);assert.equal(orders.length,1);assert.equal(orders[0].requestId,requestId);assert.equal((await api("/admin/products",c.token))[0].stock,11)
report(id,"Passed","30-minute and 30-day boundaries +/-1ms. Opt-in and duplicate saves, simulated SMS accepted once, matching recovery ID and one COD order after replay. Recovered checkout absent in fresh merchant account. "+({X02:"Invalid identifier, consent, bag and phone refused.",X05:"Offline, timeout, 409/429/503 then retry."}[k]||""))}catch(e){report(id,"Partial",e.stack.slice(0,374));process.exitCode=1}finally{globalThis.Date=RealDate;globalThis.fetch=network;await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()