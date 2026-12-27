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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan,slug,...seedCase});bySlug.set(slug,x);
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

let seedCase={}
for(const k of ["T01","X01","X02","X04","C03","X05"]){
let a,b;const id="E2E-R007-"+k
try{
for(const mode of ["Expired","Active","Trial","Pending","Cancelled"]){
const contract=["Pending","Cancelled"].includes(mode),expiresAt=new Date(Date.now()+(mode==="Expired"?-1:1)*3600000).toISOString()
seedCase={expiresAt,tierTrialActive:mode==="Trial",...(contract?{subscriptionRenewal:{requested:mode==="Pending",contract:{status:mode,plan:"Launch",providerName:"Safepay",amount:100000,currency:"PKR",cycle:1,subscriptionId:"test-sub",interval:"MONTH"}}}:{})}
a=await fixture(id.toLowerCase()+mode.toLowerCase(),"Launch");const {x,p,token}=a;p.setDefaultTimeout(4500);const path="/admin/subscription-renewal",read=t=>api(path,t),panel=p.locator('[aria-label="Existing recurring agreement"]')
async function open(f){await f.p.waitForTimeout(950);await f.p.evaluate(()=>location.hash="plans");await f.p.waitForTimeout(650);await f.p.locator(".bzPlanComparison").waitFor()}
await open(a);const first=await read(token);assert.equal(first.status,contract?mode:"Off");assert.equal(first.options.length,0)
const body=await p.locator("body").innerText();if(mode==="Expired")assert.match(body,/Expired/i);if(mode==="Trial")assert.match(body,/Free trial/i);if(mode==="Active")assert.match(body,/Already active/i)
assert.equal(await panel.count(),mode==="Pending"?1:0)
if(mode==="Pending"){assert.match(await panel.innerText(),/Pending/)
if(k==="X05"||k==="C03"){for(const code of k==="C03"?[503]:["timedout","internetdisconnected",409,429,503]){let hit=0;await p.route("**/api"+path,async r=>{hit++;await p.waitForTimeout(250);return typeof code==="number"?r.fulfill({status:code,json:{message:"QA rejected"}}):r.abort(code)},{times:1});const refresh=panel.getByText("Refresh renewal status");await refresh.click();await p.waitForTimeout(650);assert.equal(hit,1);assert.match(await panel.innerText(),/Pending/);const res=response(p,path,"GET");await refresh.click();assert.equal((await res).status(),200);assert.deepEqual(await read(token),first)}await p.reload();await open(a);assert.match(await panel.innerText(),/Pending/)}}
b=await loginAgain(a);await open(b);assert.deepEqual(await read(b.token),first);const plans=await api("/admin/plans",b.token);assert.equal(plans.currentPlan.name,"Launch");assert.equal(plans.currentPlan.expiresAt,expiresAt)
if(k==="X02"&&mode==="Active"){for(const bad of [{},{requested:"yes"},{action:"start",confirm:true,providerId:"unknown",fee:-1,plan:"Nope"}])assert.ok([400,403,409,422].includes((await x.api(path,"PUT",bad,token)).code));assert.deepEqual(await read(token),first);assert.ok((await api(path,token,"PUT",{requested:true})).requested)}
if(k==="X04"&&mode==="Active"){await api(path,b.token,"PUT",{requested:true});for(const entry of await Promise.all([read(token),read(token)]))assert.equal(entry.requested,true);await p.reload();await open(a);assert.equal((await read(token)).requested,true)}
assert.equal((await api("/admin/subscription-payments",token)).length,0);console.log(id,mode,"OK");await p.close();await b.p.close()}
report(id,"Passed","Expired, active, trial, pending and cancelled checked via fresh sessions, Plans and renewal API, no charges. QA recurring mappings unavailable. "+({X02:"Invalid requests denied, valid preference persisted.",X04:"Session B preference visible in repeated reads and reload.",C03:"503, retry and reload recovered.",X05:"Delayed timeout/offline and 409/429/503 renewal reads retried."}[k]||""))}
catch(e){report(id,"Partial",e.stack.slice(0,245));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()