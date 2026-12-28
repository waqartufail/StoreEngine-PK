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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan,slug,...(trial?{plan:null,expiresAt:null,tierTrialUsed:false,planSelectionRequired:true}:{})});bySlug.set(slug,x);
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

import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)

let trial
for(const mode of ["trial","monthly"]){trial=mode==="trial";let a,b,c,v;const orig=Date.now;const id="EXP-"+mode
try{
a=await fixture("expiry-"+mode,"Momentum");const {x,slug}=a
const auth=async()=>{const f=await loginAgain(a);await f.p.waitForTimeout(1350);return f}
const price=await x.api("/owner/plans","PUT",{action:"Edit",name:"Launch",fee:1000,days:30,freeDays:7},x.executive);assert.equal(price.code,200)
const start=orig()
const act=trial?await x.api("/admin/start-tier-trial","POST",{name:"Launch"},a.token):await x.update("Set plan","Launch")
assert.ok([200,204].includes(act.code),"activation "+act.code);const cur=await x.current();const duration=(Date.parse(cur.expiresAt)-start)/86400000;console.log(id,"days",duration);assert.ok(Math.abs(duration-(trial?7:30))<.01)
b=await auth();const {p,token}=b;await show(b,"orders")
await api("/admin/products",token,"POST",{name:"QA Leaf",price:500,category:"Tea",stock:6,sku:"LEAF",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const t=orig()+600;await raceTransaction(x.db,true,d=>{d.stores.find(s=>s.id===1).expiresAt=new Date(t).toISOString()},{id:1})
const get=(path,tok=token)=>x.api(path,"GET",undefined,tok)
const pub="/stores/"+slug
const checks=[]
for(const delta of [-1,0,1]){
Date.now=()=>t+delta;const settings=await get("/admin/settings"),orders=await get("/admin/orders"),store=await x.api(pub),access=await get("/admin/access")
const res={delta,settings:settings.code,renewalOnly:!!settings.data?.renewalOnly,orders:orders.code,publicStore:store.code,access:access.data?.renewalOnly,publicMessage:store.data?.message,orderMessage:orders.data?.message}
console.log("PROBE",mode,JSON.stringify(res));checks.push(res)}
Date.now=orig
await p.waitForTimeout(900)
const wait=p.waitForResponse(r=>r.url().endsWith("/api/admin/access"),{timeout:38000}).catch(()=>null);await p.evaluate(()=>window.dispatchEvent(new Event("focus")))
c=await auth();const text=await c.p.locator("main").first().innerText();console.log("FRESH",mode,JSON.stringify(text.slice(0,650)))
const snap=await c.p.screenshot({type:"jpeg",quality:73});const enc=snap.toString("base64");for(let i=0;i<enc.length;i+=4500)console.log("SCREEN_"+mode+" "+enc.slice(i,i+4500))
const plan=await get("/admin/plans",c.token),repeat=await x.api("/admin/start-tier-trial","POST",{name:"Launch"},c.token)
const post=await x.api(pub+"/orders","POST",{customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}]})
v=await browser.newPage();await wire(v,x,null);await v.goto(base+"/store/"+slug);await v.waitForTimeout(830);const guest=await v.locator("body").innerText()
console.log("GUEST",mode,JSON.stringify(guest.slice(0,165)),JSON.stringify({repeat:repeat.code,post:post.code,trialEligible:plan.data.trialEligible,active:plan.data.currentPlan?.trialActive}))
await wait;await p.waitForTimeout(600);const heading=await p.locator("main h1").first().innerText();console.log("EXISTING",mode,heading)
assert.ok(checks[0].orders===200&&checks[0].publicStore===200);for(const q of checks.slice(1)){assert.ok(q.renewalOnly&&q.orders>=400&&q.publicStore>=400)}assert.ok(post.code>=400&&repeat.code>=400);assert.match(text,/Renew your plan/);assert.equal(heading,"Renew your plan");assert.ok(!plan.data.trialEligible);assert.ok(!guest.includes("QA Leaf"));assert.equal((await get("/admin/orders",c.token)).code>=400,true)
const activated=await x.update("Set plan","Launch");assert.ok([200,204].includes(activated.code));const restored=await auth();assert.equal((await get("/admin/orders",restored.token)).data.length,0);assert.equal((await get("/admin/products",restored.token)).data[0].stock,6);assert.equal((await x.api(pub)).code,200);await restored.p.close()
report(id,"Passed","Fresh login, open session, expiry -1/0/+1 ms and reactivation verified.")}
catch(e){report(id,"Partial",e.stack.slice(0,220));process.exitCode=1}finally{Date.now=orig;for(const q of [a?.p,b?.p,c?.p,v])await q?.close()}}
await browser.close()