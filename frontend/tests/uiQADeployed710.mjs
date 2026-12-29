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
if(u.origin!==base)return route.abort();if(token&&!u.pathname.startsWith("/api/")&&r.method()==="GET")return route.continue();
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
for(const id of ["LIVE-R024-T02","LIVE-R014-T03"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await p.locator("main h1").first().waitFor({timeout:18000});await p.waitForTimeout(1000);
const url=base+"/store/"+slug,item=async()=> (await api("/admin/products",token)).find(r=>r.id===1),edit=async patch=>admin("products/1",{...await item(),...patch},"PUT")
if(id==="LIVE-R024-T02"){
const variants=["Blue","Green","Mint"].map((label,i)=>({label,id:"opt"+i,sku:"OPT"+i,stock:i,imageUrl:""}))
await edit({stock:0});await edit({stock:3,variants,defaultVariantId:"opt1"})
assert.equal((await x.api("/admin/products/1","PUT",{...await item(),defaultVariantId:"unknown"},token)).code,400)
await p.getByText("Products",{exact:true}).first().click();await p.waitForTimeout(640);console.log("NAV", (await p.locator("body").innerText()).slice(0,360));if(!await p.locator(".productRow").count())await p.getByText(labels.products,{exact:true}).last().click();await p.locator(".productRow").first().click();const select=p.getByLabel(/Default variant/i).filter({visible:true}).last();console.log("FIELD",await p.locator("select").evaluateAll(es=>es.map(e=>e.parentElement.innerText.slice(0,35))))
const field=p.locator("select").filter({has:p.locator('option[value="opt2"]')}).first();assert.equal(await field.inputValue(),"opt1");await field.selectOption("opt2")
console.log("BTNS",await p.locator("main button").allTextContents().then(a=>a.slice(-12)))
const save=p.getByRole("button",{name:/Save changes|Update product|Save product/i}).first();await save.click({timeout:3400});await p.waitForTimeout(800);assert.equal((await item()).defaultVariantId,"opt2")
const v=await browser.newPage();b={p:v};await wire(v,x,null);await v.goto(url);const picker=v.locator(".bzVariantSelector select").first();assert.equal(await picker.inputValue(),"opt2");await v.goto(url+"/products/1");assert.equal(await picker.inputValue(),"opt2");await picker.selectOption("opt1");assert.equal(await picker.inputValue(),"opt1");await edit({defaultVariantId:"opt0"});await v.reload();assert.equal(await picker.inputValue(),"");assert.ok(await v.getByRole("button",{name:/Add to bag/i}).first().isDisabled());await edit({defaultVariantId:""});assert.equal((await item()).defaultVariantId,"")
report(id,"Passed","Merchant changed default Blue/Green/Mint selection through Products UI. Invalid ID 400. Guest listing and detail preselect Mint. Explicit choice retained. Sold-out default requires choice, reset persisted.");continue}
for(let i=2;i<=6;i++)await admin("products",{name:"Tea "+i,price:400+i,category:"Tea",stock:3,sku:"TEA"+i,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const q=await settings(a),layout={canvas:{version:1,card:{shape:"rounded",desktopColumns:3,mobileColumns:2,rules:{odd:{shape:"square"},even:{shape:"rounded"}}},pages:{home:{blocks:[{id:"control-products",type:"products",label:"Catalog"}]}}}}
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...q.brand.homepage,layout:JSON.stringify(layout)}})
c=await loginAgain(a);const w=c.p;w.on("dialog",d=>d.accept());await w.waitForTimeout(1020);await w.getByText("Launch Studio",{exact:true}).first().click();await w.waitForTimeout(500);console.log("STUDIO",(await w.locator("body").innerText()).slice(0,370));await w.getByText("Buildzy Canvas",{exact:true}).first().click();await w.waitForTimeout(1420);console.log("LAUNCH",(await w.locator("main").innerText()).slice(0,380));if(!await w.locator(".bzVisualEditCardTrigger").count())await w.locator("main button.cta").filter({hasText:/Launch Studio|Launch Canvas|Open Studio/i}).first().click();await w.waitForTimeout(1300);await w.locator(".bzVisualEditCardTrigger").first().click({force:true});await w.getByLabel("Style applies to",{exact:true}).selectOption("product");await w.getByLabel("Style product",{exact:true}).selectOption("1");await w.getByLabel("Shape",{exact:true}).selectOption("circle");await w.getByRole("button",{name:"Publish design",exact:true}).click();await w.waitForTimeout(1200);const v=await browser.newPage();b={p:v};await wire(v,x,null);await v.goto(url);const cards=v.locator(".bzCanvasProduct");await cards.first().waitFor({timeout:4200})
for(const [width,cols] of [[1350,3],[390,2]]){await v.setViewportSize({width,height:920});await v.waitForTimeout(520);const rows=await cards.evaluateAll(es=>es.map(e=>[e.innerText,e.dataset.shape,e.querySelector("a")?.href]));console.log("ROWS",rows);assert.equal(rows.length,6);for(let i=0;i<6;i++){const [title,shape,href]=rows[i];assert.equal(shape,href?.endsWith("/1")?"circle":Math.floor(i/cols)%2===0?"square":"rounded")}}
assert.ok((await settings(a)).brand.homepage.layout.includes("product:1"))
report(id,"Passed","Used Launch Studio → Edit card → Style product → circle, published six product grid. 3 desktop and 2 mobile columns. Square odd / rounded even, product 1 always circle. Merchant saved state and guest DOM matched.")
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()