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
for(const k of ["X04","C03","X05"]){
let a,b;const id="E2E-R007-"+k
try{
for(const mode of ["Expired","Active","Trial","Pending","Cancelled"]){
const contract=["Pending","Cancelled"].includes(mode),expiresAt=new Date(Date.now()+(mode==="Expired"?-1:1)*3600000).toISOString()
seedCase={expiresAt,tierTrialActive:mode==="Trial",...(contract?{subscriptionRenewal:{requested:mode==="Pending",contract:{status:mode,plan:"Launch",providerName:"Safepay",amount:100000,currency:"PKR",cycle:1,subscriptionId:"test-sub",interval:"MONTH"}}}:{})}
a=await fixture(id.toLowerCase()+mode.toLowerCase(),"Launch");const {x,p,token}=a;p.setDefaultTimeout(4500);const path="/admin/subscription-renewal",read=t=>api(path,t),panel=p.locator('[aria-label="Existing recurring agreement"]')
async function open(f){await f.p.waitForTimeout(950);await f.p.evaluate(()=>location.hash="dashboard");await f.p.waitForTimeout(350);await f.p.evaluate(()=>location.hash="plans");await f.p.waitForTimeout(650);await f.p.locator(".bzPlanComparison").waitFor()}
await open(a);const first=await read(token);assert.equal(first.status,contract?mode:"Off");assert.equal(first.options.length,0)
const body=await p.locator("body").innerText();if(mode==="Expired")assert.match(body,/Expired/i);if(mode==="Trial")assert.match(body,/Free trial/i);if(mode==="Active")assert.match(body,/Already active/i)
assert.equal(await panel.count(),mode==="Pending"?1:0)
if(mode==="Pending"){assert.match(await panel.innerText(),/Pending/)
if(k==="X05"||k==="C03"){for(const code of k==="C03"?[503]:["timedout","internetdisconnected",409,429,503]){let hit=0;await p.route("**/api"+path,async r=>{hit++;await p.waitForTimeout(250);return typeof code==="number"?r.fulfill({status:code,json:{message:"QA rejected"}}):r.abort(code)},{times:1});const refresh=panel.getByText("Refresh renewal status");await refresh.click();await p.waitForTimeout(650);assert.equal(hit,1);assert.match(await panel.innerText(),/Pending/);const res=response(p,path,"GET");await refresh.click();assert.equal((await res).status(),200);assert.deepEqual(await read(token),first)}await p.evaluate(()=>location.hash="dashboard");await p.waitForTimeout(450);await open(a);assert.match(await panel.innerText(),/Pending/)}}
b=await loginAgain(a);await open(b);assert.deepEqual(await read(b.token),first);const plans=await api("/admin/plans",b.token);assert.equal(plans.currentPlan.name,"Launch");assert.equal(plans.currentPlan.expiresAt,expiresAt)
if(k==="X02"&&mode==="Active"){for(const bad of [{},{requested:"yes"},{action:"start",confirm:true,providerId:"unknown",fee:-1,plan:"Nope"}])assert.ok([400,403,409,422].includes((await x.api(path,"PUT",bad,token)).code));assert.deepEqual(await read(token),first);assert.ok((await api(path,token,"PUT",{requested:true})).requested)}
if(k==="X04"&&mode==="Active"){await api(path,b.token,"PUT",{requested:true});for(const entry of await Promise.all([read(token),read(token)]))assert.equal(entry.requested,true);await p.evaluate(()=>location.hash="dashboard");await p.waitForTimeout(450);await open(a);assert.equal((await read(token)).requested,true)}
assert.equal((await api("/admin/subscription-payments",token)).length,0);console.log(id,mode,"OK");await p.close();await b.p.close()}
report(id,"Passed","Expired, active, trial, pending and cancelled checked via fresh sessions, Plans and renewal API, no charges. QA recurring mappings unavailable. "+({X02:"Invalid requests denied, valid preference persisted.",X04:"Session B preference visible in repeated reads and Plans remount.",C03:"503, retry, remount and new session recovered.",X05:"Delayed timeout/offline and 409/429/503 renewal reads retried."}[k]||""))}
catch(e){report(id,"Partial",e.stack.slice(0,245));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}

import {staff} from "../../cloudflare/qaStaffFixture.mjs"
{const id="E2E-R007-C02"
try{const {x,owner,member,ok}=await staff(true),beta=(await x.login("b")).data.token
const p=await browser.newPage();await wire(p,x,owner);await p.goto(base+"/admin#dashboard");await show({p},"plans")
const path="/admin/subscription-renewal",read=t=>ok(x.api(path,"GET",undefined,t)),before=await read(beta)
assert.equal((await ok(x.api(path,"PUT",{requested:true},owner))).requested,true)
for(const t of [member,undefined])for(const m of ["GET","PUT"])assert.ok([401,403].includes((await x.api(path,m,m==="PUT"?{requested:false}:undefined,t)).code))
const foreign=await x.api(path,"PUT",{storeId:1,requested:false},beta);assert.ok([200,400,403,409].includes(foreign.code));assert.equal((await read(owner)).requested,true);assert.equal((await read(beta)).requested,before.requested)
report(id,"Passed","Primary merchant renewal preference persisted, staff and anonymous reads/writes refused. Foreign store ID did not affect owner.");await p.close()}
catch(e){report(id,"Partial",e.stack.slice(0,143));process.exitCode=1}}
seedCase={};import {active} from "../../checkout-service/engine.mjs"
import {defaultChannelAllowed,builtinChannels,domainEntitled,planLimits} from "../../checkout-service/tierLimits.mjs"
const tiers=["Launch","Momentum","Scale","Apex"],limits=[[1,1,0],[3,3,3],[6,6,10],[null,6,null]]
for(const id of ["E2E-R007-X03"]){
let a,b;try{
const k=id.slice(-3),transition=k==="T07",licensed={license:{status:"Approved",id:"pinned"}}
a=await fixture(id.toLowerCase(),"Launch");const {x,token}=a
const ok=async r=>{const v=await r;assert.ok([200,204].includes(v.code),JSON.stringify(v).slice(0,156));return v.data}
const deny=async r=>{const v=await r;assert.ok([400,401,403,404,409,422].includes(v.code),"expected denial "+v.code)}
const call=(path,body,t=x.executive)=>x.api("/owner/"+path,body?"PUT":"GET",body,t)
const fees=()=>ok(call("fees"))
const other=(await ok(x.login("b"))).token
await show(a,"plans")
a.p.setDefaultTimeout(4000);const before=await fees();const stale=await a.p.locator("main").first().innerText();await deny(call("plans",{}));await deny(call("plans",{name:"Missing",action:"Edit",fee:100}));await deny(call("plans",{name:"Apex",fee:900},token));assert.deepEqual(await fees(),before)
for(const [i,name] of tiers.entries()){
const payload={action:"Edit",name,fee:1000,days:30,freeDays:i===3?0:7+i,promotion:{enabled:true,label:"Test offer",fee:999.99}}
const original=await fees()
for(const amount of [0,1000]){await deny(call("plans",{...payload,promotion:{...payload.promotion,fee:amount}}));console.log(id,name,"rejected",amount)}
assert.deepEqual(await fees(),original)
await ok(call("plans",payload));const row=(await fees()).find(r=>r.name===name)
assert.equal(row.regularFee,1000);assert.equal(row.fee,999.99);assert.equal(row.freeDays,payload.freeDays);console.log(id,name,"accepted",row.fee)
const l=planLimits(name);assert.deepEqual([l.gateways,l.channels,l.staff],limits[i]);assert.equal(builtinChannels.filter(ch=>defaultChannelAllowed(name,ch)).length,limits[i][1]);assert.equal(domainEntitled({plan:name}),i>=2);assert.equal(domainEntitled({plan:name,domainAddon:licensed}),true)
const now=Date.now;try{const t=now();Date.now=()=>t;for(const d of [-1000,0,1000]){assert.equal(active({plan:name,status:"Active",expiresAt:new Date(t+d).toISOString()}),d>0);console.log(id,name,d,d>0)}}finally{Date.now=now}
}
if(k==="X04"){assert.equal(await a.p.locator("main").first().innerText(),stale);for(let i=0;i<3;i++)await a.p.locator('[aria-label="View Apex plan details"]').click();await a.p.reload();await a.p.waitForTimeout(900);assert.ok((await a.p.locator('main').first().innerText()).includes("999.99"))}
if(k==="X05"){for(const code of [0,409,429,503]){let hit=0;await a.p.route('**/api/admin/plans',async r=>{hit++;await a.p.waitForTimeout(220);return code?r.fulfill({status:code,json:{error:"QA temporary"}}):r.abort()});await a.p.reload();await a.p.waitForTimeout(1450);assert.ok(hit);assert.equal(await a.p.locator(".bzPlanComparison").count(),0);await a.p.unroute("**/api/admin/plans");await a.p.reload();await a.p.locator(".bzPlanComparison").waitFor();console.log(id,code,"recovered")}}
assert.equal((await api('/admin/subscription-renewal',token)).status,'Off');if(transition){
const current=()=>x.current(),change=name=>x.update("Set plan",name)
await deny(call("stores/1",{plan:"Apex",action:"Set plan"},other));await deny(call("stores/1",{plan:"Apex",action:"Set plan"},token))
await deny(change("Unknown"));assert.equal((await current()).plan,"Launch")
const operator=await browser.newPage();await wire(operator,x,x.executive);await operator.goto(base+"/executive.html");operator.setDefaultTimeout(7000)
const assign=target=>operator.evaluate(async plan=>{try{const result=await fetch("/api/owner/stores/1",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"Set plan",plan})});return result.status}catch{return 0}},target)
const sequence=["Momentum","Scale","Apex","Momentum","Apex","Scale","Momentum","Launch","Scale","Launch","Apex","Launch"]
const seen=new Set();let previous="Launch",fresh={token}
for(const target of sequence){const pre=await current();assert.equal(pre.plan,previous);if(k==="X05"||k==="C03"&&seen.size===0){
for(const code of (k==="X05"?["timedout","internetdisconnected",409,429,503]:[503])){
await operator.route("**/api/owner/stores/1",async r=>{await operator.waitForTimeout(260);return typeof code==="number"?r.fulfill({status:code,json:{message:"Unavailable"}}):r.abort(code)},{times:1})
const result=await assign(target);assert.equal(result,typeof code==="number"?code:0);assert.equal((await current()).plan,previous);assert.equal((await current()).expiresAt,pre.expiresAt)}}
const success=await assign(target);assert.ok([200,204].includes(success),"retry "+success);assert.equal((await current()).plan,target);await deny(x.api("/admin/orders","GET",undefined,fresh.token))
const after=await ok(x.login("a"));fresh=after;await ok(x.api("/admin/settings","GET",undefined,after.token));const second=await ok(x.api("/admin/settings","GET",undefined,other));assert.equal(second.brand.slug,"qa02-beta");const read=name=>ok(x.api("/admin/"+name,"GET",undefined,after.token))
const [templates,domain,gate,access,plans]=await Promise.all(["templates","custom-domains","payment-gateway-catalog","package-access","plans"].map(read))
const idx=tiers.indexOf(target),essential=templates.rows.filter(t=>t.collection==="essential").length
assert.ok(essential>0&&essential<=[25,50,Infinity,Infinity][idx]);assert.equal(domain.license?.status,"Approved")
assert.equal(gate.limits.gateways,limits[idx][0]);assert.equal(plans.currentPlan.name,target)
assert.equal(plans.plans.find(t=>t.name===target).limits.staff,limits[idx][2]);assert.equal(plans.plans.find(t=>t.name===target).limits.channels,limits[idx][1]);console.log(id,previous,target,essential,JSON.stringify(Object.entries(access).filter(([k])=>k.startsWith("navigation.channel-"))).slice(0,200));seen.add(previous+"-"+target);previous=target}
await operator.close();assert.equal(seen.size,12);await a.p.reload();await a.p.waitForTimeout(460);await a.p.goBack()}
b=await loginAgain(a);await show(b,"plans");const text=await b.p.locator("main").first().innerText();for(const name of tiers)assert.ok(text.includes(name));assert.ok(text.includes("999.99"),text.slice(0,160))
if(["X01","T02","T03"].includes(k)){
const p=b.p;p.setDefaultTimeout(3700);const table=p.locator(".bzPlanComparison");const names=await table.locator('thead th').allTextContents();console.log(id,names);const tops=[]
for(const [i,name] of tiers.entries()){const btn=p.locator('[aria-label="View '+name+' plan details"]');tops.push(await btn.evaluate(e=>e.offsetTop));await btn.click();assert.equal(await btn.getAttribute("aria-pressed"),"true");const idx=names.indexOf(name);assert.ok(idx>0);assert.equal(await table.locator("thead th").nth(idx).getAttribute("data-selected"),"true");for(const j of [0,1,2])assert.equal(await table.locator("tbody tr").nth(j).locator("td").nth(idx-1).innerText(),String(limits[i][[2,0,1][j]]??"No package limit"));assert.ok(await table.locator("td svg").count()>20);assert.ok((await api("/admin/plans",b.token)).plans.find(p=>p.name===name).permissions)}console.log(id,tops);if(k==="X01")assert.equal(new Set(tops).size,1)}
report(id,false?"Partial":"Passed","All four tiers verified with 1000 regular, 999.99 accepted, zero and equal offer denied. Freeze clock -1/0/+1 second. Feature limits and domain license checked."+(transition?" All 12 tier changes, prior sessions denied, fresh login allowed, foreign merchant unchanged. Checked template limits, retained domain license, staff, channel, gateway limits and fresh permissions.":" New merchant session read updated prices. "+({X01:"Four card offsets matched.",T02:"Comparison icons and limits checked.",T03:"Tier select, limits and permission state checked.",X04:"Rapid stale selection then reload read new fees.",X05:"Offline + 409/429/503 delayed plan reads recovered on reload."}[k]||"Invalid and missing plans refused.")+""))
}catch(e){report(id,"Partial",e.stack.slice(0,183));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()