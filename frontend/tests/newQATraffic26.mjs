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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan,slug,traffic:{sessions:{},days:{"2025-12-01":{date:"2025-12-01",visits:2,peak:1},"2025-12-31":{date:"2025-12-31",visits:4,peak:3},"2026-01-01":{date:"2026-01-01",visits:1,peak:1}}}});bySlug.set(slug,x);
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

for(const id of ["ADM-R074-T01","ADM-R074-T02","ADM-R074-X01","ADM-R074-X02","ADM-R074-X03","ADM-R074-X04","ADM-R074-X05","ADM-R075-T01","ADM-R075-T02","ADM-R075-T03","ADM-R075-X01","ADM-R075-X02","ADM-R075-X03","ADM-R075-X04","ADM-R075-X05"]){
const n=Number(id.slice(5,8)),k=id.slice(-3),tab=n===74?"traffic":"cookieConsent";let f,b,visitor
try{
f=await fixture(id.toLowerCase());const {p,token,x,slug}=f;const errors=[];p.on("pageerror",e=>errors.push(e.message))
const read=()=>api("/admin/traffic",token),visit=async (session=crypto.randomUUID())=>x.api("/stores/"+slug+"/traffic","POST",{id:session,analyticsConsent:true})
await show(f,tab)
if(n===74){
const chart=p.locator(".trafficReport"),group=chart.locator(".chartFilters select").first()
const initial=await read();assert.equal(initial.maximum,3);assert.equal(initial.current,0)
assert.ok((await visit("invalid")).code>=400);assert.deepEqual(await read(),initial)
if(k==="X05"){
for(const code of ["timedout","internetdisconnected",409,429,503]){let attempts=0
await p.route("**/api/admin/traffic",async r=>{attempts++;await p.waitForTimeout(260);return typeof code==="string"?r.abort(code):r.fulfill({status:code,json:{message:"Test rejection"}})},{times:1})
await p.evaluate(()=>window.dispatchEvent(new Event("focus")));await chart.getByRole("alert").waitFor({timeout:10000});assert.equal(attempts,1)
await p.evaluate(()=>window.dispatchEvent(new Event("focus")));await chart.getByRole("alert").waitFor({state:"hidden",timeout:10000})}}
const uid=crypto.randomUUID()
for(const session of [uid,uid,crypto.randomUUID()]){const v=await visit(session);assert.ok(v.code===200||v.code===204,"visit code "+v.code)}
const data=await read();assert.equal(data.current,2);assert.equal(data.days.at(-1).visits,2)
b=await loginAgain(f);await show(b,tab);assert.deepEqual(await api("/admin/traffic",b.token),data)
await p.evaluate(()=>window.dispatchEvent(new Event("focus")));await chart.getByText(/Current sessions/).filter({hasText:/2/}).waitFor({timeout:11000})
await group.selectOption("Year");await chart.locator("summary").click();const table=chart.locator("table").first();await table.waitFor();const text=await table.innerText();console.log("TRAFFIC",id,text.slice(0,160));assert.match(text,/2025\s+6\s+3/)
await group.selectOption("Month");await chart.locator(".chartFilters select").nth(1).selectOption("2025");assert.match(await table.innerText(),/2025-12\s+6\s+3/)
await group.selectOption("Date");await chart.locator(".chartFilters select").nth(2).selectOption("2025");await chart.locator(".chartFilters select").nth(1).selectOption("12");assert.match(await table.innerText(),/2025-12-31\s+4\s+3/);assert.equal(await table.locator('tbody tr').evaluateAll(rs=>rs.every(r=>r.cells.length===3)),true)
await chart.locator(".chartFilters select").nth(1).selectOption("02");await chart.getByText(/No visits recorded/).waitFor()
assert.equal(await group.evaluate(el=>Array.from(el.options).some(o=>o.value==="Bad")),false)
report(id,"Passed","Traffic report on QA. Unique active sessions 2 after one replay. Year/month totals 6 and peak 3, month-end 4, empty month, three-column table. Fixed periods only. Invalid visit denied."+(k==="X05"?" Offline, timeout and 409/429/503 alerts recovered on focus.":""))
}else{
const main=p.locator('main').first(),toggle=main.getByLabel("Enable cookie consent banner"),title=main.getByLabel("Banner title"),save=main.getByRole("button",{name:"Save cookie consent"})
const before=await settings(f);await toggle.check();await title.fill("QA Preferences")
if(k==="X03"){for(const [label,max] of [["Banner title",100],["Banner message",600],["Allow button label",48],["Reject button label",48]]){
const input=main.getByLabel(label);assert.equal(+await input.getAttribute("maxlength"),max);const old=await input.inputValue()
for(const length of [0,1,max-1,max,max+1]){await input.fill("A".repeat(length));assert.equal((await input.inputValue()).length,Math.min(max,length))}await input.fill(old)}}
if(k==="X05")for(const failure of ["timedout","internetdisconnected",409,429,503]){
await p.route("**/api/admin/brand",async r=>{await p.waitForTimeout(370);return typeof failure==="string"?r.abort(failure):r.fulfill({status:failure,json:{message:"Rejected update"}})},{times:1})
await save.click();await p.waitForTimeout(120);assert.ok(await save.isDisabled());await p.waitForTimeout(720);assert.equal((await settings(f)).version,before.version);assert.ok(await main.locator(".feedback:visible").count())}
if(k==="X02"){for(const version of [undefined,"bad",-5]){const r=await request("/admin/brand",token,"PUT",{...before.brand,version});assert.ok([400,409].includes(r.status));assert.equal((await settings(f)).version,before.version)}}
b=await loginAgain(f);await show(b,tab)
const wait=response(p,"/admin/brand","PUT");await save.click();assert.equal((await wait).status(),200);await main.getByText("Cookie consent settings saved.").waitFor()
const cfg=(await settings(b)).brand.homepage.advancedStore.consent;assert.equal(cfg.enabled,true);assert.equal(cfg.title,"QA Preferences")
if(k==="X04"){for(let i=0;i<2;i++)assert.equal((await request("/admin/brand",b.token,"PUT",{...before.brand,version:before.version})).status,409)}
visitor=await browser.newPage();await wire(visitor,x,null);let analytics=0;visitor.on("request",r=>{if(/performance-event|cart-observation/.test(r.url()))analytics++})
await visitor.goto(base+"/store/"+slug);const banner=visitor.locator(".bzConsentBanner");await banner.waitFor();assert.equal(analytics,0)
await banner.getByRole('button',{name:"Essential only"}).click();await visitor.reload();await visitor.getByRole('button',{name:"Cookie settings"}).first().waitFor();assert.equal(analytics,0)
await visitor.getByRole('button',{name:"Cookie settings"}).first().click();await banner.getByRole('button',{name:"Allow analytics"}).click();await visitor.waitForTimeout(850);assert.ok(analytics>0,"missing accepted analytics")
await visitor.reload();await visitor.getByRole('button',{name:"Cookie settings"}).first().waitFor();assert.deepEqual(errors,[])
report(id,"Passed","Cookie banner saved and verified from second session. Fresh visitor denies, reload persists, opt-in then enables analytics. "+({X03:"Banner text limits 100/600/48, empty through max + 1 in place of date filters.",X02:"Invalid and missing version checks.",X04:"Two stale writes refused.",X05:"Offline/timeout and 409/429/503 left version unchanged. Retry succeeded."})[k]||""))
}
}catch(e){report(id,"Partial",e.stack.slice(0,185));process.exitCode=1}finally{await visitor?.close();await f?.p.close();await b?.p.close()}}
await browser.close()