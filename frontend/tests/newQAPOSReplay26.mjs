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
    timeout: 4000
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
if(u.hostname==="example.com")return route.fulfill({contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")});if(u.origin!==base)return route.abort();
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

import {processChannelStock} from "../../cloudflare/channelStockLedger.mjs";
import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)
for(const id of ["E2E-R010-X05"]){
const n=Number(id.slice(5,8)),k=id.slice(-3),tab=n===6?"products":n===7?"details":"warehouses";let a,b,shop
try{
a=await fixture(id.toLowerCase());const {p,token,x,slug}=a
const create={name:"Leaf tea",price:500,category:"Tea",stock:11,sku:"LEAF26",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"https://example.com/tea.png",description:"New spring tea"}
const get=(path,t=token)=>api("/admin/"+path,t),post=(path,data,m="POST",t=token)=>api("/admin/"+path,t,m,data)
const denied=async r=>{const res=await r;assert.ok([400,401,403,404,409,422].includes(res.status),"unexpected HTTP "+res.status)}
let product;if(n!==6)product=await post("products",create)
const path="/admin/products/"+product?.id
const current=async()=> (await get("products")).find(row=>row.id===product.id)
if(k==="X03"||k==="X02"){
for(const patch of [{version:null},{stock:-1},{stock:0.5}])await denied(request(path,token,"PUT",{...product,...patch}))
await denied(request("/admin/products",token,"POST",create))
for(const stock of [0,1,10,11]){await api(path,token,"PUT",{...await current(),stock});assert.equal((await current()).stock,stock);console.log(id,"accepted stock",stock)}
product=await current()
const last=await get("products");assert.equal(last.length,1);assert.equal(last.at(-1).id,product.id)
for(const quantity of [-1,0,0.5]){const response=await x.api("/stores/"+slug+"/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity}]});assert.ok([400,422].includes(response.code),"invalid quantity "+quantity+" status "+response.code);console.log(id,quantity,response.code);assert.deepEqual(await current(),product)}
}
await show(a,tab);p.on("request",r=>{if(r.method()!=="GET")console.log(id,r.method(),new URL(r.url()).pathname,path)});const main=p.locator("main").first()
const retry=async(url,button,method)=>{
await p.waitForTimeout(850);console.log(id,await main.locator(":invalid").evaluateAll(xs=>xs.map(x=>x.validationMessage||x.outerHTML.slice(0,30))),await button.evaluate(x=>x.outerHTML.slice(0,120)));if(["X05","C03"].includes(k))for(const code of ["timedout","internetdisconnected",409,429,503]){
const before=JSON.stringify(await get('products'))
await p.route("**/api"+url,async r=>{if(r.request().method()!==method)return r.fallback();await p.waitForTimeout(380);return typeof code==="string"?r.abort(code):r.fulfill({status:code,json:{message:"Test rejection"}})},{times:1})
await button.click();await p.waitForTimeout(130);assert.ok(await button.isDisabled(),"busy state missing");await p.waitForTimeout(700);assert.ok(await button.isEnabled(),"button still disabled");assert.equal(JSON.stringify(await get("products")),before);assert.ok(await main.locator(".feedback:visible,[role=alert]:visible").count(),"error notice missing")}
const waiting=response(p,url,method);await button.click();const r=await waiting;assert.ok(r.ok(),"save "+r.status());await p.waitForTimeout(300)}
let detail=""
if(n===6){
for(const [label,val] of [["Product name","Leaf tea"],["Stock quantity","11"],["SKU","LEAF26"],["Category","Tea"],["Price (PKR)","500"],["Packed shipping weight (kg)","1"],["Product image URL (HTTPS)",create.imageUrl]])await main.getByLabel(label,{exact:true}).first().fill(val)
await retry("/admin/products",main.getByRole("button",{name:"Save product",exact:true}).first(),"POST")
const items=await get("products");assert.equal(items.length,1);assert.equal(items[0].sku,"LEAF26");assert.equal(items[0].stock,11);assert.equal(items[0].imageUrl,create.imageUrl)
detail="SKU, stock, weight, price and image saved exactly once."
}else if(n===7){
const scope=main.locator(".productDetailEditor");const edit=scope.locator('[contenteditable=true],textarea').first();await edit.fill("Spring tea story");await scope.getByLabel("Product disclosures").fill("Return sealed packs")
await retry(path,scope.getByRole("button",{name:"Save product details"}),"PUT")
const stored=await current();assert.ok(stored.details.includes("Spring tea story"));assert.equal(stored.disclosures,"Return sealed packs")
if(k==="T03"){await api(path,token,"PUT",{...stored,details:"**Spring tea story**\\n<script>inert-marker</script>",disclosures:"Return sealed packs"})}
b=await loginAgain(a);await show(b,tab);assert.equal((await get("products",b.token))[0].disclosures,stored.disclosures)
shop=await browser.newPage();await wire(shop,x,null);await shop.goto(base+"/store/"+slug+"/products/"+product.id)
await shop.getByText(/Spring tea story/).first().waitFor();await shop.getByText(/Return sealed packs/).first().waitFor()
assert.equal(await shop.locator('script').filter({hasText:'inert-marker'}).count(),0)
detail="Saved story and disclosure, fresh merchant context, rendered public product and safe text output."
}else{
await main.getByLabel("Warehouse name").fill("South")
await retry("/admin/warehouses",main.getByRole("button",{name:"Add warehouse",exact:true}),"PUT")
const loc=(await get("warehouses")).locations.filter(r=>r.name==="South");assert.equal(loc.length,1)
const move=async quantity=>request("/admin/warehouses",token,"PUT",{action:"transfer",version:(await current()).version,quantity,productId:product.id,from:"main",to:loc[0].id})
for(const quantity of [-1,0,0.5])await denied(move(quantity))
assert.ok((await move(1)).ok);assert.ok((await move(10)).ok);await denied(move(1))
b=await loginAgain(a);await show(b,"warehouses")
const row=(await get("warehouses",b.token)).products[0].rows[0];assert.equal(row.stock,11);assert.equal(row.allocations[loc[0].id],11)
detail="One South warehouse, transfer 1 then 10, excess rejected. Independent browser confirms total and allocation 11."
if(n===10){
if(k==="C01"){for(const width of [360,768,1280,1920])for(const colorScheme of ["light","dark"]){await p.setViewportSize({width,height:850});await p.emulateMedia({colorScheme});await main.getByLabel("Warehouse name").focus();await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>document.activeElement!==document.body&&document.documentElement.scrollWidth<=innerWidth+2))}}
const foreign=(await x.login("b")).data.token;await denied(request(path,foreign,"PUT",await current()))
await denied(request("/admin/warehouses",x.executive))
assert.ok((await request("/admin/warehouses",token,"PUT",{action:"transfer",version:(await current()).version,quantity:11,productId:product.id,to:"main",from:loc[0].id})).ok);await api(path,token,"PUT",{...await current(),stock:1});const order=()=>x.api("/stores/"+slug+"/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}]})
const call=(name,m="GET",d)=>x.api("/admin/"+name,m,d,token),ok=r=>{assert.equal(r.code,200,r.data?.message);return r.data};const registerId=crypto.randomUUID();
 const settings=ok(await call("pos")).settings;
 ok(await call("pos","PUT",{...settings,enabled:true,taxRate:0,maxDiscount:10,registers:[{id:registerId,name:"Retail counter",warehouseId:"main",enabled:true}],confirm:true}));
 const pos=b=>call("pos","POST",{requestId:crypto.randomUUID(),...b});
 const shiftId=ok(await pos({operation:"open",registerId,opening:1000})).id,items=[{productId:product.id,quantity:1}],q=ok(await pos({operation:"quote",shiftId,items,discount:0}));
 const body={operation:"sale",requestId:crypto.randomUUID(),shiftId,items,discount:0,expectedTotal:q.total/100,quoteKey:q.quoteKey,policyRevision:q.policyRevision,tenders:[{method:"Cash",amount:q.total/100,received:q.total/100}],confirm:true};

const time=new Date().toISOString(),observation={externalId:"unit-26",environment:"production",paymentStatus:"PAID",cancelState:"NONE_REQUESTED",sellerShipping:true,status:"NOT_STARTED",createdAt:time,updatedAt:time,items:[{id:"line",sku:"buildzy-1-"+product.id,quantity:1}]}
const marketplace=()=>raceTransaction(x.env.DB,true,state=>{const shop=state.stores.find(s=>s.id===1);shop.channelStockPolicy={ebay:{connection:"synthetic",cutoff:"2020-01-01T00:00:00Z",enabled:true}};processChannelStock(shop,"ebay","synthetic",[observation]);return shop.channelStockLedger[0]}, {id:1})
if(k==="C03"){await p.reload();await p.waitForTimeout(1300);await p.evaluate(()=>location.hash="dashboard");await show(a,"warehouses")}
const browserPOS=()=>p.evaluate(async payload=>{try{const r=await fetch("/api/admin/pos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});return {code:r.status,data:await r.json()}}catch{return {code:0}}},body)
for(const status of ["timedout","internetdisconnected",409,429,503]){
await p.route("**/api/admin/pos",async r=>{await p.waitForTimeout(380);return typeof status==="number"?r.fulfill({status,json:{message:"Rejected"}}):r.abort(status)},{times:1})
const attempt=await browserPOS();assert.equal(attempt.code,typeof status==="number"?status:0);assert.equal((await current()).stock,1);assert.equal((await get("orders")).length,0)}
const [one,two,three,record]=await Promise.all([order(),order(),browserPOS(),marketplace()]);console.log("LEDGER",record.status,record.message);assert.ok(record.status==="Deducted"||record.status==="Review"&&/stock|quantity|available/i.test(record.message));const results=[one,two,three,{code:record.status==="Deducted"?200:409}];console.log("race",results.map(r=>[r.code,r.data?.message]));assert.deepEqual(results.map(r=>r.code).sort(),[200,409,409,409]);assert.equal((await current()).stock,0);assert.equal((await get("orders")).length,record.status==="Deducted"?0:1);await marketplace();assert.equal((await current()).stock,0);await b.p.reload();await b.p.waitForTimeout(950);assert.equal((await get("products",b.token))[0].stock,0)
const again=await browserPOS();assert.equal(again.code,three.code);assert.equal((await current()).stock,0);assert.equal((await get("orders")).length,record.status==="Deducted"?0:1);detail+=" Parallel POS and two customers last-stock checkout and foreign access verified. Synthetic eBay stock observation raced in same SQLite transaction system, receipt "+record.status+" and replay left zero stock."
}}
if(k==="X03")detail+=" Stock 0/1/10/11 saved. Rejected stock -1 and 0.5, duplicate SKU and order quantities -1/0/0.5. Only record verified on single page."
if(k==="X05")detail+=" Delay, offline, timeout and 409/429/503 retries."
report(id,"Passed",detail+" POS request ID reused after recovery without duplicate order.")
}catch(err){report(id,"Partial",err.stack.slice(0,182));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await shop?.close()}}
await browser.close()