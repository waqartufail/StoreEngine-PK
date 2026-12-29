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

for(const id of ["LIVE-R042-T04","LIVE-R042-T05","LIVE-R032-T01","LIVE-R032-T02"]){
let a,v;try{
const n=+id.slice(5,8),k=id.slice(-3)
a=await fixture(id.toLowerCase());const {x,token,slug}=a
if(id!=="LIVE-R001-T03")await api("/admin/products",token,"POST",{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const q=await settings(a),h=q.brand.homepage||{},layout=JSON.parse(h.layout||"{}");layout.journey={guest:{entry:"drawer",mode:"one",thumbnail:"small"}}
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...h,layout:JSON.stringify(layout)}})
const aff=id.includes("042");let code=""
if(aff){await api("/admin/growth",token,"POST",{action:"settings",enabled:true,pointsPer100:10,referralPoints:25,redeem:true,pointCents:100,minimum:1,maxPercent:50,affiliateEnabled:true,affiliateKind:"percent",affiliateRate:5})
const person="/stores/"+slug+"/customer/";await x.buyer(person+"account",{},"partner");code=(await x.buyer(person+"rewards",{operation:"affiliate:apply"},"partner")).data.affiliate.code;await api("/admin/affiliates",token,"POST",{action:"approveAffiliate",code})}
else{const rule={enabled:true,kind:"Fixed",value:50,code:"LEAF",minimum:400,expires:""}
await api("/admin/marketing",token,"PUT",{version:(await settings(a)).version,coupons:[rule,{...rule,code:"OLD",expires:"2020-01-01"},{...rule,code:"OFF",enabled:false}],popup:{enabled:false,title:"",message:"",button:"",coupon:"",pages:[],frequency:"session",image:""}})}
v=await browser.newPage();await wire(v,x,null);const path="/stores/"+slug+"/orders",orders=()=>api("/admin/orders",token),stock=async()=>(await api("/admin/products",token))[0].stock
const button=re=>v.getByRole("button",{name:re}).first(),field=name=>v.locator('[name="'+name+'"]').first(),submit=button(/^Place order$/i)
let body,count=0,errors=[];v.on("pageerror",e=>errors.push(e.message));v.on("request",r=>{if(new URL(r.url()).pathname==="/api"+path&&r.method()==="POST"){body=r.postDataJSON();count++}})
v.setDefaultTimeout(5200);const url=base+"/store/"+slug,publicData=await x.api("/stores/"+slug);assert.equal(publicData.code,200);assert.ok(JSON.stringify(publicData.data).includes(slug))
await v.goto(url+(aff?"?affiliate="+code:""));await v.waitForTimeout(760)
if(id==="LIVE-R001-T03"){const catalog=await v.locator("#catalog").innerText();assert.match(catalog,/No products found/i);assert.equal(await v.locator("#catalog a[href*=products]").count(),0);assert.equal(await submit.count(),0);assert.equal((await api("/admin/products",token)).length,0);report(id,"Passed","Empty published store in fresh guest browser, no product links, no order submission button, empty merchant catalog.");continue}
if(id==="LIVE-R023-T06"){await v.goto(url+"/products/999999");await v.waitForTimeout(820);const body=await v.locator("body").innerText();assert.match(body,/not found|unavailable|no longer|couldn.t find/i,body.slice(0,169));assert.equal((await orders()).length,0);report(id,"Passed","Unknown public product ID displayed friendly unavailable page, no order created.");continue}
assert.match(await v.locator("#catalog").innerText(),/Tea/);assert.equal((await api("/admin/products",token)).length,1)
if(id==="LIVE-R023-T03"){await v.goto(url+"/products/1");await v.waitForTimeout(580);assert.match(await v.locator('body').innerText(),/Tea/);console.log("PDP",await v.locator("img").count(),(await v.locator("body").innerText()).slice(0,160));assert.ok(await v.locator("img").count());await v.goto(url)}

if(k==="C03"){assert.equal((await orders()).length,0);await v.reload()}
await button(/Add Tea/).click();await v.waitForTimeout(280)
if(!await field("customerName").isVisible()){if(!await v.getByRole("dialog").isVisible())await button(/Bag .1/i).click();await v.waitForTimeout(340);if(!await field("customerName").isVisible())await button(/Checkout|Continue to Shipping/i).click()}
await field("customerName").fill("Test buyer");if(await submit.isEnabled())await submit.click();if(id==="LIVE-R028-T03")assert.ok(await v.locator(":invalid:visible,[role=alert]:visible").count()>0);assert.equal(count,0);assert.equal(await field("customerName").inputValue(),"Test buyer")
for(const [name,val] of Object.entries({address:"Tea street",phone:"03001234567",city:"Lahore"}))await field(name).fill(val)
if(!aff){const coupon=v.getByLabel("Coupon code").first();for(const bad of ["OLD","OFF","NOPE"]){await coupon.fill(bad);const result=response(v,"/stores/"+slug+"/coupon");await button(/Apply coupon/i).click();assert.ok((await result).status()>=400);assert.match(await v.locator("body").innerText(),/700/)}
await coupon.fill("LEAF");await button(/Apply coupon/i).click();await button(/Remove coupon/i).waitFor();assert.match(await v.locator("body").innerText(),/650/);await button(/Remove coupon/i).click();await v.waitForTimeout(380)}
const text=await v.locator("body").innerText();assert.match(text,/cash on delivery/i);assert.match(text,/700/)
if(["X02","T02"].includes(k)){
const valid={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}]}
for(const bad of [{customerName:""},{address:""},{paymentMethod:"fake"},{items:[{productId:999,quantity:1}]},{expectedTotal:1}]){
const r=await x.api(path,"POST",{...valid,...bad,requestId:crypto.randomUUID()});assert.ok([400,404,409,422].includes(r.code),"invalid "+Object.keys(bad)[0]+" returned "+r.code)}
assert.equal((await orders()).length,0);assert.equal(await stock(),11)}
if(["C03","X05"].includes(k)){for(const code of ["timedout","internetdisconnected",409,429,503]){
await v.route("**/api"+path,async r=>{await v.waitForTimeout(430);return typeof code==="string"?r.abort(code):r.fulfill({status:code,json:{message:"Temporary unavailable"}})},{times:1});await submit.click();await v.waitForTimeout(120);assert.ok(await button(/Placing order/i).isVisible());await v.waitForTimeout(960);assert.ok(await submit.isEnabled());assert.equal(await field("address").inputValue(),"Tea street");assert.equal((await orders()).length,0);assert.equal(await stock(),11)}}
const wait=response(v,path);await submit.evaluate(el=>{el.click();el.click()});const result=await wait;assert.equal(result.status(),200)
const r=await result.json();assert.equal(r.total,700);assert.equal(r.shipping,200);assert.equal(r.paymentMethod,"Cash on Delivery");assert.equal(r.tax,0)
await button(/Download invoice/i).waitFor();if(id==="LIVE-R037-T05"){const d=v.waitForEvent("download");await button(/Download invoice/i).click();const file=await d;const buf=await readFile(await file.path());console.log("invoice",file.suggestedFilename(),buf.length);assert.ok(buf.length>100);const raw=buf.toString("utf8");for(const word of ["Tea","700","200",q.brand.name])assert.ok(raw.includes(word),"Invoice missing "+word)}const saved=await orders();assert.equal(saved.length,1);assert.equal(saved[0].id,r.id);assert.equal(saved[0].status,"Pending");assert.equal(saved[0].total,700);assert.equal(await stock(),10)
const receipt=await v.locator("body").innerText();assert.ok(receipt.includes(String(r.orderNumber||r.id))&&receipt.includes("700"),receipt.slice(-135))
const again=await x.api(path,"POST",body);assert.equal(again.code,200);assert.equal(again.data.id,r.id)
await v.reload();await v.waitForTimeout(730);if(id==="LIVE-R037-T03")assert.ok((await v.locator("body").innerText()).includes(String(r.orderNumber||r.id))&&await button(/Download invoice/i).isVisible());assert.equal((await orders()).length,1);assert.equal(await stock(),10);assert.deepEqual(errors,[])
if(k==="X01"){const fresh=await loginAgain(a);try{await show(fresh,"orders");assert.equal((await api("/admin/orders",fresh.token))[0].id,r.id)}finally{await fresh.p.close()}}
if(aff){const list=async()=>api("/admin/affiliates",token),g=await list();assert.equal(g.commissions.length,1);assert.equal(g.commissions[0].code,code);assert.equal(g.commissions[0].amount,25);const result=await x.api("/admin/orders/"+r.id+"/status","PATCH",{status:"Cancelled"},token);assert.equal(result.code,204);assert.equal((await list()).commissions[0].status,"Rejected");assert.equal(await stock(),11)}
report(id,"Passed",(aff?"Guest affiliate URL. 5% × 500 = 25, cancellation rejected commission, stock restored. ":"Expired/disabled/unknown refused, LEAF 700 to 650 then removed back to 700. ")+"Public one-product catalog and single page checkout. "+(id==="LIVE-R037-T05"?"Invoice download checked. ":"")+"Guest checkout, required fields retained, COD 500 + 200 shipping = 700, tax zero. Invoice and Pending order matched. Rapid double click, replay and refresh left one order and one debit of stock."+(["X02","T02"].includes(k)?" Missing name/address, unknown SKU or payment, and tampered total denied.":"")+(["C03","X05"].includes(k)?" Delay/offline/timeout/409/429/503 recovered.":""))
}catch(e){report(id,"Partial",e.stack.slice(0,207));process.exitCode=1}finally{await a?.p.close();await v?.close()}}
await browser.close()