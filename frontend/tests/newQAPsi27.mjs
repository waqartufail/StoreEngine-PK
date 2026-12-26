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

for(const id of ["ADM-R050-T01","ADM-R050-T02","ADM-R050-X01","ADM-R050-X02","ADM-R050-X03","ADM-R050-X04","ADM-R050-X05"]){
let a,b;try{
a=await fixture(id.toLowerCase());const {p,x,slug,token}=a,n=+id.slice(5,8),k=id.slice(-3),tab=n===48?"bulkSeo":"performanceSeo"
const products=async(t=token)=>api("/admin/products",t)
for(let i=1;i<=3;i++)await api("/admin/products",token,"POST",{name:"Tea "+i,price:500,category:"Tea",stock:11,sku:"TEA"+i,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
await show(a,tab)
const m=p.locator("main").first(),btn=name=>m.getByRole("button",{name,exact:true}),faults=["internetdisconnected","timedout",409,429,503]
let detail
if(n===48){
const input=m.getByLabel("New value"),row=async i=>(await products()).find(r=>r.id===i),check=async(i,title)=>assert.equal((await row(i)).seo.title,title)
const before=await products();await btn("Apply to 0 products").click();await p.waitForTimeout(230);assert.deepEqual(await products(),before)
for(const i of [1,2])await m.getByLabel("Tea "+i,{exact:true}).check()
await input.fill("New tea title");await m.locator("summary").filter({hasText:"Preview changes"}).click();assert.ok((await m.innerText()).includes("→ New tea title"))
const submit=btn("Apply to 2 products"),save=async()=>{await submit.click();await p.waitForTimeout(580)}
if(k==="X05"){for(const code of faults){
await p.route("**/api/admin/seo/*",async r=>{await p.waitForTimeout(430);return typeof code==="number"?r.fulfill({status:code,json:{message:"Rejected"}}):r.abort(code)})
await submit.click();await p.waitForTimeout(130);assert.ok(await submit.isDisabled());await p.waitForTimeout(1300);await p.unroute("**/api/admin/seo/*");assert.deepEqual(await products(),before);assert.ok((await m.innerText()).includes("0 of 2"))}}
if(["X02","X03"].includes(k)){for(const size of [0,1,120,121]){const v="t".repeat(size);await input.fill(v);await save();for(const i of [1,2])await check(i,size>120?"t".repeat(120):v);console.log(id,size,"verified")}}
if(k==="T02"){const r=await row(1);await api("/admin/seo/1",token,"PUT",{version:r.version,seo:{title:"Session B"}});await save();await check(1,"Session B");await check(2,"New tea title");const text=await m.innerText();assert.ok(text.includes("1 of 2")&&text.includes("Tea 1"))}
await input.fill("New tea title");await save();b=await loginAgain(a);await show(b,tab);const saved=await products(b.token);for(const i of [1,2])assert.equal(saved.find(r=>r.id===i).seo.title,"New tea title");assert.deepEqual(saved.find(r=>r.id===3),before.find(r=>r.id===3))
detail="Selected 2 of 3, checked preview, metadata persisted, third product unchanged."+({T02:" Stale item named in 1/2 result, other update saved before retry.",X02:" No selection and overlong title did not mutate data.",X03:" 0/1/120 persisted, 121 rejected.",X05:" Delayed offline/timeout/409/429/503 displayed zero saved before retry."}[k]||"")
}else{
const force=btn("Force refresh"),run=btn("Run performance test"),key=m.getByLabel("PageSpeed API key")
let outcome=82,calls=0
await p.route("https://www.googleapis.com/**",async r=>{calls++;await p.waitForTimeout(240);const u=new URL(r.request().url());assert.equal(u.searchParams.get("key"),"fixture-key");if(typeof outcome==="string")return r.abort(outcome)
return r.fulfill({headers:{"Access-Control-Allow-Origin":"*"},status:outcome>100?outcome:200,json:outcome>100?{error:{message:"Rejected"}}:{lighthouseResult:{categories:{performance:{score:outcome/100}},audits:{}}}})})
const saved=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith("buildzy.psi.v2.")).map(([k,v])=>[k,JSON.parse(v).score]))
await run.click();await p.waitForTimeout(180);assert.equal(calls,0);await key.fill("fixture-key")
if(k==="X04"){b=await loginAgain(a);const prod=(await products(b.token))[0];await api("/admin/seo/"+prod.id,b.token,"PUT",{version:prod.version,seo:{title:"Updated B"}});await b.p.close();b=null}const test=async code=>{outcome=code;await force.click();await p.waitForTimeout(110);assert.ok(await force.isDisabled());await p.waitForTimeout(350);assert.ok(await force.isEnabled())}
await test(82);if(k==="X04"){await Promise.all([force.click(),force.click({timeout:1500}).catch(()=>{})]);await p.waitForTimeout(500);assert.equal((await products()).find(r=>r.seo?.title==="Updated B").seo.title,"Updated B")}assert.equal((await saved())[0][1],82);await run.click();await p.waitForTimeout(170);if(k!=="X04")assert.equal(calls,1)
for(const code of faults){await test(code);assert.equal((await saved())[0][1],82);assert.match(await m.innerText(),/previous report|returned HTTP|quota has been reached/i)}
for(const value of [0,1,99,100,94]){await test(value);assert.equal((await saved())[0][1],value)}
await m.locator("select").filter({has:p.locator('option[value="desktop"]')}).first().selectOption("desktop");await test(90);assert.deepEqual((await saved()).map(r=>r[1]).sort(),[90,94]);assert.ok(!await p.evaluate(()=>JSON.stringify(localStorage).includes("fixture-key")))
const state=await p.context().storageState();const restored=await browser.newPage({storageState:state});try{await wire(restored,x,token);await restored.goto(base+"/admin#dashboard");await restored.waitForTimeout(1600);if(!await restored.getByLabel("PageSpeed API key").isVisible()){await restored.evaluate(()=>location.hash="products");await restored.waitForTimeout(850);await restored.evaluate(()=>location.hash="performanceSeo");await restored.waitForTimeout(1050)}await restored.getByLabel("PageSpeed API key").waitFor();assert.match(await restored.locator("main").first().innerText(),/94/);assert.equal(await restored.getByLabel("PageSpeed API key").inputValue(),"")}finally{await restored.close()}
b=await loginAgain(a);await show(b,tab);assert.equal(await b.p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("buildzy.psi")).length),0)
detail="Synthetic PageSpeed, blank key blocked, cached 82 preserved through delayed timeout/offline/409/429/503, scores 0/1/99/100, mobile 94 and desktop 90. Cache persisted only in original browser, key absent."
}
report(id,"Passed",detail)
}catch(e){report(id,"Partial",e.stack.slice(0,184));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()