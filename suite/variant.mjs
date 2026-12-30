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
const base = "https://storeenginepk.pages.dev",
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
p.setDefaultTimeout(14000);p.on("pageerror",e=>console.log("Page exception",e.message.slice(0,85)));
await p.context().route("**/*",async route=>{const r=route.request(),u=new URL(r.url());
if(u.hostname==="example.com")return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="teal"/></svg>'});if(u.origin!==base)return route.abort();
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

import os from 'node:os';
const shard=Number(process.argv[2]),rep=shard%3+1,mode=Math.floor(shard/3),size=[1,100,1000][mode%3],now=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=console.log.bind(console);console.log=()=>{};
const emit=obj=>log("METRIC "+JSON.stringify({side:process.argv[3],shard,rep,size,...obj}));
emit({type:"runner",node:process.version,cpu:os.cpus()[0].model,cores:os.cpus().length,ram:os.totalmem()});
const startDate=new Date().toISOString()
async function seedShop(tag,n){
const products=Array.from({length:n},(_,i)=>({id:i+1,version:1,name:tag+" Tea "+i,category:i%2?"Black":"Green",sku:tag+i,stock:100,weightKg:1,salePrice:500,price:500,published:true,variants:[{id:"small",label:"Small",price:500,salePrice:500,stock:50,sku:"sm"+i},{id:"large",label:"Large",price:700,salePrice:700,stock:50,sku:"lg"+i}],gallery:[],description:"Single estate tea",imageUrl:"https://example.com/tea.png"})),orders=products.map(p=>({id:p.id,requestId:crypto.randomUUID(),customerName:"Sample",phone:"03000000000",status:"Delivered",paymentMethod:"Cash on Delivery",total:500,subtotal:500,createdAt:startDate,items:[{productId:p.id,productName:p.name,quantity:1,unitPrice:500}]}))
let x=await setup({slug:"perf-"+tag.toLowerCase(),plan:"Apex",products,orders}),login=await x.login("a");assert.equal(login.code,200);let token=login.data.token;return {tag,x,token,slug:x.a.slug,n}}
const shops=[await seedShop("Amber",size),await seedShop("Indigo",size)]
async function verify({x,token,n,tag}){
const req=async path=>{let r=await x.api('/admin/'+path,'GET',undefined,token);assert.equal(r.code,200);return r.data}
const f=await req('financial-reports');assert.equal(f.totals.orders,n);assert.equal(f.totals.netOrderValue,n*50000)
const list=await req('products');assert.equal(list.length,n);assert.ok(list.every(v=>v.name.startsWith(tag)&&v.stock===100))
}
for(let s of shops)await verify(s);
const round=v=>+v.toFixed(2)
function stats(vals){let a=vals.slice().sort((a,b)=>a-b),p=q=>round(a[Math.ceil(q*a.length)-1]);return {n:a.length,p50:p(.5),p95:p(.95),p99:a.length>=100?p(.99):null,max:p(1)}}

emit({type:"browser",version:browser.version()})
import {exportCsv} from '../src/inventoryCsv.js'
let failures=0
for(const width of [390]){
const samples={};let phase="start"
for(let i=-3;i<30;i++){
const s=await seedShop(shops[Math.abs(i)%2].tag,size),x=s.x,p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390}),cdp=await p.context().newCDPSession(p)
try{
await wire(p,x,null)
await p.addInitScript(()=>{window.perfLog={cls:0,lcp:0};new PerformanceObserver(l=>{for(let e of l.getEntries())if(!e.hadRecentInput)perfLog.cls+=e.value}).observe({type:"layout-shift",buffered:true});new PerformanceObserver(l=>{for(let e of l.getEntries())perfLog.lcp=e.startTime}).observe({type:"largest-contentful-paint",buffered:true})})
const add=p.getByText(s.tag+" Tea 0",{exact:true}).first(),measure=(k,v)=>{if(i>=0)(samples[k]??=[]).push(v)}
const first=p.getByText(s.tag+" Tea "+(size-1),{exact:true}).first()
const home=base+"/store/"+s.slug
for(const kind of ["cold","warm"]){phase=kind;let st=now();if(kind==="cold")await p.goto(home);else await p.reload();await first.waitFor();measure(kind,now()-st);await p.waitForTimeout(155);let vit=await p.evaluate(()=>({...perfLog,ttfb:performance.getEntriesByType("navigation")[0].responseStart}));for(let k of ["lcp","cls","ttfb"])if(k!=="lcp"||vit[k])measure(kind+k,vit[k]);if(kind==="cold"){measure("nodes",await p.locator("*").count());await cdp.send("HeapProfiler.collectGarbage");measure("retained",(await cdp.send('Runtime.getHeapUsage')).usedSize/1048576)}}
phase="filter";let category=p.locator('.bzCatalogFilters button').filter({hasText:/^Green$/}).first(),categoryList=p.locator('select[aria-label=Categories]').first()
let tt=now()
if(await category.isVisible()){await category.click();await p.waitForFunction(()=>[...document.querySelectorAll('.bzCatalogFilters button')].some(e=>e.textContent.trim()==="Green"&&e.getAttribute('aria-pressed')==="true"));measure("filter",now()-tt)}
else if(await categoryList.isVisible()){await categoryList.selectOption({label:"Green"});assert.equal(await categoryList.inputValue(),"Green");measure("filter",now()-tt)}
phase="search";let st=now();const search=p.locator('input[type=search]:visible').first()
if(await search.count()){await search.fill(s.tag+" Tea 0");await search.press("Enter");await add.waitFor();measure("search",now()-st)}
phase="product";st=now();await p.goto(home+"/products/1");const detailAdd=p.getByText(/^Add to bag$/).first();await detailAdd.waitFor();measure("product",now()-st)
phase="variant";st=now();const options=p.locator(".bzVariantSelector select").first()
if(await options.isVisible()){await options.selectOption({label:"Large"});assert.equal(await options.inputValue(),"large")}else await p.getByText("Large",{exact:true}).first().click()
assert.ok(await detailAdd.isEnabled());measure("variant",now()-st);phase="bag";st=now();await detailAdd.click();const bag=p.getByRole('button',{name:/Bag .1/i}).first();await bag.waitFor();measure("bag",now()-st)
phase="checkout";st=now();if(!(await p.getByRole('dialog').isVisible()))await bag.click();let form=p.locator('[name=customerName]').first();if(!await form.isVisible())await p.getByRole('button',{name:/Checkout|Continue to shipping/i}).first().click();await form.waitFor();measure("checkout",now()-st)
measure("heap",(await cdp.send('Runtime.getHeapUsage')).usedSize/1048576)
phase="export";let list=await x.api("/admin/products","GET",undefined,s.token);assert.equal(list.data.length,size);st=now();let csv=exportCsv(list.data);measure("csv",now()-st);assert.equal(csv.split("\r\n").length,size+1);phase="admin"
const admin=await browser.newPage({viewport:{width,height:850}})
try{
st=now();await sign(x,admin);measure("login",now()-st);st=now();await admin.goto(base+"/admin#dashboard");await admin.locator(".merchantShell").waitFor({state:"attached"});measure("dashboard",now()-st)
for(let k of ["products","orders"]){phase=k;st=now();await admin.evaluate(k=>location.hash=k,k);await admin.waitForFunction(name=>document.querySelector('main h1')?.textContent.trim()===name,labels[k],{timeout:5000});measure(k,now()-st)}
}finally{await admin.close()}
}catch(e){log("PROBLEM",phase,e.message.slice(0,137),await p.locator('body').innerText({timeout:500}).then(t=>t.slice(-189)).catch(()=>""));failures++;break}finally{await p.close();for(const [t,y] of dbs)if(y===x)dbs.delete(t);x.db.db.close()}
}
emit({raw:samples,type:'variant',width,failures,metrics:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,stats(v)]))})
}
for(let s of shops)await verify(s);await browser.close();assert.equal(failures,0)
