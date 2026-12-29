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
for(const id of ["WEB-R007-X06","WEB-R007-X03","WEB-R008-X03","WEB-R011-X03"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"dashboard");
const url=base+"/store/"+slug,shop="/stores/"+slug,product=async()=>(await api("/admin/products",token))[0],edit=async patch=>admin("products/1",{...await product(),...patch},"PUT")
const v=await browser.newPage({hasTouch:true});b={p:v};await wire(v,x,null);await v.goto(url+"/products/99");await v.waitForTimeout(630);assert.match(await v.locator("body").innerText(),/not found|unavailable/i)
const variants=["S Red","S Green","L Red","L Green"].map((label,i)=>({id:"v"+i,label,sku:"TEA"+i,stock:[0,1,2,3][i],imageUrl:""}))
await edit({stock:0});await edit({variants,stock:6,variantOptionName:"Size and color",netUnit:"g",netQuantity:250,weightKg:2})
const q=await settings(a);await api("/admin/settings",token,"PUT",{version:q.version,config:{...q.config,shipping:{...q.config.shipping,homeCity:"Lahore",homeCityCharge:200,outCityCharge:200,baseCharge:200,includedWeight:1,extraPerKg:50}}})
const detail=url+"/products/1",select=v.locator(".bzVariantSelector select").first(),add=v.getByRole("button",{name:/Add to bag/i}).first()
if(k==="X05"){for(const code of ["timedout","internetdisconnected",409,429,503]){await v.route("**/api"+shop,async r=>{await v.waitForTimeout(310);return typeof code==="number"?r.fulfill({status:code,json:{message:"Unavailable"}}):r.abort(code)},{times:1});await v.goto(detail);await v.waitForTimeout(540);assert.ok(!await add.isVisible())}}
await v.goto(detail);await select.waitFor({timeout:3400});assert.equal(await select.inputValue(),"");assert.ok(await add.isDisabled());assert.ok(await select.locator('option[value=v0]').evaluate(o=>o.disabled))
const buy=(variantId,quantity)=>x.api(shop+"/orders","POST",{...data,expectedTotal:750,items:[{productId:1,quantity,variantId}],requestId:crypto.randomUUID()})
for(const args of [["v0",1],["unknown",1],[null,1],["v1",0],["v1",2],["v1",.1]])assert.ok((await buy(...args)).code>=400)
const cdp=await v.context().newCDPSession(v);for(const width of [320,390,768,1280,1920]){await v.setViewportSize({width,height:890});await v.emulateMedia({colorScheme:width===768?"dark":"light"});await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});await select.focus();await v.keyboard.press("ArrowDown");await select.selectOption("v1");assert.equal(await select.inputValue(),"v1");await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1})}
if(id.endsWith("024-T06"))assert.match(await v.locator("body").innerText(),/250\s*g/i)
await add.tap();await v.waitForTimeout(320);if(!await select.isVisible())await v.keyboard.press("Escape");assert.ok(await add.isDisabled())
if(id==="LIVE-R024-T05"){const fresh=await settings(a);await api("/admin/brand",token,"PUT",{...fresh.brand,version:fresh.version,homepage:{...fresh.brand.homepage,layout:JSON.stringify({cardVariantMode:"checkbox"})}});await v.reload();const radio=v.locator(".bzVariantChecks input");await radio.nth(1).check({timeout:3300});await radio.nth(2).check();assert.equal(await v.locator(".bzVariantChecks input:checked").count(),1)}
if(true){await select.selectOption("v3");await add.tap();await v.waitForTimeout(340);await v.goto(url);console.log("CART",await v.locator("body").innerText().then(t=>t.slice(-200)));await v.getByRole("button",{name:/Bag .2/i}).first().click();const remove=v.getByRole("button",{name:"Remove",exact:true}).first(),inc=v.getByRole("button",{name:"Increase quantity"}).locator("visible=true")
const plus=v.locator('button[aria-label="Increase quantity"]:enabled').first();await plus.tap({timeout:3100})
for(const width of [320,390,768,1280,1920]){await v.setViewportSize({width,height:900});await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});await remove.focus();assert.ok(await remove.evaluate(e=>e===document.activeElement));await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1})}
await remove.tap({timeout:3000});await remove.tap({timeout:3000});await v.waitForTimeout(320);assert.ok(!await remove.isVisible())
assert.equal((await x.api(shop+"/customer/account","POST",{firebaseIdToken:"expired"})).code,401);assert.equal((await x.api(shop+"/missing","GET")).code,404)
assert.ok((await x.api(shop+"/orders","POST",{...data,items:[]})).code>=400)
const many=await ok(x.api(shop+"/orders","POST",{...data,requestId:crypto.randomUUID(),items:[{productId:1,variantId:"v2",quantity:1},{productId:1,variantId:"v3",quantity:1}],expectedTotal:1350}));assert.equal(many.total,1350);assert.ok(many.id)}
const sale=await ok(buy("v1",1));assert.equal(sale.shipping,250);assert.equal((await product()).variants[1].stock,0);c=await loginAgain(a);assert.equal((await api("/admin/orders",c.token)).length,2)
report(id,"Passed","Empty, one and two line orders. Invalid route/session denied. Cart increment, removal. Guest product detail, empty/zero-stock disabled, unknown variant and invalid quantity denied. Keyboard/touch 320–1920 and 2x pinch. One unit consumed once, 2 kg → 250 shipping. "+(k==="X05"?"Failed reads followed by fresh navigation.":id.includes("024-T05")?"Dropdown and single-choice radio presentation.":""))
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()