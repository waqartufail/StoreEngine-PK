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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan:"Apex",slug});bySlug.set(slug,x);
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
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,labels[tab]);return p}

const tabs={"5":"products","6":"plans","7":"plans","8":"payments","9":"orders","10":"warehouses","11":"orders","12":"campaigns","13":"markets","15":"domainConfig","17":"staffAccess","18":"products","20":"products","21":"products"};for(const [id,phase,screen,task] of [["E2E-R005-C01","QA-19","Cross-tenant access","Render tab, controls and table alignment"],["E2E-R005-C02","QA-19","Cross-tenant access","Role and tenant access"],["E2E-R005-C03","QA-19","Cross-tenant access","Reload, empty/error state and retry"],["E2E-R005-T01","QA-19","Cross-tenant access","Use tenant A token against B identifiers for orders, products, files, payments and backups"],["E2E-R005-T02","QA-19","Cross-tenant access","Verify all reads/writes denied without leaking data"],["E2E-R005-X01","QA-19","Cross-tenant access","Independent valid fixture and persisted outcome"],["E2E-R005-X02","QA-19","Cross-tenant access","Invalid and missing input / identifier"],["E2E-R005-X03","QA-19","Cross-tenant access","Minimum, maximum and immediately adjacent values"],["E2E-R005-X04","QA-19","Cross-tenant access","Stale state and concurrent actions"],["E2E-R005-X05","QA-19","Cross-tenant access","Timeout, offline and server rejection"],["E2E-R018-C01","QA-20","Input sanitization","Render tab, controls and table alignment"],["E2E-R018-C02","QA-20","Input sanitization","Role and tenant access"],["E2E-R018-C03","QA-20","Input sanitization","Reload, empty/error state and retry"],["E2E-R018-T01","QA-20","Input sanitization","Test invalid markup, oversized upload, malformed numeric input and unsafe URLs using inert fixtures"],["E2E-R018-T02","QA-20","Input sanitization","Verify rejected/sanitized input and no stored script execution"],["E2E-R018-X01","QA-20","Input sanitization","Independent valid fixture and persisted outcome"],["E2E-R018-X02","QA-20","Input sanitization","Invalid and missing input / identifier"],["E2E-R018-X03","QA-20","Input sanitization","Minimum, maximum and immediately adjacent values"],["E2E-R018-X04","QA-20","Input sanitization","Stale state and concurrent actions"],["E2E-R018-X05","QA-20","Input sanitization","Timeout, offline and server rejection"],["E2E-R020-C01","QA-20","API failure and retry","Render tab, controls and table alignment"],["E2E-R020-C02","QA-20","API failure and retry","Role and tenant access"],["E2E-R020-C03","QA-20","API failure and retry","Reload, empty/error state and retry"],["E2E-R020-T01","QA-20","API failure and retry","Simulate 401,403,409,429,500 and offline in test environment"],["E2E-R020-T02","QA-20","API failure and retry","Verify actionable messages, safe retry and no duplicate mutation"],["E2E-R020-X01","QA-20","API failure and retry","Independent valid fixture and persisted outcome"],["E2E-R020-X02","QA-20","API failure and retry","Invalid and missing input / identifier"],["E2E-R020-X03","QA-20","API failure and retry","Minimum, maximum and immediately adjacent values"],["E2E-R020-X04","QA-20","API failure and retry","Stale state and concurrent actions"],["E2E-R020-X05","QA-20","API failure and retry","Timeout, offline and server rejection"],["E2E-R021-C01","QA-20","Keyboard and viewport","Render tab, controls and table alignment"],["E2E-R021-C02","QA-20","Keyboard and viewport","Role and tenant access"],["E2E-R021-C03","QA-20","Keyboard and viewport","Reload, empty/error state and retry"],["E2E-R021-T01","QA-20","Keyboard and viewport","Navigate controls with keyboard, inspect labels/focus and 360/768/1280/1920 layout"],["E2E-R021-T02","QA-20","Keyboard and viewport","Verify no clipped actions and only intentional horizontal scroll"],["E2E-R021-X01","QA-20","Keyboard and viewport","Independent valid fixture and persisted outcome"],["E2E-R021-X02","QA-20","Keyboard and viewport","Invalid and missing input / identifier"],["E2E-R021-X03","QA-20","Keyboard and viewport","Minimum, maximum and immediately adjacent values"],["E2E-R021-X04","QA-20","Keyboard and viewport","Stale state and concurrent actions"],["E2E-R021-X05","QA-20","Keyboard and viewport","Timeout, offline and server rejection"]]){let a,b;try{
const n=+id.slice(5,8),k=id.slice(-3);a=await fixture(id.toLowerCase());const {x,p,token}=a,t=(await x.login("b")).data.token;dbs.set(t,x);
const product={name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"};
const add=async(data,tk=token)=>api('/admin/products',tk,"POST",data),read=async tk=>api('/admin/products',tk);
const pa=await add(product),pb=await add({...product,name:"Beta coffee",sku:"BETA"},t);
await show(a,tabs[n]);let pass=false,detail="";
const before=await read(t);
if(n===5||k==="C02"){
const left=await read(token);assert.equal(left.length,1);assert.equal(left[0].id,pa.id);assert.ok(!JSON.stringify(left).includes("Beta coffee"));
for(const tk of [undefined,x.executive])assert.ok([401,403].includes((await request("/admin/products",tk)).status));
const deny=await request("/admin/products/"+pb.id,token,"PUT",{...pb,name:"wrong"});assert.ok([400,403,404,409].includes(deny.status),"wrong tenant status "+deny.status);
assert.deepEqual(await read(t),before);const order=await api('/stores/qa02-beta/orders',null,"POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:pb.id,quantity:1}]});
assert.equal((await api('/admin/orders',token)).length,0);assert.equal((await api('/admin/orders',t))[0].id,order.id);
for(const path of ["/owner/stores","/owner/system-health","/owner/backup"])assert.ok([401,403,404].includes((await request(path,token)).status));
detail="Two tenants, guest and Executive denied merchant product access, wrong tenant product mutation rejected, orders separated and owner routes unavailable.";pass=k==="C02"&&n===5}
if(n===18){for(const patch of [{price:"oops"},{stock:-1},{weightKg:false},{imageUrl:"invalid-url"}]){const z=await request('/admin/products',token,'POST',{...product,sku:"BAD",...patch});assert.ok([400,422].includes(z.status),"invalid "+Object.keys(patch)[0]+" "+z.status)}
assert.equal((await request('/admin/media',token,'POST',{promo:"data:image/gif;base64,"+Buffer.alloc(1048577).toString("base64"),name:"oversize.gif"})).status,400);
const saved=await add({...product,name:"Tea <b>sample</b>",sku:"RICH",description:"Tea <b>rich</b>"});b=await loginAgain(a);const list=await read(b.token);assert.equal(list.length,2);await show(b,"products");assert.equal(await b.p.locator("main b").filter({hasText:"sample"}).count(),0);assert.deepEqual(await read(t),before);detail="Malformed price, negative stock, invalid weight and image, oversized media denied. Harmless markup stored as text and independent Admin readback checked.";pass=["T01","X01","X02"].includes(k)}
if(k==="X04"){b=await loginAgain(a);await show(b,tabs[n]);await api("/admin/products/"+pa.id,b.token,"PUT",{...pa,name:"Revised"});for(let j=0;j<2;j++)assert.equal((await request("/admin/products/"+pa.id,token,"PUT",pa)).status,409);assert.equal((await read(token))[0].name,"Revised");detail+=" Two stale product saves denied, fresh winner retained.";pass=n===5||n===18}
if(n===20||k==="X05"||k==="C03"){const count=(await read(token)).length;
for(const err of [401,403,409,429,500,503,"timedout","internetdisconnected"]){const data={...product,sku:"TEST"+err};await p.route('**/api/admin/products',async r=>{await new Promise(done=>setTimeout(done,300));if(typeof err==="string")return r.abort(err);return r.fulfill({status:err,json:{message:"Temporary test rejection"}})},{times:1});
const write=()=>p.evaluate(async data=>{try{return (await fetch('/api/admin/products',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).status}catch{return 0}},data);
const baseline=await read(token);assert.equal(await write(),typeof err==="string"?0:err);assert.deepEqual(await read(token),baseline);assert.equal(await write(),200);assert.equal((await read(token)).length,baseline.length+1)}
assert.equal((await read(token)).length,count+8);detail+=" Eight browser transport faults including delayed offline, timeout, unauthorized and server rejection. Explicit retry applied once each.";pass=n===20&&["T01","X05"].includes(k)}
if(n===21||k==="C01"){for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:880});await p.keyboard.press("Tab");await p.waitForTimeout(85);const z=await p.evaluate(()=>[document.activeElement!==document.body,document.documentElement.scrollWidth<=innerWidth+2,[...document.querySelectorAll("main button,main input,main select")].filter(e=>e.offsetWidth&&!e.labels?.length&&![e.innerText,e.getAttribute('aria-label'),e.title,e.placeholder].some(v=>v?.trim())).length]);assert.deepEqual(z,[true,true,0])}detail+=" Keyboard, visible form names and root overflow at six widths.";pass=k==="C01"||k==="T01"||k==="X01"}
report(id,pass?"Passed":"Partial",screen+" "+detail+(pass?"":" Remaining "+task))
}catch(e){report(id,"Partial",e.message.slice(0,120));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}await browser.close()