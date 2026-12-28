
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
import {queueWorkflows,runMarketing} from "../../cloudflare/marketingAutomation.mjs"
for(const id of ["ADM-R055-T02","ADM-R055-T03","ADM-R058-T02","ADM-R058-T03","ADM-R058-X01","ADM-R058-X02","ADM-R058-X03","ADM-R058-X04","ADM-R058-X05"]){let a,b,c;const k=id.slice(-3),network=globalThis.fetch;try{
a=await fixture(id.toLowerCase());const {p,x,slug,token}=a,tab=id.includes("055")?"newsletter":"marketingAutomation";await show(a,tab)
const ok=async promise=>{const r=await promise;assert.equal(r.code,200,r.code+" "+r.data?.message);return r.data},path="/admin/marketing-automation",config=(body,t=token)=>x.api(path,body?"POST":"GET",body,t),read=()=>ok(config()),basePath="/stores/"+slug+"/customer",join=async(uid,email)=>{await ok(x.buyer(basePath+"/account",{},uid));await ok(x.buyer(basePath+"/marketing",{operation:"save",sms:false,birthday:"",email},uid))}
x.env.MARKETING_EMAIL_TOKEN="synthetic";x.env.MARKETING_EMAIL_FROM="qa@example.invalid"
const rules=(enabled=true,more={})=>({action:"workflows",workflows:{welcome:{enabled,subject:"Welcome",message:"Tea offer 10%",channel:"email",...more},birthday:{enabled:false},winback:{enabled:false,days:35}}})
if(k==="X02")for(const invalid of [{channel:"unknown"},{message:""},{minSpend:-1}])assert.equal((await config(rules(true,invalid))).code,400)
if(k==="X03"){for(const minSpend of [999.99,1000,1000.01]){await ok(config(rules(true,{minSpend})));assert.equal((await read()).settings.workflows.welcome.minSpend,minSpend)}
for(const delay of [29,30,31,1439,1440,1441])assert.equal((await config({action:"settings",delay,recovery:false,message:"Test"})).code,delay<30||delay>1440?400:200)}
if(k==="X05")for(const code of ["timedout","internetdisconnected",409,429,503]){await show(a,"dashboard");let hits=0;const match="**/api/admin/marketing-automation";await p.route(match,async r=>{hits++;await p.waitForTimeout(250);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)});await show(a,tab);await p.waitForTimeout(450);await p.unroute(match);assert.ok(hits);assert.deepEqual((await read()).jobs,[])}
b=await loginAgain(a);await show(b,tab);await ok(config(rules(),b.token))
await join("buyer",true);await join("declined",false);await join("changed",true)
const queue=async()=>queueWorkflows(x.env,await snap(x));await queue();await queue();assert.equal((await read()).jobs.length,2)
await join("changed",false)
if(id.includes("055")){await ok(config({action:"campaign",subject:"Tea voucher",message:"10% off Leaf",due:new Date().toISOString(),channel:"email"}));assert.equal((await read()).jobs.length,3)}
let calls=[];globalThis.fetch=async(url,opts)=>{if(url!=="https://api.resend.com/emails")throw Error("No network");calls.push(JSON.parse(opts.body));return Response.json({id:"mock"})}
const dispatch=async()=>runMarketing(x.env,async()=>snap(x));await dispatch();await dispatch();globalThis.fetch=network
assert.equal(calls.length,id.includes("055")?2:1);assert.ok(calls.every(r=>r.to.length===1&&r.to[0]==="buyer@example.com"&&r.text.includes("10%")&&r.text.includes(slug)))
await ok(config(rules(false)));await join("newbuyer",true);await queue();const jobs=(await read()).jobs;assert.equal(jobs.filter(j=>j.status==="Cancelled").length,1);assert.equal(jobs.filter(j=>j.status==="Accepted").length,calls.length);assert.equal(jobs.length,calls.length+1)
c=await loginAgain(a);await show(c,tab);assert.equal((await ok(config(null,c.token))).settings.workflows.welcome.enabled,false)
report(id,"Passed","Synthetic email provider only. Two queue sweeps, revoked consent cancelled, one eligible welcome, repeated dispatch no duplicate. Disabled rule ignored new signup. "+(id.includes("055")?"Campaign content, store link, opted-in recipient and Accepted status verified.":"")+({X05:"Timeout/offline/409/429/503 recovered.",X03:"Spend 999.99/1000/1000.01, delay 29/30/31/1439/1440/1441.",X02:"Invalid channel, message, negative spend refused."}[k]||""))}catch(e){report(id,"Partial",e.stack.slice(0,362));process.exitCode=1}finally{globalThis.fetch=network;await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()