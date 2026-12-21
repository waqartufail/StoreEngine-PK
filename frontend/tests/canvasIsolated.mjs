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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan:tab==="domainPayment"?"Momentum":"Apex",slug});bySlug.set(slug,x);
 const p=await browser.newPage({viewport:{width:1280,height:900}});const token=await sign(x,p);
const f={slug,x,p,token};fixtures.push(f);await p.goto(base+"/admin#dashboard");return f}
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
import {gatewayCatalog} from "../../checkout-service/paymentCatalog.mjs";const cases=[["ADM-R096-X06","Safepay"],["ADM-R097-X06","Stripe"],["ADM-R098-X06","PayPal"],["ADM-R099-X06","Adyen"],["ADM-R100-X06","JazzCash"],["ADM-R101-X06","Easypaisa"],["ADM-R102-X06","Razorpay"],["ADM-R103-X06","PayTabs"],["ADM-R104-X06","PayU"],["ADM-R105-X06","Cashfree"],["ADM-R106-X06","Telr"],["ADM-R107-X06","HyperPay"],["ADM-R108-X06","Moyasar"],["ADM-R109-X06","Custom gateways"],["ADM-R110-X06","Add Gateway"],["ADM-R088-X06","Google Merchant Center"],["ADM-R089-X06","Facebook & Instagram"],["ADM-R090-X06","Amazon"],["ADM-R091-X06","TikTok Shop"],["ADM-R092-X06","eBay"],["ADM-R093-X06","Daraz"],["ADM-R094-X06","Custom channels"],["ADM-R095-X06","Add Channel"]];
for(const [id,label] of cases){
const n=Number(id.slice(5,8)),tab=n<96?"commerceChannels":"payments";let step="initial";try{for(const empty of [true,false]){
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
if(n>=96&&n<=109){const provider=gatewayCatalog[n-96];const body={action:"save",adapterId:provider.id,name:provider.id==='custom'?'Example gateway':provider.name,environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"},credentials:{apiKey:"fixture-key",secretKey:crypto.randomUUID()}};await api('/admin/payment-providers',token,"PUT",body)}
if(n===94)await api("/admin/channel-requests",token,"PUT",{action:'add',name:"Tea channel",mode:"request",website:"https://tea.example",capabilities:['orders']});
if(!empty){const product=await api("/admin/products",token,"POST",{name:"Tea "+"green leaf ".repeat(7),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"});await api("/stores/"+slug+"/orders",null,"POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}]})}
await p.goto(base+"/admin#dashboard");await p.locator(".merchantShell").waitFor({state:"attached"});await p.waitForTimeout(430);await p.evaluate(tab=>location.hash=tab,tab);await p.waitForTimeout(500);
const main=p.locator("main").first();const heading=await main.locator("h1").first().innerText();const group=p.locator('.merchantNavGroup[data-module="'+(n<96?'channels':'payments')+'"]');const toggle=group.locator('.merchantGroupToggle');if(await toggle.getAttribute("aria-expanded")==="false")await toggle.evaluate(el=>el.click());
const targetName=n===94?"Tea channel":n===109?"Example gateway":label;const choice=group.locator(".merchantSubmenu button").filter({hasText:targetName}).first();if(!await choice.count())console.log("MENU",n,await group.innerText());await choice.evaluate(el=>el.click(),null,{timeout:3000});await p.waitForTimeout(500);assert.equal(await choice.getAttribute("aria-pressed"),"true");assert.ok((await main.innerText()).length>40);const origin=base;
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
step=[empty,width,z].join("/");const target=main.locator("button:visible:not(:disabled),input:visible:not(:disabled),select:visible").first();await target.focus({timeout:9000});await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>document.activeElement!==document.body),"focus lost");await main.locator("h1").first().tap({timeout:9000});
const issue=await p.evaluate(themes=>{for(const zoom of [1])for(const t of themes){const root=document.documentElement;root.style.zoom=zoom;root.dataset.storeTheme=t.id;for(const [k,v] of Object.entries(t.vars))root.style.setProperty("--"+k,v);const excess=root.scrollWidth-root.clientWidth;if(excess>2)return [zoom,t.id,excess,root.scrollWidth,root.clientWidth]}document.documentElement.style.zoom=1;return null},themes);assert.ok(!issue,"width "+width+" overflow "+JSON.stringify(issue))}
}assert.deepEqual(errors,[]);
}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
report(id,"Passed",label+" synthetic channel or gateway, "+tab+" keyboard focus and touch on baseline and long-content seeded merchant. Five effective widths 320–1920 at native 100% and 200%, all theme tokens, page bounds and exceptions. Layout and interaction scope only.")
}catch(e){report(id,"Partial",tab+" "+step+" "+e.message.slice(0,140));process.exitCode=1}}
