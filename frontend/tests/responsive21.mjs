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
async function fixture(letter){
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan:"Apex",slug});bySlug.set(slug,x);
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


import {adminTabLabels as labels} from '../../checkout-service/packageNavigation.mjs';
const cases=[["ADM-R001-X06","dashboard"],["ADM-R002-X06","plans"],["ADM-R005-X06","launchStudioJourney"],["ADM-R006-X06","products"],["ADM-R007-X06","details"],["ADM-R008-X06","warehouses"],["ADM-R010-X06","orders"],["ADM-R011-X06","manualOrders"],["ADM-R012-X06","fraud"],["ADM-R013-X06","pos"],["ADM-R014-X06","customers"],["ADM-R015-X06","support"],["ADM-R016-X06","wholesale"],["ADM-R017-X06","headerDesigner"],["ADM-R018-X06","designer"],["ADM-R019-X06","journey"],["ADM-R020-X06","customerAuth"],["ADM-R021-X06","menu"],["ADM-R022-X06","store"],["ADM-R023-X06","businessTemplates"],["ADM-R024-X06","hero"],["ADM-R025-X06","collections"],["ADM-R026-X06","featured"],["ADM-R027-X06","collectionDesigner"],["ADM-R028-X06","wishlistDesigner"],["ADM-R029-X06","productDiscovery"],["ADM-R030-X06","siteAppearance"],["ADM-R031-X06","sectionAnimations"],["ADM-R032-X06","designSchedule"],["ADM-R033-X06","mobileTesting"],["ADM-R034-X06","catalog"],["ADM-R035-X06","story"],["ADM-R036-X06","footer"],["ADM-R037-X06","languages"],["ADM-R038-X06","storeSeo"],["ADM-R039-X06","productSeo"],["ADM-R040-X06","categorySeo"],["ADM-R041-X06","collectionSeo"],["ADM-R042-X06","technicalSeo"],["ADM-R043-X06","redirectSeo"],["ADM-R044-X06","robotsSeo"],["ADM-R045-X06","analyticsSeo"],["ADM-R046-X06","tagManager"],["ADM-R047-X06","keywordTracking"],["ADM-R048-X06","bulkSeo"],["ADM-R049-X06","searchConsole"],["ADM-R050-X06","performanceSeo"],["ADM-R051-X06","healthSeo"],["ADM-R052-X06","blogSeo"],["ADM-R053-X06","promotions"],["ADM-R054-X06","campaigns"],["ADM-R055-X06","newsletter"],["ADM-R056-X06","campaignReport"],["ADM-R057-X06","abandoned"],["ADM-R058-X06","marketingAutomation"],["ADM-R059-X06","growthRewards"],["ADM-R060-X06","giftCards"],["ADM-R061-X06","shipping"],["ADM-R062-X06","markets"],["ADM-R063-X06","payments"],["ADM-R064-X06","salesReports"],["ADM-R065-X06","profitLoss"],["ADM-R066-X06","productPerformance"],["ADM-R067-X06","acquisitionReports"],["ADM-R068-X06","conversionReports"],["ADM-R069-X06","averageOrderValue"],["ADM-R070-X06","trafficSources"],["ADM-R071-X06","abandonedReports"],["ADM-R072-X06","returningCustomers"],["ADM-R073-X06","customReportBuilder"],["ADM-R074-X06","traffic"],["ADM-R075-X06","cookieConsent"],["ADM-R076-X06","domainPayment"],["ADM-R077-X06","domainConfig"],["ADM-R078-X06","appMarketplace"],["ADM-R079-X06","developerCenter"],["ADM-R080-X06","publicApi"],["ADM-R081-X06","webhooks"],["ADM-R082-X06","aiCenter"],["ADM-R083-X06","publish"],["ADM-R084-X06","profile"],["ADM-R085-X06","staffAccess"],["ADM-R086-X06","platformSupport"],["ADM-R087-X06","mobileApp"]];
for(const [id,tab] of cases.slice(+process.argv[2],+process.argv[3])){
let step="initial";try{for(const empty of [true,false]){
const root = await mkdtemp(join(tmpdir(), "buildzy-qa07b-zoom-")),
            ext = join(root, "ext");
        let ctx;
        
        
            await mkdir(ext);
            await writeFile(join(ext, "manifest.json"), JSON.stringify({
                manifest_version: 3,
                name: "Buildzy Canvas local QA zoom",
                version: "1.0.0",
                permissions: ["tabs"],
                background: {
                    service_worker: "worker.js"
                }
            }));
            await writeFile(join(ext, "worker.js"), "chrome.runtime.onInstalled.addListener(()=>{});");
            ctx = await chromium.launchPersistentContext(join(root, "profile"), {
                channel: "chromium",
                headless: true,
                args: ["--no-sandbox", "--disable-extensions-except=" + ext, "--load-extension=" + ext],
                hasTouch:true,viewport: {
                    width: 1280,
                    height: 900
                }
            });
            const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", {
                    timeout: 9000
                }),
                p = ctx.pages()[0] || await ctx.newPage();

try{
const errors=[];p.on('pageerror',e=>errors.push(e.message));const slug="ua"+run+"-"+tab.toLowerCase()+Number(empty);const x=await setup({plan:"Apex",slug,...(empty?{}:{name:"QA "+"Large store ".repeat(5)})});bySlug.set(slug,x);const token=await sign(x,p);
if(!empty){const product=await api("/admin/products",token,"POST",{name:"Tea "+"green leaf ".repeat(7),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"});await api("/stores/"+slug+"/orders",null,"POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}]})}
await p.goto(base+"/admin#dashboard");await p.locator(".merchantShell").waitFor({state:"attached"});await p.waitForTimeout(430);await p.evaluate(tab=>location.hash=tab,tab);await p.waitForTimeout(500);
const main=p.locator("main").first();const heading=await main.locator("h1").first().innerText();assert.equal(heading,labels[tab],"wrong tab "+heading+" expected "+labels[tab]);const origin=base;
const setZoom = async value => sw.evaluate(async ({
                origin,
                value
            }) => {
                const tabs = await chrome.tabs.query({});
                const tab = tabs.find(t => t.url?.startsWith(origin));
                if (!tab) throw Error("QA tab unavailable");
                await chrome.tabs.setZoom(tab.id, value);
                return chrome.tabs.getZoom(tab.id);
            }, {
                origin,
                value
            });
            const dpr=await p.evaluate(()=>devicePixelRatio);for(const z of [1,2]){assert.equal(await setZoom(z),z);await p.waitForFunction(v=>Math.abs(devicePixelRatio-v)<0.05,dpr*z);for(const width of [320,390,768,1280,1920]){await p.setViewportSize({width:width*z,height:900*z});assert.equal(await p.evaluate(()=>innerWidth),width);
step=[empty,width,z].join("/");const target=main.locator("button:visible:not(:disabled),input:visible:not(:disabled),select:visible").first();await target.focus({timeout:1600});await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>document.activeElement!==document.body),"focus lost");await main.locator("h1").first().tap({timeout:1600});
const issue=await p.evaluate(themes=>{for(const zoom of [1])for(const t of themes){const root=document.documentElement;root.style.zoom=zoom;root.dataset.storeTheme=t.id;for(const [k,v] of Object.entries(t.vars))root.style.setProperty("--"+k,v);const excess=root.scrollWidth-root.clientWidth;if(excess>2)return [zoom,t.id,excess,root.scrollWidth,root.clientWidth]}document.documentElement.style.zoom=1;return null},themes);assert.ok(!issue,"width "+width+" overflow "+JSON.stringify(issue))}
}assert.deepEqual(errors,[]);
}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
report(id,"Passed",tab+" keyboard focus and touch on baseline and long-content seeded merchant. Five effective widths 320–1920 at native 100% and 200%, all theme tokens, page bounds and exceptions. Layout and interaction scope only.")
}catch(e){report(id,"Partial",tab+" "+step+" "+e.message.slice(0,140));process.exitCode=1}}
