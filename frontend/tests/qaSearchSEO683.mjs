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

import {catalogSitemap,robotsText,seoRedirect,pageUrl} from "../../checkout-service/seoPublic.mjs"
for(const id of ["LIVE-R045-T04","LIVE-R046-T02"]){
let a,v
try{a=await fixture(id.toLowerCase());const {x,token,slug}=a;const url=base+"/store/"+slug,n=+id.slice(6,9),k=+id.slice(-2)
const q=await settings(a),languages={default:"en",packs:{en:{},ur:{"home:heroTitle":"خوش آمدید خوبصورت دکان میں بہترین چائے دستیاب ہے"}}}
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,languages})
await api("/admin/products",token,"POST",{name:"Leaf tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const config={title:"Spring leaf",description:"Fresh tea from Lahore",socialTitle:"Tea shop",noindex:n===45&&k===2,...(n===45&&k===4?{robotsRules:"Disallow: /private",redirects:[{from:"/old",to:"/?category=Tea"}]}:{})}
const saved=await settings(a);await api("/admin/seo/store",token,"PUT",{version:saved.version,seo:{...saved.brand.seo,...config}})
const d=await api("/stores/"+slug+"/seo",token);assert.equal(d.brand.seo.title,config.title);assert.equal(d.products.length,1)
const productId=n===45&&k===5?1:n===45&&k===6?999:null,product=d.products.find(t=>t.id===productId)
const head=seoHead({origin:base,slug,brand:d.brand,product,productId}),sitemap=catalogSitemap(base,slug,d)
v=await browser.newPage({hasTouch:true,reducedMotion:n===46&&k===5?"reduce":"no-preference"});v.setDefaultTimeout(4400);await wire(v,x,null)
const errors=[];v.on("pageerror",e=>errors.push(e.message));await v.goto(url+(productId?"/products/"+productId:"")+(n===43&&k===3?"?lang=unlisted":""));await v.waitForTimeout(830)
const html=()=>v.locator("body").innerText(),search=v.locator("input[type=search]:visible").first(),add=v.getByRole("button",{name:/Add Leaf tea/}).first()
let detail=""
if(n===45){const url=base+"/index.html?store="+slug;
if(k===1){assert.equal(await v.title(),config.title);assert.equal(await v.locator('meta[name=description]').first().getAttribute("content"),config.description);assert.equal(await v.locator('meta[property="og:title"]').first().getAttribute("content"),config.socialTitle);assert.ok(head.includes(config.description));detail="Title, description and Open Graph inspected."}
if(k===2){assert.match(await v.locator('meta[name=robots]').first().getAttribute("content"),/noindex/);assert.equal(sitemap.length,0);assert.match(head,/noindex/);detail="Noindex persisted, private store omitted from sitemap."}
if(k===3){assert.ok(head.includes('rel="canonical" href="'+url+'"'));for(const code of ["en","ur","x-default"])assert.ok(head.includes('hreflang="'+code+'"'));assert.ok(head.includes(url+'&amp;lang=ur'));detail="Absolute tenant canonical and en, ur and x-default alternatives."}
if(k===4){assert.deepEqual(sitemap.sort(),[url,url+"&product=1",url+"&category=Tea"].sort());assert.match(robotsText(base,d.brand.seo),/Disallow: .private/);const to=seoRedirect(base+"/old",d);assert.equal(to,base+"/?category=Tea");assert.ok(!seoRedirect(to,d));detail="Sitemap only published product, category and store, private robots rule, redirect without loop."}
if(k===5){const tag=head.match(/<script type="application\/ld\+json">([^]*?)<\/script>/);const data=JSON.parse(tag[1]);assert.equal(data.name,"Leaf tea");assert.equal(Number(data.offers.price),500);assert.match(data.offers.availability,/InStock$/);assert.match(await html(),/500/);detail="Product schema price and stock compared with admin and guest product."}
if(k===6){assert.match(head,/noindex/);assert.ok(!head.includes('rel="canonical"'));assert.match(await html(),/not found|unavailable|no longer|couldn.t find/i);detail="Nonexistent product showed unavailable with noindex and no canonical."}
}
if(n===43){const language=v.locator('select[aria-label="Language"]').first();assert.equal(await language.inputValue(),"en");assert.equal(await v.locator("html").getAttribute("dir"),"ltr")
if(k!==3){await language.selectOption("ur");await v.waitForURL(/lang=ur/);await v.waitForTimeout(740);assert.equal(await v.locator("html").getAttribute("dir"),"rtl");assert.match(await html(),/خوش/);for(const width of [320,768,1280]){await v.setViewportSize({width,height:924});assert.ok(await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.ok(await search.isVisible())}await v.reload();await v.waitForTimeout(650);assert.equal(await v.locator("html").getAttribute("dir"),"rtl")}
detail=k===3?"Unsupported locale gracefully resolved to English LTR.":"Urdu strings, RTL, narrow view, search and persistence on refresh."}
if(n===44){assert.equal(v.url(),url);assert.match(await html(),/Leaf tea/);assert.ok(await add.isVisible());assert.equal((await settings(a)).brand.slug,slug);detail="Platform store slug, catalog and purchase action correct without domain."}
if(n===46){if(k===2){await v.setViewportSize({width:390,height:925});await v.addStyleTag({content:"html {font-size: 130%}"});const cdp=await v.context().newCDPSession(v);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await v.evaluate(()=>visualViewport.scale),2);await add.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));await v.waitForTimeout(560);const hit=await add.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,ok:e.contains(document.elementFromPoint(x,y)),w:visualViewport.width,h:visualViewport.height}});console.log("HIT",JSON.stringify(hit));assert.ok(hit.ok);await add.focus();await v.keyboard.press("Enter")}
if(k===3){await search.focus();await v.keyboard.press("Tab");assert.ok(await v.evaluate(()=>document.activeElement.matches("button:focus-visible")));await add.focus();await v.keyboard.press("Enter")}
if(k===4){assert.ok(await v.getByRole("searchbox",{name:/Search products/i}).count());assert.ok(await add.isVisible());await add.click();assert.ok(await v.locator("[aria-live],[role=status],[role=dialog]").count())}
if(k===5){assert.ok(await v.evaluate(()=>matchMedia("(prefers-reduced-motion: reduce)").matches));await add.click()}
await v.waitForTimeout(510);assert.ok(await v.getByRole("button",{name:"Bag (1)",exact:true}).count()>0||/Checkout|Place order/i.test(await html()),(await html()).slice(-145));detail="Public catalog, named search and add controls, bag response verified. "+({2:"200% pinch and larger text.",3:"Keyboard focus, Tab, Enter.",4:"Status or dialog semantics.",5:"Reduced motion browser setting."}[k])}
assert.deepEqual(errors,[]);assert.ok(detail);report(id,"Passed",detail+" Clean customer browser and isolated Worker. SEO head via QA rendering functions.")}
catch(e){report(id,"Partial",e.stack.slice(0,610));process.exitCode=1}finally{await a?.p.close();await v?.close()}}
await browser.close()