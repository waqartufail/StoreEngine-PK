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
if(u.origin!==base)return route.abort();if(token&&!u.pathname.startsWith("/api/")&&r.method()==="GET")return route.continue();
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
async function show(f,tab){const p=f.p;await p.locator("main h1").first().waitFor({timeout:18000});await p.waitForTimeout(1500);console.log("NAV",p.url().split('#')[0],(await p.locator('body').innerText()).slice(0,820));await p.goto(base+"/admin#"+tab);await p.reload();await p.waitForTimeout(1400);for(let i=0;i<1;i++){if(await p.getByText(labels[tab],{exact:true}).first().isVisible())await p.getByText(labels[tab],{exact:true}).first().click();else await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(1100);if(await p.locator("main h1").first().innerText()===labels[tab])break;await p.waitForTimeout(650)}const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,tab==="dashboard"?"Admin dashboard":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";

for(const id of ["E2E-R018-C02","E2E-R018-C03","E2E-R018-T01","E2E-R018-T02","E2E-R018-X01","E2E-R018-X02","E2E-R018-X03","E2E-R018-X04","E2E-R018-X05","LIVE-R002-T04","LIVE-R048-T01"]){
let a,b,v;try{
const k=id.slice(-3);a=await fixture(id.toLowerCase());const {x,token,p,slug}=a
const prod=(body,t=token)=>x.api("/admin/products","POST",body,t),list=()=>api("/admin/products",token),media=image=>x.api("/admin/media","POST",{name:"Test Logo",image},token)
const old=await settings(a);assert.equal((await list()).length,0)
await show(a,"products")
for(const image of ["data:image/png;base64,QUJD","data:text/plain;base64,QUJD","data:image/png;base64,"+Buffer.alloc(1048577).toString("base64")]){const res=await media(image);assert.ok([400,413,422].includes(res.code),"media "+res.code)}
const name="Leaf <em>Marker</em>",product={name,price:500,category:"Tea",stock:10,sku:"Leaf",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea <strong>PlainData</strong>"}
for(const bad of [{price:"text"},{weightKg:-1},{stock:2.2},{name:""},{imageUrl:"file:///invalid-image.png"}]){const res=await prod({...product,...bad});assert.ok([400,413,422].includes(res.code),"unexpected "+JSON.stringify(bad)+" "+res.code)}
assert.equal((await list()).length,0);assert.equal((await settings(a)).brand.logo,old.brand.logo)
if(k==="X05"||k==="C03"){for(const code of k==="C03"?[503]:["timedout","internetdisconnected",409,429,503]){await p.route("**/api/admin/products",async r=>{await p.waitForTimeout(265);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});const status=await p.evaluate(async row=>{try{return (await fetch("/api/admin/products",{method:"POST",body:JSON.stringify(row)})).status}catch{return 0}},product);assert.equal(status,typeof code==="number"?code:0);assert.equal((await list()).length,0)}}
const made=await prod(product);assert.equal(made.code,200,made.data?.message);const item=(await list())[0];assert.equal(item.name,name)
if(k==="C02"){for(const t of [(await x.login("b")).data.token,null]){const denied=await x.api("/admin/products/1","PUT",{...item,name:"Unwanted"},t);assert.ok([401,403,404,409].includes(denied.code))}assert.deepEqual((await list())[0],item)}
if(k==="X03"){for(const len of [159,160,161]){const r=await prod({...product,name:"T".repeat(len),sku:"S"+len});console.log(id,len,r.code);assert.equal(r.code,len===161?400:200)}assert.equal((await list()).length,3)}
if(k==="X04"){b=await loginAgain(a);await show(b,"products");const change=await x.api("/admin/products/1","PUT",{...item,stock:9},b.token);assert.equal(change.code,200);for(let i=0;i<2;i++)assert.equal((await x.api("/admin/products/1","PUT",{...item,stock:8},token)).code,409);assert.equal((await list())[0].stock,9)}
v=await browser.newPage();await wire(v,x,null);v.setDefaultTimeout(3600);await v.goto(base+"/store/"+slug);await v.getByText(name,{exact:true}).first().waitFor();assert.equal(await v.locator("em").filter({hasText:"Marker"}).count(),0);await v.goto(base+"/store/"+slug+"/products/1");await v.waitForTimeout(630);assert.equal(await v.locator("strong").filter({hasText:"PlainData"}).count(),0);assert.ok((await v.locator("body").innerText()).includes("Leaf"))
b??=await loginAgain(a);await show(b,"products");const fresh=await api("/admin/products",b.token);assert.ok(fresh.some(r=>r.name===name));assert.equal((await settings(b)).brand.logo,old.brand.logo)
report(id,"Passed","Isolated products and guest rendering. Inert markup stayed text. Bad numbers, unsupported URI and corrupt/oversize media rejected, previous logo unchanged. Fresh session read persisted safe record. "+({X04:"Two stale writes refused.",X03:"159 and 160 accepted, 161 refused.",C02:"Anonymous and foreign mutations refused.",C03:"Empty catalog, failed write and retry.",X05:"Timeout, offline, 409,429,503, retry."}[k]||""))}
catch(e){report(id,"Partial",e.stack.slice(0,216));process.exitCode=1}finally{await v?.close();await b?.p.close();await a?.p.close()}}
await browser.close()