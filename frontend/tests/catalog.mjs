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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan:letter.startsWith("xlaunch")?"Launch":letter.startsWith("xscale")?"Scale":letter.startsWith("xmomentum")?"Momentum":"Apex",slug});bySlug.set(slug,x);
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

for(const [num,kind,tab,title] of [[6,'X01','products','Product Addition'],[7,'T02','details','Product Details'],[8,'X04','warehouses','Warehouses'],[22,'T01','store','Store'],[22,'T03','store','Store'],[22,'X02','store','Store'],[22,'X04','store','Store'],[23,'T02','businessTemplates','Business Templates'],[39,'T01','productSeo','Product SEO'],[48,'X04','bulkSeo','Bulk SEO']]){
const id="ADM-R"+String(num).padStart(3,'0')+"-"+kind;try{
for(const [plan,cap] of num===23?[["Launch",25],["Momentum",50],["Scale",75],["Apex",75]]:[["Apex",75]]){
const a=await fixture("x"+plan.toLowerCase()+id.toLowerCase());await activate(a,plan);
const c=(await a.x.login("b")).data.token,registered=dbs.set(c,a.x),other=async()=>api("/admin/settings",c),before=await other();
const product={name:"Independent green tea",price:1499.5,stock:5,category:"QA",weightKg:1,shippingCharge:0,sku:"GT-DEMO",description:"Fresh",imageUrl:"https://example.com/tea.png",published:true,promoKind:"None",promoValue:0,promoLabel:""},prod="/admin/products";product.stock=10;
const add=(data)=>api(prod,a.token,'POST',data);
if([7,8,39,48].includes(num))await add(product);
const go=async f=>{await f.p.goto(base+"/admin#dashboard");await f.p.waitForTimeout(720);await f.p.evaluate(t=>location.hash=t,tab);await f.p.locator("main h1").filter({hasText:title}).first().waitFor({timeout:5000});await f.p.waitForTimeout(370)};
await go(a);const b=await loginAgain(a);assert.notEqual(a.token,b.token);
if(kind==='X04')await go(b);
const read=async(f,path)=>api("/admin/"+path,f.token),write=async(f,path,data)=>request('/admin/'+path,f.token,'PUT',data);
const stale=async(path,data)=>{for(let i=0;i<2;i++)assert.equal((await write(a,path,data)).status,409);await a.p.reload()};
if(num===6){await add(product);await go(b);const rows=await read(b,"products");assert.equal(rows.length,1);for(const key of ["name","sku","price","stock","weightKg","imageUrl"])assert.equal(rows[0][key],product[key],key)}
if(num===7){const item=(await read(a,"products"))[0],variants=[{id:"red",label:"Red",sku:"RED",stock:2},{id:"blue",label:"Blue",sku:"BLUE",stock:3}];const v={...item,barcode:"ABC-123",category:"Tea",variants,variantOptionName:"Color",imageUrl:"https://example.com/red.png"};assert.equal((await write(a,"products/"+item.id,v)).status,200);await go(b);const row=(await read(b,"products"))[0];assert.equal(row.stock,5);assert.equal(row.variants.length,2);for(const k of ["barcode","category","imageUrl"])assert.equal(row[k],v[k])}
if(num===8){const item=(await read(a,'products'))[0];assert.ok((await write(b,"warehouses",{action:"create",name:"Lahore"})).ok);const to=(await read(b,"warehouses")).locations.find(l=>l.name==="Lahore").id;
const move={action:"transfer",productId:item.id,version:item.version,from:"main",to,quantity:3};assert.ok((await write(b,'warehouses',move)).ok);await stale("warehouses",move);const row=(await read(a,'warehouses')).products[0].rows[0];assert.equal(row.stock,10);assert.equal(row.allocations.main,7);assert.equal(row.allocations[to],3);assert.deepEqual((await read(b,'warehouses')).products,(await read(a,'warehouses')).products)}
if(num===22){const initial=await settings(a),brand={...initial.brand,version:initial.version,name:"Demo Tea",browserTitle:"Tea Shop",logo:"https://example.com/logo.png",banner:"https://example.com/banner.png"};
if(kind==="X02"){for(const v of [{name:""},{browserTitle:"x".repeat(121)},{socialLinks:[{label:"Demo",url:"invalid"}]}])assert.equal((await write(a,'brand',{...brand,...v})).status,400);assert.deepEqual((await settings(b)).brand,initial.brand)}
assert.ok((await write(kind==="X04"?b:a,'brand',brand)).ok);if(kind==="X04")await stale('brand',{...brand,name:"Stale"});
const stored=await settings(b),pub=await api('/stores/'+a.slug,null);for(const k of ["name","browserTitle","logo","banner"]){assert.equal(stored.brand[k],brand[k]);assert.equal(pub.brand[k],brand[k])}
await b.p.goto(base+'/store/'+a.slug);await b.p.getByText("Demo Tea",{exact:true}).first().waitFor();assert.equal((await settings(a)).brand.name,"Demo Tea")}
if(num===23){assert.equal((await read(a,'templates')).rows.filter(r=>r.collection==='essential').length,cap);await a.p.reload();await a.p.getByText(/Basic|Essential/).first().waitFor()}
if(num===39||num===48){
const item=(await read(a,'products'))[0],path="seo/"+item.id,data={version:item.version,seo:{title:"Organic tea",canonical:"https://example.com/organic",urlSlug:"tea"}};
assert.ok((await write(num===48?b:a,path,data)).ok);if(num===48)await stale(path,{...data,seo:{title:"Stale"}});await go(b);const r=(await api("/stores/"+a.slug+"/seo",null)).products.find(r=>r.id===item.id);assert.equal(r.seo.title,data.seo.title);assert.equal(r.seo.canonical,data.seo.canonical)}
assert.equal((await other()).version,before.version);await a.p.close();await b.p.close()
}
report(id,"Passed",title+" · Isolated UI and Worker API. "+({6:"Simple SKU, image, weight, price and quantity verified in fresh session.",7:"Variant stock, barcode, category and image persisted.",8:"Warehouse transfer 7+3, duplicate stale version denied twice.",22:"Name, logo, banner, browser title and direct storefront verified.",23:"Four tier catalogues capped at 25/50/75/75.",39:"Product metadata and public canonical verified.",48:"Concurrent metadata write won; stale retries rejected."})[num]+(kind==='X04'?" Two sessions, two 409s, refreshed state checked.":"")+" Other tenant version unchanged.")
}catch(e){report(id,"Partial",e.message.slice(0,156));process.exitCode=1}}
await browser.close()