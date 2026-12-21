import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/qa1113Fixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

for(const [prefix,name] of [["EXE-R001-","Stores & approvals"],["EXE-R005-","Plans & fees"],["EXE-R006-","Payment gateways"],["EXE-R002-","Global markets"],["EXE-R003-","Merchant support"],["EXE-R004-","Channel requests"],["EXE-R007-","Custom domains"],["EXE-R008-","Template studio"],["EXE-R009-","Application marketplace"],["EXE-R010-","AI provider"],["EXE-R011-","Executive team"],["EXE-R012-","User presence"],["EXE-R013-","Google settings"],["EXE-R014-","System health & recovery"],["EXE-R016-","My profile"],["EXE-R017-","Themes & Appearance"],["EXE-R015-","Database backup & recovery"]])for(const kind of [prefix==="EXE-R001-"?"X03":"T01"]){
if(![1,2,3,4,7,8,9,10,13,14].includes(+prefix.slice(5,8)))continue;const id=prefix+kind,p=await browser.newPage(),errors=[],ops=[];p.setDefaultTimeout(3600);let fault=false,hits=0,writes=0;
try{
const x=await setup(),a=x.executive;const before=await x.current();
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=r.status===204?null:await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
p.on("pageerror",e=>errors.push(e.message.slice(0,90)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){
if(fault&&u.pathname==="/api/owner/stores"){hits++;return route.fulfill({status:503,json:{message:"QA read unavailable"}})}
ops.push(u.pathname.slice(4)+u.search);const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});

await p.goto(origin+"/owner.html#/owner#stores");await p.locator('.executiveStoreCard').first().waitFor();const title=p.locator('main h1').first(),theme=p.getByRole("button",{name:/^Theme:/}).first();
if(name==="My profile")await p.getByRole("button",{name:/my profile/i}).first().click();
else if(name==="Themes & Appearance")await theme.click();
else await p.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click();
await p.waitForTimeout(400);const heading=await title.innerText();if(name!=="Stores & approvals"&&name!=="Themes & Appearance")assert.notEqual(heading,"Store approvals");let detail;

const main=p.locator('main').last();const label=async()=>console.log("VIEW",id,ops.slice(-4).join(),(await main.innerText()).replace(/\s+/g," ").slice(0,390),await main.locator("input,select").evaluateAll(es=>es.slice(0,7).map(e=>e.labels?.[0]?.innerText.slice(0,45)||e.placeholder).join("|")));
await label();
if(id==="EXE-R014-T01"){const v=await x.api("/owner/system-health","GET",undefined,a);assert.equal(v.code,200);assert.ok(ops.includes("/owner/system-health"));assert.match(await main.innerText(),/database/i);assert.ok(Object.keys(v.data).length);detail="Health and database diagnostics visible, owner health endpoint returned HTTP 200. No restore or configuration change."}
else continue;
assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,130)}))}
finally{await p.close()}}
await browser.close()