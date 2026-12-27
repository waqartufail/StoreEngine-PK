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
import {themes} from "../src/themes.js";import {setup} from "../../cloudflare/merchantFixture.mjs";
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
if(u.origin!==base)return route.abort();if(!u.pathname.startsWith("/api/")&&r.method()==="GET")return route.continue();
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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan,slug,...(plan===null?{tierOnboarding:true,tierTrialUsed:false,planSelectionRequired:true,expiresAt:null}:{expiresAt:new Date(Date.now()-60000).toISOString()})});bySlug.set(slug,x);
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

for(const id of ["E2E-R007-T02"]){
let a,b;try{const trial=false;a=await fixture(id.toLowerCase(),"Launch");const {x,token,p}=a;p.setDefaultTimeout(3300)
const read=()=>api("/admin/plans",token)
for(const name of ["Launch","Momentum"])assert.equal((await x.api("/owner/plans","PUT",{action:"Edit",name,fee:1000,days:30,freeDays:7},x.executive)).code,200)
let writes=0;p.on("request",r=>{if(r.url().includes("subscription-")&&r.method()!=="GET")writes++})
if(!trial)await p.route("**/api/admin/subscription-renewal",r=>r.request().method()!=="GET"?r.fallback():r.fulfill({json:{requested:false,options:[{providerId:"synthetic",adapterId:"safepay",plan:"Launch",currency:"PKR",fee:1000,interval:"MONTH",providerName:"Safepay"}]}}))
await p.reload();await p.waitForTimeout(990);await p.locator(".bzPlanComparison").waitFor()
console.log("UI",id,(await p.locator("body").innerText()).slice(0,220),(await read()).paymentMethods.length)
if(trial){assert.ok((await read()).trialEligible);p.on("dialog",d=>d.accept());await p.getByRole("button",{name:/Start for Free/}).first().click();await p.waitForTimeout(1200);const cur=await x.current();assert.equal(cur.plan,"Launch");assert.ok(Math.abs(Date.parse(cur.expiresAt)-Date.now()-7*86400000)<60000)
b=await loginAgain(a);await show(b,"plans");const fresh=await api("/admin/plans",b.token);assert.ok(!fresh.trialEligible);assert.equal(fresh.currentPlan.name,"Launch");const r=await x.api("/admin/start-tier-trial","POST",{name:"Momentum"},b.token);assert.ok([400,403,409].includes(r.code));assert.equal((await x.current()).expiresAt,cur.expiresAt)
report(id,"Passed","Eligible Launch trial via UI, seven-day expiration, second login and repeat Momentum trial refused without extending term.")}
else{const box=p.locator(".bzAutoRenewalPanel input[type=checkbox]");for(const name of ["Momentum","Launch"]){await p.locator(".bzFlipGrid article").filter({hasText:name}).first().locator("button.secondary").click();assert.equal(await box.count(),0);await p.getByRole("button",{name:"Continue to payment"}).click();if(name==="Momentum"){assert.equal(await box.count(),0);await p.getByRole("button",{name:"Cancel",exact:true}).last().click();continue}
assert.ok(!await box.isChecked());await box.check();await p.locator(".bzAutoRenewalPanel select").selectOption({index:1});assert.ok(await p.getByRole("button",{name:"Authorize recurring payment"}).isEnabled());assert.ok(!await p.getByRole("button",{name:"Send for payment verification"}).isEnabled());
const route="**/api/admin/subscription-renewal",auth=p.getByRole("button",{name:"Authorize recurring payment"});let requests=[]
p.once("dialog",d=>d.dismiss());await auth.click();await p.waitForTimeout(300);assert.equal(writes,0)
await p.route(route,async r=>{const body=r.request().postDataJSON();requests.push(body);return r.fulfill({status:503,json:{message:"Temporary failure"}})},{times:1});p.once("dialog",d=>d.accept());await auth.click();await p.waitForTimeout(400);assert.deepEqual(requests,[{requested:true}]);assert.equal((await api("/admin/subscription-renewal",token)).requested,false)
await p.route(route,async r=>{const body=r.request().postDataJSON();requests.push(body);if(!body.action)return r.fallback();return r.fulfill({status:409,json:{message:"Provider authorization simulated separately"}})})
p.once("dialog",d=>d.accept());await auth.click();await p.waitForTimeout(1200);assert.equal(requests.length,3);assert.deepEqual(requests[1],{requested:true});assert.deepEqual(requests[2],{action:"start",plan:"Launch",providerId:"synthetic",fee:1000,confirm:true});assert.equal((await api("/admin/subscription-renewal",token)).requested,true);assert.equal((await api("/admin/subscription-payments",token)).length,0)
}}
{
const {applyRenewalEvent,reserveRenewal,setRenewalPreference,renewalOptions}=await import("../../cloudflare/subscriptionRenewal.mjs")
const providerId=crypto.randomUUID(),verifiedAt=new Date().toISOString(),env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:crypto.randomUUID()+crypto.randomUUID()}
const shop={id:1,plan:"Launch",status:"Active",businessCountry:"PK",expiresAt:new Date(Date.now()-5000).toISOString()}
const mapping={providerId,adapterId:"safepay",plan:"Launch",providerPlanId:"plan_12345678",currency:"PKR",interval:"MONTH",amount:100000,tierDays:30,verifiedAt,providerVersion:verifiedAt,reviewedAt:verifiedAt}
const state={customPlans:[{name:"Launch",days:30}],planFees:[{name:"Launch",fee:1000}],platformRenewalPlans:[mapping],paymentProviders:[{id:providerId,name:"Safepay",adapterId:"safepay",environment:"sandbox",credentialVault:{},updatedAt:verifiedAt,connectionVerifiedAt:verifiedAt}],planPaymentMethods:[{kind:"custom-"+providerId,providerId,enabled:true,type:"api"}]}
const body={plan:"Launch",fee:1000,confirm:true,providerId};assert.equal(renewalOptions(state,env).length,1);assert.equal(renewalOptions(state,x.env).length,0)
const reserve=()=>reserveRenewal(state,shop,body,env)
assert.throws(reserve,/consent/);setRenewalPreference(shop,true);const {reference}=reserve();assert.throws(reserve);const c=shop.subscriptionRenewal.contract;c.status="Checkout issued"
const start=Math.floor(Date.now()/1000)*1000,end=start+30*86400000
const e={token:"evt_12345678",type:"subscription.payment.succeeded",created_at:{seconds:start/1000},data:{reference,id:"sub_12345678",plan_id:"plan_12345678",amount:100000,currency:"PKR",status:"ACTIVE",transaction_status:"COMPLETE",transaction_id:"txn_12345678",current_billing_cycle:1,current_period_start_date:{seconds:start/1000},current_period_end_date:{seconds:end/1000}}};
assert.equal(applyRenewalEvent(shop,e,start).ok,true);assert.equal(applyRenewalEvent(shop,e,start).duplicate,true);assert.equal(applyRenewalEvent(shop,{...e,token:"evt_12345679"},start).duplicate,true);assert.equal(c.cycle,1);assert.equal(shop.expiresAt,new Date(end).toISOString());applyRenewalEvent(shop,{...e,type:"subscription.canceled",token:"evt_12345680"},start);assert.equal(c.status,"Cancelled");assert.equal(shop.expiresAt,new Date(end).toISOString())
}
report(id,"Passed","Isolated Safepay simulation only. QA release module in DEV sandbox mode required consent, denied second reservation, applied one cycle after duplicate event and duplicate cycle, preserved paid term after cancellation. Deployed QA frontend, isolated Worker. Verified explicit consent, dismissal, failed opt-in prevented start, confirmed retry persisted preference before single start. Isolated provider option, QA mandate unsupported, zero real charges.")}
catch(e){report(id,"Partial",e.stack.slice(0,255));process.exitCode=1}finally{await a?.p.close()}}
await browser.close()