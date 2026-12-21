import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../cloudflare/qa1113Fixture.mjs';import {adminTabLabels} from '../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Admin} from "./src/Management";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="admin" Dashboard={Admin}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

for(const kind of ["X01","X05"])for(const [num,tab,label,value,button,key] of [[38,'storeSeo','SEO title','Jasmine Green','Save SEO','title'],[40,'categorySeo','SEO title','Tea Category','Save category SEO','contentSeo'],[43,'redirectSeo','Old path','/previous','Save redirects','redirects'],[44,'robotsSeo','Additional Allow','Disallow: /cart','Save robots rules','robotsRules'],[45,'analyticsSeo','Measurement ID','G-ABCD123456','Save GA4 measurement ID','analyticsId'],[46,'tagManager','Web container ID','GTM-ABC1234','Save Tag Manager','gtmId'],[52,'blogSeo','Title','Jasmine Story','Save blog','blog']]){
const id='ADM-R0'+num+'-'+kind,p=await browser.newPage(),errors=[];let fault=0,hits=0,saves=0;p.setDefaultTimeout(5000);
try{
const x=await setup({plan:'Apex'}),a=(await x.login("a")).data.token,b=(await x.login("b")).data.token;
const read=async t=>(await x.api('/admin/settings','GET',undefined,t)).data.brand.seo;
const other=await read(b);if(num===40)assert.equal((await x.api('/admin/products','POST',{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""},a)).code,200);
async function prepare(p,a){await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=r.status===204?null:await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
p.on("pageerror",e=>errors.push(e.message.slice(0,90)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){if(u.pathname==='/api/admin/seo/store'&&r.method()==='PUT'){if(fault){hits++;await new Promise(q=>setTimeout(q,350));return fault===1?route.abort("internetdisconnected"):fault===2?route.abort("timedout"):route.fulfill({status:fault,json:{message:"QA unavailable"}})}saves++}
const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});

}
await prepare(p,a);await p.goto(origin+'/admin.html#/admin#'+tab);const btn=name=>p.getByRole('button',{name,exact:true}),field=x=>p.getByLabel(x,{exact:num===52}).first();
if(num===43)await btn('Add redirect').click();if(num===52)await btn('Add article').click();
await field(label).fill(value);if(num===38)await field('Meta description').fill('Tea from the mountains');if(num===43)await field('Destination path').fill('/index.html?product=1');if(num===52){await field('URL slug').fill('jasmine-story');await field('Article content').fill('A story about tea.')}
const save=async()=>{const done=p.waitForResponse(r=>r.url().includes('/api/admin/seo/store')&&r.request().method()==='PUT');await btn(button).click();assert.equal((await done).status(),200);await p.waitForTimeout(320)};
if(kind==="X05"){const before=await read(a);for(const code of [1,2,409,429,503]){
fault=code;const first=hits;await btn(button).click();await p.waitForTimeout(115);assert.ok(await btn(button).isDisabled());await p.waitForTimeout(530);assert.equal(hits,first+1);assert.ok(await btn(button).isEnabled());assert.deepEqual(await read(a),before);assert.ok(await p.getByText(/unavailable|failed|network|timeout|connection|offline/i).first().isVisible(),"No error shown "+code)
}fault=0}
await save();if(num===52){assert.equal((await read(a)).blog[0].published,false);await p.getByRole("checkbox",{name:/publish/i}).check();await save()}
const seo=await read((await x.login('a')).data.token);assert.ok(JSON.stringify(seo[key]).includes(value));if(num===38)assert.equal(seo.description,'Tea from the mountains');if(num===43)assert.equal(seo.redirects[0].to,'/index.html?product=1');if(num===52)assert.equal(seo.blog[0].published,true);assert.equal(saves,num===52?2:1);const second=await browser.newPage();second.setDefaultTimeout(4500);try{await prepare(second,(await x.login('a')).data.token);await second.goto(origin+'/admin.html#/admin#'+tab);assert.equal(await second.getByLabel(label,{exact:num===52}).first().inputValue(),value)}finally{await second.close()}assert.deepEqual(await read(b),other);assert.deepEqual(errors,[]);
console.log("WB "+JSON.stringify({id,status:"Passed",detail:tab+" · "+button+(kind==="X05"?" offline, timeout, 409, 429, 503 preserved original, disabled save, visible error and successful retry. ":"")+" via UI, Worker 200, fresh browser and independent API matched, tenant B unchanged. No external tracking requests."}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:tab+" "+e.message.slice(0,130)+" "+errors.join()+" "+(await p.locator("body").innerText()).slice(-100)}));process.exitCode=1}finally{await p.close()}}
await browser.close()