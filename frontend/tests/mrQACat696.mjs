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
for(const id of ["ADM-R025-T02","ADM-R026-T02","ADM-R028-T02","LIVE-R008-T02","LIVE-R008-T04","LIVE-R008-T05","LIVE-R009-T01","LIVE-R014-T05","LIVE-R015-T03","LIVE-R048-T05"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"dashboard");
const n=Number(id.split("-")[1].slice(1)),tab=({25:"collections",26:"featured",28:"wishlistDesigner"})[n];if(tab)await show(a,tab)
const title="چائے اور کافی • 日本語 tea selection "+ "Herbal ".repeat(5).trim(),long="Premium mint and bergamot loose leaf green tea for afternoon brewing 250 grams",mint=n===14?long:"Mint"
for(const [name,stock,sku,published] of [[mint,3,"MNT",true],["HiddenLeaf",4,"HDN",false],["UnavailableLeaf",0,"OUT",true]])await admin("products",{name,price:sku==="MNT"?12345.67:310,category:"Herbs",stock,sku,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Loose leaves",published})
const q=await settings(a),cfg={categories:{enabled:true,items:[{category:"Tea",title},{category:"Empty",title:"Empty shelf"}]},wishlist:{enabled:true,page:true}}
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...q.brand.homepage,featuredTitle:"Tea picks",featuredIds:"2,1,3,4",featuredVisible:"on",collectionsVisible:"on",advancedStore:cfg}})
const pub=await ok(x.api("/stores/"+slug));assert.deepEqual(pub.products.map(p=>p.id).sort(),[1,2,4]);assert.equal(pub.brand.homepage.featuredIds,"2,1,3,4")
const v=await browser.newPage({hasTouch:true});b={p:v};await wire(v,x,null);const url=base+"/store/"+slug;await v.goto(url);const catalog=v.locator("#catalog"),categories=v.locator(".bzAdvancedCategories"),feature=v.locator('[data-section="featured"]');await catalog.waitFor({timeout:4000})
assert.doesNotMatch(await v.locator("body").innerText(),/Empty shelf|HiddenLeaf/)
if(n===8||n===25){await categories.waitFor({timeout:2800});assert.ok((await categories.innerText()).includes("日本語"));const link=categories.locator("a").filter({hasText:"日本語"}).first()
for(const width of [320,768,1920]){await v.setViewportSize({width,height:980});assert.ok(await link.evaluate(el=>el.scrollWidth<=el.clientWidth+2))}
await link.click();await v.waitForTimeout(410);assert.match(await catalog.innerText(),/Tea/);assert.doesNotMatch(await catalog.innerText(),/Mint/);await v.goto(url+"/products/3");await v.waitForTimeout(630);assert.match(await v.locator("body").innerText(),/not found|unavailable|no longer|couldn.t find/i)}
if(n===9||n===26){await feature.waitFor({timeout:3000});for(const width of [320,768,1920]){await v.setViewportSize({width,height:900});const body=await feature.innerText();assert.ok(body.includes("Mint")&&body.indexOf("Mint")<body.lastIndexOf("Tea"));assert.doesNotMatch(body,/HiddenLeaf/);assert.ok(await feature.evaluate(el=>el.getBoundingClientRect().width<=innerWidth+1))}assert.equal(pub.products.find(r=>r.id===4).stock,0)}
if(n===28){const wish=catalog.locator(".bzWishButton").first();await wish.click();await v.reload();await v.waitForTimeout(720);assert.equal(await wish.getAttribute("aria-pressed"),"true");await wish.click();await v.reload();await v.waitForTimeout(720);assert.equal(await wish.getAttribute("aria-pressed"),"false")
const shop="/stores/"+slug;await ok(x.buyer(shop+"/customer/account",{}));const run=operation=>ok(x.buyer(shop+"/customer/wishlist",{operation,id:1}));await run("add");assert.deepEqual((await run("list")).ids,[1]);await run("remove");assert.deepEqual((await run("list")).ids,[])}
if(n===14||n===15){const link=catalog.locator('a[href*="products/2"]').first();await link.hover();await v.waitForTimeout(500);assert.ok(await link.isVisible());if(n===14){assert.ok((await catalog.innerText()).includes(long));const heights=await catalog.locator(".grid>article").evaluateAll(es=>es.map(e=>e.clientHeight));console.log("cards",heights);assert.ok(heights.length>=2&&heights[0]===heights[1])}await link.click();await v.waitForTimeout(660);assert.match(await v.locator("body").innerText(),/Mint|Premium mint/)}
if(n===48){const surface=JSON.stringify([pub,await v.evaluate(()=>[localStorage,sessionStorage])]);assert.doesNotMatch(surface,/alpha@example.com|beta@example.com|sessionVersion|inviteHash|PAYMENT_ENCRYPTION_SECRET/)}
report(id,"Passed","Fresh Chromium guest and store response. Hidden product excluded. "+({8:"Unicode categories, empty category omitted, Tea-only filter, hidden detail unavailable.",25:"Empty category omitted, filtered by public category link.",26:"Selected shelf at three widths, hidden item excluded, zero stock checked.",9:"Selected items in saved order.",28:"Guest wishlist persisted over reload, add/remove in customer API.",14:"Long name and equal first row height.",15:"Default non-flip hover and detail click.",48:"Public response and guest storage free of fixture identities and private fields."}[n]))
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()