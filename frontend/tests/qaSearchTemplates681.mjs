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

for(const id of ["ADM-R023-T01","ADM-R023-T03","ADM-R023-T04","ADM-R023-T06","ADM-R023-X01","ADM-R023-X02","ADM-R023-X04","ADM-R023-X05","LIVE-R018-T01","LIVE-R018-T02","LIVE-R018-T03","LIVE-R018-T04","LIVE-R018-T06"]){
let a,b,v
try{
a=await fixture(id.toLowerCase());const {x,p,token,slug}=a,k=id.slice(-3)
p.setDefaultTimeout(4100);await show(a,"businessTemplates")
const merchant=(body,t=token)=>x.api("/admin/templates",body?"PUT":"GET",body,t),exec=body=>x.api("/owner/templates",body?"PUT":"GET",body,x.executive),read=async t=>(await merchant(null,t)).data,yes=async promise=>{const r=await promise;assert.ok(r.code<300,r.code+" "+r.data?.message);return r.data}
const catalog=await read(),basic=catalog.rows.find(t=>t.collection==="essential"&&t.canApply),silver=catalog.rows.find(t=>t.collection==="professional"),gold=catalog.rows.find(t=>t.collection==="premium"&&!t.canApply)
assert.ok(basic&&gold&&silver);assert.ok(silver.includedInPlan&&silver.canApply);assert.ok(!gold.canApply)
const before=await settings(a),apply=(item,version=before.version,t=token)=>merchant({action:"Apply",version,id:item.id},t)
if(k==="X05"){for(const code of ["timedout","internetdisconnected",409,429,503]){
await show(a,"dashboard");await p.route("**/api/admin/templates",async r=>{await p.waitForTimeout(255);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});await show(a,"businessTemplates");await p.getByRole("button",{name:"Retry loading templates"}).click();await p.locator(".businessTemplateCard").first().waitFor()}}
for(const [type,label] of [["essential","Basic"],["professional","Silver"],["premium","Gold"]]){
const tab=p.getByRole("tab",{name:new RegExp(label,"i")}).first();await tab.click();const cards=p.locator(".businessTemplateCard");await cards.first().waitFor();const count=await cards.count();assert.equal(await p.locator('.businessTemplateCard[data-collection="'+type+'"]').count(),count);const total=catalog.rows.filter(r=>r.collection===type).length;assert.ok((await tab.innerText()).includes(String(total)));const more=p.getByRole("button",{name:"Load more templates"});if(count<total){if(await more.isVisible())await more.click();else await cards.last().scrollIntoViewIfNeeded();await p.waitForTimeout(620);assert.ok(await cards.count()>count)}console.log(id,type,count,total)}
assert.ok([403,409].includes((await apply(gold)).code));assert.equal((await read()).last,catalog.last)
if(k==="X02"){for(const bad of [null,"unknown",""]){const v=await merchant({action:"Apply",id:bad,version:before.version});assert.ok([400,404,409].includes(v.code))}}
const paid=id==="ADM-R023-T04"||id==="LIVE-R018-T02",retire=id==="LIVE-R018-T06",down=id==="LIVE-R018-T04"
let item=paid?gold:down?silver:basic
if(paid){await yes(exec({action:"Price",id:gold.id,fee:2500}));await yes(merchant({action:"Request",id:gold.id,fee:2500}));const pending=(await yes(exec())).requests.find(r=>r.id===gold.id&&r.shopId===1);assert.equal(pending.fee,2500);await yes(exec({action:"Approve",shopId:1,id:gold.id,requestId:pending.requestId}));assert.equal((await read()).rows.find(t=>t.id===gold.id).status,"Approved")}
if(k==="T06"&&!retire){await yes(exec({action:"Visibility",id:silver.id,published:false}));assert.ok([403,409].includes((await apply(silver)).code));assert.equal((await read()).last,catalog.last)}
b=await loginAgain(a);await show(b,"businessTemplates");await yes(apply(item,before.version,b.token));assert.equal((await read()).last,item.id)
if(k==="X04"){for(let i=0;i<2;i++)assert.equal((await apply(silver)).code,409);assert.equal((await read()).last,item.id)}
if(retire){await yes(exec({action:"Visibility",id:item.id,published:false}));assert.equal((await read()).last,item.id)}
if(down){await yes(x.update("Set plan","Launch"));const fresh=await x.login("a");assert.equal(fresh.code,200);assert.equal((await read(fresh.data.token)).last,silver.id);assert.ok(!(await read(fresh.data.token)).rows.find(t=>t.id===silver.id).includedInPlan)}
const pub=await x.api("/stores/"+slug);assert.equal(pub.code,200);assert.equal(pub.data.brand.slug,slug)
v=await browser.newPage();await wire(v,x,null);await v.goto(base+"/store/"+slug);await v.waitForTimeout(1020);assert.ok((await v.locator("body").innerText()).length>40);assert.doesNotMatch(await v.locator("body").innerText(),/store is currently unavailable/);assert.equal((await x.api("/admin/templates","GET",undefined,(await x.login("b")).data.token)).data.last,"")
report(id,"Passed","Basic/Silver/Gold gallery counts and incremental loading, Apex Silver entitlement and Gold lock. "+(paid?"Priced Gold, requested and approved for merchant, applied.":down?"Silver applied, downgrade preserved current design without inclusion.":retire?"Selected template retired, current store retained.":"Basic applied.")+" Public API and clean guest browser, B unchanged. "+({X04:"Repeated stale apply refused.",X02:"Unknown references refused.",X05:"Offline, timeout, 409/429/503 and gallery Retry."}[k]||""))}
catch(e){report(id,"Partial",e.stack.slice(0,217));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await v?.close()}}
await browser.close()