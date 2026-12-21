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
const base = "https://fixture.example",
    expected = "0367463c588bc7df55e6289a5548f35308232d0f";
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
    console.log("WB " + JSON.stringify(results.at(-1)));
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
import {setup} from "../../cloudflare/qa1113Fixture.mjs";import {build} from "esbuild";
const bundle=await build({entryPoints:["src/main.jsx"],bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});

const x=await setup({plan:"Apex"});async function request(path,t,m="GET",b){let r=await x.api(path,m,b,t);return Response.json(r.data??{},{status:r.code})}
async function api(...args){let r=await request(...args);assert.ok(r.ok,args[0]+" HTTP "+r.status);return r.json()}
async function fixture(letter){
const token=(await x.login("a")).data.token,p=await browser.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(11000);
const f={p,token,slug:x.a.slug};fixtures.push(f);
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
await p.route("**/*",async route=>{
const r=route.request(),u=new URL(r.url());if(u.origin!==base)return route.abort();
if(u.pathname.startsWith('/api/')){let path=u.pathname.slice(4)+u.search;if(path.includes('subscription-payments')&&r.method()!=="GET"){paid++;return route.abort()}
let v=await x.api(path,r.method(),r.postData()?r.postDataJSON():undefined,token);return route.fulfill({status:v.code,json:v.data??{}})}
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

return route.fulfill({contentType:"text/html",body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});
p.on("pageerror",e=>console.log("UI error",e.message.slice(0,95)));return f}


browser=await chromium.launch();const a=await fixture("A"),b=await fixture("B"),c=(await x.login("b")).data.token;
const url=base+"/admin.html#/admin#commerceChannels",btn=p=>p.getByRole("button",{name:"Download product feed",exact:true});
const open=async p=>{await p.goto(url);await btn(p).waitFor();await p.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(t=>t.innerText==='Download product feed'&&!t.disabled))};
const download=async p=>{const pending=p.waitForEvent('download');await btn(p).click();const d=await pending;const chunks=[];for await(const part of await d.createReadStream())chunks.push(part);return Buffer.concat(chunks).toString().trim().split('\n').slice(1)};
const product={name:"Independent green tea",price:1499.5,stock:5,category:"QA",weightKg:1,shippingCharge:0,sku:"GT-DEMO",description:"Fresh",imageUrl:"https://example.com/tea.png",published:true,promoKind:"None",promoValue:0,promoLabel:""};
for(const [kind,f] of [["X02",a],["X05",b]]){
const id="ADM-R009-"+kind;
try{const page=f.p;await open(page);const other=await api('/admin/products',c);
if(kind==="X02"){
const before=await api('/admin/products',f.token);const r=await request('/admin/products',f.token,'POST',{...product,sku:'Invalid'.repeat(150)});
assert.ok([400,422].includes(r.status),"Invalid SKU response "+r.status);let error=await r.json();assert.ok(error.message&&/sku/i.test(error.message)&&!error.message.includes(f.token),"No SKU feedback: "+String(error.message).slice(0,100));assert.deepEqual(await api('/admin/products',f.token),before);
await api('/admin/products',f.token,'POST',product);let rows=await download(page);assert.equal(rows.length,1);assert.ok(rows[0].includes(product.name));assert.equal((await api('/admin/products',f.token))[0].sku,product.sku);assert.deepEqual(await api('/admin/products',c),other);report(id,"Passed","Malformed oversized SKU rejected with field-specific message. No catalog mutation, valid SKU persisted, live component generated one correct row on isolated Worker.")
}else{
if(!(await api('/admin/products',f.token)).length)await api('/admin/products',f.token,'POST',{...product,sku:"CONTROL-TEA"});
const original=await api('/admin/products',f.token);let files=0;page.on("download",()=>files++);
for(const code of [1,2,409,429,503]){
let hits=0;const fail=async route=>{hits++;await new Promise(r=>setTimeout(r,550));return code===1?route.abort("internetdisconnected"):code===2?route.abort("timedout"):route.fulfill({status:code,json:{message:"Controlled failure"}})};
await page.route("**/api/admin/products*",fail);
const n=files;await btn(page).click();await page.getByText("Refreshing products for export…").first().waitFor();assert.ok(await btn(page).isDisabled());await page.getByText(/Could not refresh products/).first().waitFor();assert.equal(hits,1);assert.equal(files,n);await page.unroute("**/api/admin/products*",fail);
const rows=await download(page);assert.equal(rows.length,1);assert.ok(rows[0].includes(product.name));assert.equal(files,n+1);assert.equal(await page.getByText(/Could not refresh products/).count(),0)
}
assert.deepEqual(await api('/admin/products',f.token),original);assert.deepEqual(await api('/admin/products',c),other);
report(id,"Passed","Isolated QA export. Delay, offline, timeout, 409, 429 and 503 showed loading then retry, zero false downloads. Each retry returned exactly one correct file. Both tenants unchanged.")
}
}catch(e){report(id,"Review",e.message.slice(0,140));process.exitCode=1}}
await browser.close()