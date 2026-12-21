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
try{assert.notEqual(a.token,b.token);const other=await api('/admin/products',c);
await open(a.p);await open(b.p);assert.deepEqual(await download(a.p),[]);
const product={name:"Independent green tea",price:1499.5,stock:5,category:"QA",weightKg:1,shippingCharge:0,sku:"GT-DEMO",description:"Fresh",imageUrl:"https://example.com/tea.png",published:true,promoKind:"None",promoValue:0,promoLabel:""};await api('/admin/products',b.token,'POST',product);
await b.p.reload();await b.p.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(t=>t.innerText==='Download product feed'&&!t.disabled));const expected=await download(b.p);assert.equal(expected.length,1,'B product read failed');assert.ok(expected[0].includes(product.name));
const first=await download(a.p),repeat=await download(a.p);await a.p.reload();const final=await download(a.p);
assert.deepEqual(await api('/admin/products',c),other);assert.equal((await api('/admin/products',b.token)).length,1,'B persisted product missing');assert.deepEqual(final,expected);
assert.equal(first.length,1,"Stale session exported "+first.length+" rows after session B added one product");assert.deepEqual(first,expected);assert.deepEqual(repeat,expected);
report("ADM-R009-X04","Passed","Two isolated browser sessions, second created product, first exported latest TSV twice, reload converged, second tenant unchanged.")
}catch(e){report("ADM-R009-X04","Failed",e.stack.slice(0,280));process.exitCode=1}finally{await browser.close()}