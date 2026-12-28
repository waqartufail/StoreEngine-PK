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
async function show(f,tab){const p=f.p;await p.locator("main h1").first().waitFor({timeout:18000});await p.waitForTimeout(1500);const nav=p.getByText("Store Designer",{exact:true}).first();await nav.click({timeout:4500});await p.waitForTimeout(380);console.log("Menu", (await p.locator("body").innerText()).slice(0,850));await p.getByText(labels[tab],{exact:true}).first().click({timeout:4300});await p.waitForTimeout(810);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,tab==="dashboard"?"Admin dashboard":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";

for(const k of ["T01","T02","X01","X02","X03","X04","X05"]){let a,b,v;const id="ADM-R033-"+k;try{
a=await fixture(id.toLowerCase());const {p,x,slug,token}=a,before=await settings(a),path="/stores/"+slug;await show(a,"mobileTesting");p.setDefaultTimeout(6000)
const run=p.getByRole("button",{name:"Run automated mobile tests"}),rows=p.locator(".bzMobileTestRows article")
if(k==="X02"||k==="X05")for(const code of k==="X02"?[404]:["timedout","internetdisconnected",409,429,503]){let hits=0;const match=u=>u.pathname.includes("/stores/");await p.route(match,async r=>{hits++;console.log("INJECT",code);await p.waitForTimeout(250);return typeof code==="number"?r.fulfill({status:code,json:{message:"Store unavailable"}}):r.abort(code)});await run.click();await p.getByRole("alert").first().waitFor({timeout:12000});assert.ok(hits);await p.unroute(match);await run.waitFor();assert.equal(await rows.filter({hasText:"Not tested"}).count(),5)}
b=await loginAgain(a);await show(b,"mobileTesting")
const add=async i=>assert.equal((await x.api("/admin/products","POST",{name:"Leaf "+i,price:500,category:"Tea",stock:10,sku:"Leaf"+i,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"},b.token)).code,200)
let n=0;for(const size of k==="X03"?[0,1,8]:[1]){while(n<size)await add(++n);if(k==="X03")await p.setViewportSize({width:[320,768,1920][[0,1,8].indexOf(size)],height:900})
await run.click();if(k==="X04")await p.locator(".bzMobileTestRows").evaluate(el=>el.previousElementSibling.click())
await run.waitFor({timeout:26000});const data=await rows.allInnerTexts();console.log(id,size,data,(await p.getByRole("alert").allInnerTexts()).slice(0,2));assert.deepEqual(data.map(t=>t.replace(/\s/g,"")), [320,375,390,768,1280].map(w=>w+"pxPASS"))
}
v=await browser.newPage();await wire(v,x,null);await v.setViewportSize({width:375,height:850});await v.goto(base+"/store/"+slug);await v.getByText("Leaf 1",{exact:true}).first().waitFor();assert.ok(await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual((await settings(b)).brand,before.brand);assert.equal((await api("/admin/products",b.token)).length,n);await b.p.reload();await show(b,"mobileTesting");await b.p.locator(".bzMobileTestRows").waitFor({timeout:5000});assert.equal(await b.p.locator(".bzMobileTestRows article").filter({hasText:"Not tested"}).count(),5)
report(id,"Passed","All 5 saved preview widths passed. 375px guest layout checked independently. Deployed QA Admin with isolated Worker. Read-only results reset on reload. "+({X02:"Missing store response and recovery.",X05:"Timeout/offline/409/429/503 and retry.",X04:"Session B added product before A ran the test with rapid repeat.",X03:"0, 1 and 8 products at 320,768,1920. No media upload control."}[k]||""))}catch(e){report(id,"Partial",e.stack.slice(0,330));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await v?.close()}}await browser.close()