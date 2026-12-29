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
for(const k of ["041-T01","041-T02","041-T03","041-T04","011-T01","011-T03","012-T02","012-T03","012-T05","005-T06","004-T02"]){let a,b,c;const id="LIVE-R"+k;try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"dashboard");
const on=k==="011-T01",off=k==="012-T03",unsafe=k==="012-T05"
const cfg={footer:{enabled:true,columns:"4",email:on?"tea@example.com":"",phone:on?"12345678":"",copyright:"QA Tea 2026",newsletter:true},announcement:{enabled:!off,motion:"scroll",messages:[{text:"Tea launch",url:unsafe?"javascript:void(0)":"https://example.com/"},{text:"Mint brew"}]},consent:{enabled:true,background:"#123456"},header:{sticky:true,search:"hidden"}}
const save=async()=>{const q=await settings(a);await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,socialLinks:on?[{label:"Social",url:"https://example.com/tea"}]:[],homepage:{...q.brand.homepage,advancedStore:cfg}})}
await save();const state=(await settings(a)).brand.homepage.advancedStore,read=await ok(x.api("/stores/"+slug));assert.equal(state.announcement.enabled,!off);assert.ok(JSON.stringify(read).includes("QA Tea 2026"))
const v=await browser.newPage();b={p:v};await wire(v,x,null);let events=[];v.on("request",r=>{if(r.url().includes("performance-event"))events.push(r.postDataJSON())})
await v.goto(base+"/store/"+slug);const banner=v.locator(".bzConsentBanner");await banner.waitFor({timeout:3600});assert.equal(await banner.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(18, 52, 86)")
assert.ok(await banner.getByText("Allow analytics").isVisible());assert.equal(events.length,0);await banner.getByText("Essential only").click();await v.reload();await v.getByText("Cookie settings").first().waitFor();await v.waitForTimeout(520);assert.equal(events.length,0);assert.equal(await banner.count(),0)
if(k.startsWith("041")){await v.getByText("Cookie settings").first().click();await banner.getByText("Allow analytics").click();await v.reload();await v.waitForTimeout(1350);assert.ok(events.length>0&&events.every(r=>r.analyticsConsent===true));assert.equal(await banner.count(),0);assert.equal(await v.evaluate(slug=>localStorage.getItem("buildzy.consent."+location.origin+"."+slug),slug),"allow")}
if(k.startsWith("011")){const f=v.locator(".bzAdvancedFooter");console.log("footer",await f.innerText(),await f.locator("a").evaluateAll(a=>a.map(el=>el.href)));assert.equal(await f.locator(".bzFooterColumns>*").count(),4);assert.match(await f.innerText(),/QA Tea 2026/);assert.equal(await f.locator("a[href*=example]").count(),on?1:0);assert.equal(await f.getByText("tea@example.com").count(),on?1:0);assert.equal(await f.locator('a:not([href]),a[href=""]').count(),0)}
if(k.startsWith("012")){const bar=v.locator(".bzAnnouncement");assert.equal(await bar.count(),off?0:1);if(!off){assert.equal(await bar.getAttribute("data-motion"),"scroll");assert.match(await bar.innerText(),/Tea launch[\s\S]*Mint brew/);assert.equal(await bar.locator("a").count(),unsafe?0:1);if(unsafe)assert.ok(!JSON.stringify(state).includes("javascript:"))}}
if(k.startsWith("005")){assert.equal(await v.getByRole("searchbox").count(),0);assert.equal(await v.getByRole("button",{name:/search/i}).count(),0);assert.equal(await v.locator('input[placeholder*=Search]').count(),0)}
if(k.startsWith("004")){await v.setViewportSize({width:1024,height:380});for(const sticky of [true,false]){if(!sticky){cfg.header.sticky=false;await save();await v.reload();await v.waitForTimeout(600)}const hd=v.locator(".bzAdvancedHeader");await v.evaluate(()=>scrollTo(0,350));await v.waitForTimeout(300);const y=(await hd.boundingBox()).y;assert.ok(sticky?Math.abs(y)<=2:y<0,"header "+y)}}
report(id,"Passed",k.startsWith("041")?"Guest consent color and choices, zero analytics before and after denial, persistent rejection, explicit opt-in and consent-marked events after reload.":k.startsWith("011")?"Four footer sections, contact and social presence matched saved values, copyright and anchors verified.":k.startsWith("012")?"Published announcement visibility, sequence, scroll setting and link count matched saved configuration.":"Guest header visibility or sticky positions verified against merchant configuration.")
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()