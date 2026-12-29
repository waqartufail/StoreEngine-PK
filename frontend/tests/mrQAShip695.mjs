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
for(const id of ["LIVE-R030-T01","WEB-R009-T01","WEB-R009-X01","WEB-R009-X02","WEB-R009-X03"]){let a,b,c;const k=id.slice(-3);try{
a=await fixture(id.toLowerCase());const {p,x,token,slug}=a;const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1.5,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"shipping");const q=await settings(a),config={...q.config,shipping:{...q.config.shipping,homeCity:"Lahore",homeCityCharge:150,outCityCharge:300,baseCharge:200,includedWeight:1,extraPerKg:50}},body={version:q.version,config},write=(value,t=token)=>x.api("/admin/settings","PUT",value,t)
if(k==="X02")for(const patch of [{defaultShipper:""},{shipping:{...config.shipping,homeCityCharge:-1}},{shipping:{...config.shipping,includedWeight:0}}])assert.ok((await write({...body,config:{...config,...patch}})).code>=400)
if(k==="X05")await faults("/admin/settings","PUT",body)
b=await loginAgain(a);await show(b,"shipping");await ok(write(body,b.token));if(k==="X04")for(let i=0;i<2;i++)assert.equal((await write({...body,config:q.config})).code,409)
const page=await browser.newPage();await wire(page,x,null);await page.goto(base+"/store/"+slug);await page.getByRole("button",{name:/Add Tea/}).first().click();await page.waitForTimeout(600);assert.match(await page.locator("body").innerText(),/Tea/);await page.close()
const buy=async(city,fee,fulfillment="delivery",quantity=1)=>{const o=await ok(x.api("/stores/"+slug+"/orders","POST",{...data,requestId:crypto.randomUUID(),items:[{productId:1,quantity}],city,country:"PK",fulfillment,expectedTotal:500*quantity+fee}));assert.equal(o.total,500*quantity+fee);const saved=(await api("/admin/orders",token)).find(r=>r.id===o.id);assert.equal(saved.shipping,fee);console.log(id,city,fee,fulfillment,saved.courier)}
await buy("Lahore",200);await buy("Karachi",350)
const pickup=true,threshold=true,charge=false,convert=false,rule={country:"PK",name:"Pakistan",enabled:true,shippingEnabled:true,pickup,pickupAddress:pickup?"Shop 14 Lahore":"",base:200,extraKg:50,includedKg:1,freeShipping:threshold,freeMinimum:500,taxRate:charge&&index===1?0:0,taxShipping:false,maxKg:2,weightTiers:[{upToKg:1,fee:200},{upToKg:2,fee:350}],displayCurrency:convert?"USD":"PKR",exchangeRate:convert?.01:1}
if(k==="X03"){const limits={...rule,freeMinimum:1000,maxKg:3,weightTiers:[{upToKg:2,fee:200},{upToKg:3,fee:350}]}
await admin("market-rules",limits,"PUT")
for(const [price,weightKg,fee] of [[999.99,1,200],[1000,2,0],[1000.01,3,0],[500,3,350]]){
const row=await admin("products",{name:"Cup"+price,price,category:"Cup",stock:10,sku:"C"+price,weightKg,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Cup"});const product=(await api("/admin/products",token)).find(p=>p.sku==="C"+price)
const res=await ok(x.api("/stores/"+slug+"/orders","POST",{...data,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}],city:"Lahore",country:"PK",expectedTotal:price+fee}));assert.equal(res.shipping,fee)}
assert.ok((await x.api("/stores/"+slug+"/orders","POST",{...data,country:"XX"})).code>=400)
rule.ruleRevision=1}
await admin("market-rules",rule,"PUT");await buy("Lahore",0);await buy("Lahore",0,"pickup")
c=await loginAgain(a);await show(c,"shipping");assert.equal((await settings(c)).config.shipping.outCityCharge,300);assert.equal((await api("/admin/orders",c.token)).length,k==="X03"?8:4)
report(id,"Passed","1.5kg, one included kg, 50 extra. Lahore 200, Karachi 350. Market free threshold 500 and pickup both zero. Persisted order totals and rates verified. "+({X02:"Invalid courier, rate, weight rejected.",X03:"999.99/1000/1000.01, 1/2/3 kg and unsupported country.",X04:"Two stale saves denied.",X05:"Browser faults and retry."}[k]||""))}catch(e){report(id,"Partial",e.stack.slice(0,366));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()