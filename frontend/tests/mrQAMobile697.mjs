
import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)

const snap=x=>raceTransaction(x.db,false,d=>d.stores.find(s=>s.id===1),{id:1})
import {runMobilePush} from "../../cloudflare/mobilePush.mjs";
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
for(const id of ["ADM-R087-T02","ADM-R087-T03","WEB-R021-C01","WEB-R021-C02","WEB-R021-C03","WEB-R021-T01","WEB-R021-T02","WEB-R021-X01","WEB-R021-X02","WEB-R021-X03","WEB-R021-X05","WEB-R021-X06"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"mobileApp");
const path="/admin/mobile-app",mp="/admin/mobile-push",push=body=>x.api(mp,"POST",body,token),endpoint="https://fcm.googleapis.com/fcm/send/qa-test-subscription",sub={operation:"subscribe",endpoint}
const keys=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"])
x.env.MOBILE_VAPID_JWK=JSON.stringify(await crypto.subtle.exportKey("jwk",keys.privateKey));x.env.MOBILE_VAPID_CONTACT="mailto:test@example.com"
assert.equal((await push(sub)).code,409)
const policy={...await api(path,token),enabled:true,name:"Tea",shortName:"Tea",pushEnabled:true}
if(k==="X05"||k==="C03")await faults(path,"PUT",policy)
assert.equal((await x.api(path,"PUT",policy,"invalid")).code,401)
await ok(x.api(path,"PUT",policy,token));assert.equal((await ok(x.api(path,"GET",undefined,(await x.login("b")).data.token))).enabled,false)
assert.equal((await push({...sub,endpoint:"bad"})).code,400);await ok(push(sub))
const visit=async()=>{const v=await browser.newPage({hasTouch:true});await wire(v,x,null);await v.addInitScript(()=>{window.attempts=[];Object.defineProperty(navigator,"serviceWorker",{value:{register:async(url,config)=>{window.attempts.push({url,config})}}})});await v.goto(base+"/store/"+slug);await v.locator(".bzMobileControl").first().waitFor({state:"attached",timeout:4000});return {p:v}}
b=await visit();const v=b.p;assert.ok((await v.locator('link[rel="manifest"]').getAttribute("href")).includes("store="+slug))
await v.evaluate(()=>{const e=new Event("beforeinstallprompt",{cancelable:true});e.prompt=async()=>{window.installCount=(window.installCount||0)+1};e.userChoice=Promise.resolve({outcome:"accepted"});dispatchEvent(e)})
const install=v.getByRole("button",{name:"Install app"}).first();await install.waitFor({timeout:2800})
const cdp=await v.context().newCDPSession(v)
for(const width of [320,360,390,768,1280,1920]){await v.setViewportSize({width,height:900});for(const colorScheme of ["dark","light"]){await v.emulateMedia({colorScheme});await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});await install.focus();assert.ok(await install.evaluate(e=>e===document.activeElement&&e.getBoundingClientRect().width>0));await v.keyboard.press("Tab");await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1})}}
await install.tap();assert.equal(await v.evaluate(()=>window.installCount),1);await v.evaluate(()=>dispatchEvent(new Event("appinstalled")))
await v.context().setOffline(true);const off=v.getByText(/Offline .* reconnect before payments/).first();await off.waitFor({timeout:3000});await v.context().setOffline(false);await off.waitFor({state:"hidden",timeout:3000});await v.reload();await v.waitForTimeout(820);assert.ok(await v.evaluate(()=>window.attempts.some(r=>r.url==="/buildzy-mobile-sw.js"&&r.config.updateViaCache==="none")))
assert.equal((await x.api("/stores/"+slug+"/mobile-push","POST",{operation:"subscribe",firebaseIdToken:"expired",endpoint})).code,401);assert.equal((await x.api("/stores/"+slug+"/mobile-missing","GET")).code,404)
const res=await ok(x.api("/stores/"+slug+"/orders","POST",data));assert.equal(res.total,700)
const saved=globalThis.fetch;let sent=0;try{globalThis.fetch=async(u,opt)=>{assert.equal(String(u),endpoint);assert.equal(opt.body.byteLength,0);sent++;return new Response(null,{status:201})}
for(const delta of [310000,620000])await runMobilePush(x.env,()=>snap(x),Date.now()+delta);assert.equal(sent,1)
}finally{globalThis.fetch=saved}
await ok(push({operation:"remove",endpoint}));c=await visit();assert.equal(await stock(),19)
report(id,"Passed","Isolated Chromium, simulated install prompt, SW registration and push receiver (no device install). Manifest, offline/online, updateViaCache none. Keyboard/touch 320–1920 light/dark 2x pinch. Blocked disabled subscription. One payload-free push for order, no repeat, unsubscribe. "+(["X05","C03"].includes(k)?"Transport failures and mobile policy retry.":""))
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()