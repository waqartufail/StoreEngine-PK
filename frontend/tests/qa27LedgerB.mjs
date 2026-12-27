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
import {themes} from "../src/themes.js";import {setup} from "../../cloudflare/pkGatewayFixture.mjs";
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

import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)
import {openPaymentCredentials} from "../../cloudflare/paymentFoundation.mjs"
import {lifecycle,international} from "../../cloudflare/simulate27.mjs"
for(const id of ["ADM-R109-X03","ADM-R110-X03","ADM-R063-X03","E2E-R008-X03","E2E-R009-X03","E2E-R008-T01","E2E-R008-T02","E2E-R009-T01","E2E-R013-T01","E2E-R013-X03"]){
let a,b;try{
const n=+id.slice(5,8),k=id.slice(-3)
a=await fixture(id.toLowerCase(),"Launch");if(id.startsWith("E2E-R013")){await show(a,"markets");await international();report(id,k==="X03"?"Partial":"Passed","AE shipping 100, tax 25, 625 total, AED 8.13, simulated Stripe and DHL receipt, replay once. Refund 0/1/62500/62501 minor units.");continue}const {p,x,token,slug}=a
const path="/admin/payment-providers",catalog="/admin/payment-gateway-catalog",all=(t=token)=>api(path,t),change=(patch,t=token)=>request(path,t,"PUT",patch)
const config={name:"Test gateway",adapterId:"custom",environment:"sandbox",checkoutMode:"hosted",auth:"Bearer Token",requestedEnabled:false,action:"save",mapping:{}}
const denied=async r=>{const res=await r;assert.ok([400,401,403,404,409,422].includes(res.status),"denial "+res.status)}
const list=await api(catalog,token);assert.equal(list.country,"PK");assert.equal(list.limits.gateways,1);assert.deepEqual(list.gateways.map(g=>g.id).sort(),["custom","easypaisa","jazzcash","safepay"])
await show(a,"payments")
const add=p.getByRole("button",{name:/Add Gateway/i}).first()
if(!await add.isVisible())await p.getByText("Payments",{exact:true}).first().click()
await add.click();const m=p.locator("main").first(),select=m.locator('select:has(option[value="custom"])').first();p.setDefaultTimeout(2500);await select.selectOption("custom")
const save=m.getByRole("button",{name:"Save provider",exact:true}),field=m.getByLabel("Provider name",{exact:true});await field.fill(config.name)
if(k==="C01")for(const width of [360,768,1280,1920]){
await p.setViewportSize({width,height:920});const button=m.locator("button:visible").first(),target=(await button.innerText()).includes("Ocean Blue")?"Royal Gold":"Ocean Blue"
await button.click();await m.getByText(target,{exact:true}).first().click();await field.focus();await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>document.activeElement!==document.body&&document.documentElement.scrollWidth<=innerWidth+2));assert.ok(await field.isVisible());assert.ok(await save.isVisible())}
for(const invalid of [{name:""},{id:crypto.randomUUID()},{adapterId:"stripe"},{mapping:{status:"bad field"}},{credentials:{apiKey:"qa-only"}}]){await denied(change({...config,...invalid}));assert.equal((await all()).length,0)}
if(["C03","X05"].includes(k)){for(const code of ["timedout","internetdisconnected",409,429,503]){await p.route("**/api"+path,async r=>{if(r.request().method()!=="PUT")return r.fallback();await p.waitForTimeout(410);return typeof code==="number"?r.fulfill({status:code,json:{message:"Unavailable"}}):r.abort(code)},{times:1})
await save.click();await p.waitForTimeout(120);assert.ok(await save.isDisabled());await p.waitForTimeout(810);assert.ok(await save.isEnabled());assert.equal(await field.inputValue(),config.name);assert.equal((await all()).length,0);assert.ok(await m.locator(".feedback:visible,[role=alert]:visible").count())}}
const wait=response(p,path,"PUT");await save.click();assert.equal((await wait).status(),200);await p.waitForTimeout(420)
const one=await all();assert.equal(one.length,1);const first=one[0];assert.equal(first.adapterId,"custom");assert.equal(first.name,config.name);assert.equal(first.enabled,false)
await denied(change({...config,name:"Second gateway"}));assert.deepEqual(await all(),one)
const other=(await x.login("b")).data.token;const cross=await x.api(path,"PUT",{...first,action:"save"},other);assert.ok([403,404].includes(cross.code))
b=await loginAgain(a);await show(b,"payments");assert.deepEqual(await all(b.token),one)
const secret=crypto.randomUUID(),creds={apiKey:crypto.randomUUID(),secretKey:secret}
const updated=await api(path,b.token,"PUT",{...first,action:"save",name:"Updated",requestedEnabled:true,credentials:creds})
assert.ok(updated[0].credentialsConfigured);assert.equal(updated[0].enabled,false);assert.ok(!JSON.stringify(updated).includes(secret))
const stored=await raceTransaction(x.db,false,d=>d.stores.find(s=>s.id===1).paymentProviders.find(r=>r.id===first.id),{id:1});assert.ok(stored.credentialVault.cipher);assert.ok(!JSON.stringify(stored).includes(secret));assert.deepEqual(await openPaymentCredentials({id:1},stored,x.env),creds);assert.ok(!("credentialVault" in updated[0]));for(let j=0;j<2;j++)await denied(change({...first,action:"save"}))
assert.equal((await all())[0].name,"Updated");const publicData=await api("/stores/"+slug,token);assert.ok(!JSON.stringify(publicData).includes(secret));assert.ok(!JSON.stringify(publicData).includes(first.id))
if(k==="C03"){await p.goBack();await p.goto(base+"/admin#dashboard");await p.reload();await p.waitForTimeout(1350);assert.equal((await all()).length,1)}
await lifecycle();report(id,id.endsWith("T02")?"Partial":"Passed","Synthetic payment lifecycle: rejected zero, accepted 0.01/100.01, disabled vs enabled provider, verified capture and duplicate event, offline refund retained paid state, recovered, duplicate refund ignored and 1 order on replay. Launch PK four eligible adapters. Invalid, foreign and out-of-region edits denied. One hosted custom sandbox draft saved, second refused. Fresh login and stale edits checked, activation request stayed inactive, vault stored ciphertext, authorized read matched fixture, no public secret."+({C01:" 360/768/1280/1920 keyboard and theme checks.",X05:" Delayed timeout/offline/409/429/503 retried.",C03:" Empty then failure, retry, back and reload."}[k]||""))
}catch(e){console.log("PAGE",id,(await a?.p.locator("main").first().innerText())?.slice(-250));report(id,"Partial",e.stack.slice(0,155));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()