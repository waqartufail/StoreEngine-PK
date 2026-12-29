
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
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,tab==="dashboard"?"Admin dashboard":tab==="domainPayment"?"Domain Configuration":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";
for(const id of ["WEB-R002-T02"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"domainConfig");
const path="/admin/custom-domains",op="/owner/custom-domains",exe=id.startsWith("EXE"),own=(body,t=x.executive)=>x.api(op,"PUT",body,t),get=(t=active)=>api(path,t),put=(body,t=active)=>x.api(path,"PUT",body,t),route=async host=>(await x.api("/domain-route?host="+host,"GET")).data
let active=token
dbs.set(x.executive,x);Object.assign(x.env,{CUSTOM_DOMAIN_ACCOUNT_ID:"account",CUSTOM_DOMAIN_TOKEN:"simulated"})
const open=async()=>{const v=await browser.newPage(),t=(await ok(x.login("exec","owner"))).token;dbs.set(t,x);await wire(v,x,t);await v.goto(base+"/owner");await v.getByText("Custom domains",{exact:true}).first().click();return {p:v,t}}
if(exe)b=await open()
const first=await api(op,x.executive);const price={action:"Price",expectedFee:first.fee,fee:1000}
if(k==="X05"||k==="C03")await faults(op,"PUT",price)
if(id==="EXE-R007-X03"){for(const fee of [0,-1,10000000.01,0.001])assert.equal((await own({action:"Price",fee})).code,400);for(const fee of [.01,9999999.99,10000000])await ok(own({action:"Price",fee}));price.expectedFee=10000000}
if(exe)c=await open();await ok(own(price,c?.t));for(let i=0;i<2;i++)assert.equal((await own(price)).code,409);await c?.p.close()
assert.ok([401,403].includes((await own(price,token)).code))
const tier=async(plan,free)=>{await ok(x.update("Set plan",plan));await c?.p.close();c=await loginAgain(a);active=c.token;const q=await get();assert.equal(q.fee,free?0:1000);return q}
assert.equal((await get()).fee,0);await tier("Scale",true);await tier("Momentum",false);await tier("Launch",false);await show(c,"domainPayment");console.log("DOMAIN", (await c.p.locator("main").innerText()).slice(0,250))
await raceTransaction(x.db,true,d=>{d.planPaymentMethods=[{kind:"bank",enabled:true,label:"Bank transfer",accountName:"Test",accountNumber:"123456"}];return true},{id:1})
const purchase={action:"Purchase",fee:1000,paymentMethod:"bank",paymentReference:"qa-"+id}
assert.equal((await put({...purchase,fee:999})).code,409);if(k==="X05")await faults(path,"PUT",purchase)
await ok(put(purchase));assert.equal((await put(purchase)).code,409)
const license=(await get()).license,approve={action:"Approve",requestId:license.requestId,shopId:1};assert.equal(license.status,"Pending");assert.equal((await own(approve)).code,400);await ok(own({...approve,confirmPayment:true}))
assert.equal((await get()).license.status,"Approved");await c.p.close();c=await loginAgain(a);await show(c,"domainConfig")
await b?.p.close();b=await loginAgain(a);await show(b,"domainConfig")
const firstHost="first.example.com",secondHost="next.example.com",configure={action:"Configure",hostname:firstHost}
assert.ok((await put({...configure,hostname:"invalid"})).code>=400)
if(k==="X05")await faults(path,"PUT",configure)
await ok(put(configure,b.token));assert.ok(!(await ok(x.api(path,'GET',undefined,(await ok(x.login('b'))).token))).domain);for(let j=0;j<2;j++)assert.equal((await put(configure)).code,409)
const activateHost=async()=>{const d=(await get()).domain,check={action:"Check",shopId:1,requestId:d.requestId},act={...check,action:"Activate"};const original=globalThis.fetch;let ready=false
try{globalThis.fetch=async url=>{const u=new URL(url);if(u.hostname==="cloudflare-dns.com")return Response.json({Answer:[u.searchParams.get("type")==="TXT"?{type:16,data:d.verificationToken}:{type:5,data:new URL(base).hostname}]});assert.equal(u.hostname,"api.cloudflare.com");return Response.json({success:true,result:{id:"cloud-id",name:d.hostname,status:ready?"active":"pending"}})}
assert.equal((await own(check)).code,409);ready=true;assert.equal((await own(act)).code,409);await ok(own(check));await ok(own(act))}finally{globalThis.fetch=original}
assert.equal((await get()).domain.status,"Active");const r=await route(d.hostname);assert.equal(r?.primary,d.hostname);assert.equal(r.slug,slug);return d}
assert.ok(!(await route(firstHost))?.slug);const old=await activateHost();await ok(put({action:"UpdateHostname",requestId:old.requestId,hostname:secondHost}));await activateHost();const redirected=await route(firstHost);assert.ok(redirected.redirect);assert.equal(redirected.primary,secondHost);assert.ok(!(await route("unknown.example.com"))?.slug)
await tier("Apex",true);const again=await tier("Launch",false);assert.equal(again.license.status,"Approved");assert.equal((await route(secondHost)).slug,slug);await tier("Scale",true);assert.equal((await route(secondHost)).slug,slug);assert.equal((await x.api("/stores/"+slug)).code,200)
await ok(own({action:"ConfirmCleanup",shopId:1,requestId:old.requestId,confirmCleanup:true}));assert.ok(!(await route(firstHost))?.slug)
const custom="https://"+secondHost;const v=await browser.newPage();await wire(v,x,null);await v.goto(base+"/store/"+slug);await v.locator(".bzAdvancedHeader").waitFor();const brand=await v.locator(".bzAdvancedHeader").innerText();await v.route(custom+"/**",async r=>{const u=new URL(r.request().url());if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:(await readFile("public/store-template.html","utf8")).replace('{"apiOrigin":"","slug":""}',()=>JSON.stringify({apiOrigin:custom,slug,customDomain:true}))});if(u.pathname.startsWith("/api/")){const result=await x.api(u.pathname.slice(4));return r.fulfill({status:result.code,json:result.data})}return r.abort()});await v.goto(custom);await v.waitForTimeout(720);console.log("DIRECT",(await v.locator("body").innerText()).slice(0,180));const t=await v.locator("body").innerText();assert.ok(brand.includes("QA02 Alpha")&&t.includes("QA02 Alpha")&&t.includes("Bag")&&!t.includes("QA02 Beta"));assert.equal(new URL(v.url()).host,secondHost);await v.close()
report(id,"Passed","Both origins rendered matching store identity with simulated custom host bootstrap. Isolated QA domain workflow with simulated bank confirmation, DNS and Pages certificates. Paid Launch/Momentum, included Scale/Apex. Stale fee, repeat purchase, unverified activation denied. Migration redirect and retired cleanup, paid downgrade and default route verified.")
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()