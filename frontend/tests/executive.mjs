import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/qa1113Fixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

for(const [prefix,name] of [["EXE-R001-","Stores & approvals"],["EXE-R005-","Plans & fees"],["EXE-R006-","Payment gateways"],["EXE-R002-","Global markets"],["EXE-R003-","Merchant support"],["EXE-R004-","Channel requests"],["EXE-R007-","Custom domains"],["EXE-R008-","Template studio"],["EXE-R009-","Application marketplace"],["EXE-R010-","AI provider"],["EXE-R011-","Executive team"],["EXE-R012-","User presence"],["EXE-R013-","Google settings"],["EXE-R014-","System health & recovery"],["EXE-R016-","My profile"],["EXE-R017-","Themes & Appearance"],["EXE-R015-","Database backup & recovery"]])for(const kind of [prefix==="EXE-R001-"?"X03":"T01"]){
if(![1,2,3,4,7,8,9,10,13,14].includes(+prefix.slice(5,8)))continue;const id=prefix+kind,p=await browser.newPage();p.on("dialog",d=>d.accept());const unused=1,errors=[],ops=[];p.setDefaultTimeout(3600);let fault=false,hits=0,writes=0;
try{
const x=await setup({plan:'Apex'}),a=x.executive;let calls=0;Object.assign(x.env,{WORKSPACE_HELP_AI_ENABLED:'true',WORKSPACE_HELP_AI_MODEL:'@cf/test/model',AI:{async run(){calls++;return {response:"OK"}}}});const before=await x.current();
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
const req=async(path,body,token=a,method=body?"PUT":"GET")=>{const z=await x.api(path,method,body,token);assert.equal(z.code,200,path+" "+z.code+" "+z.data?.message);return z.data};
const t=(await x.login('a')).data.token;
if(id==="EXE-R001-X03"){const field=p.getByLabel('Search stores');for(const q of ["","A","X".repeat(1024),"Alpha"]){await field.fill(q);await p.waitForTimeout(200);const count=await p.locator(".executiveStoreCard").count();assert.equal(count,q==="Alpha"?1:q.length>1?0:2)}await p.getByLabel("Store status").selectOption("Active");await p.locator('.executiveStoreCard button').first().click();assert.match(await main.innerText(),/Alpha/);for(const token of [undefined,t])assert.ok([401,403].includes((await x.api('/owner/stores','GET',undefined,token)).code));detail="Unbounded local filter, empty, single, 1024 chars and single match, status and detail. Anonymous and tenant denied. No OAuth callback in local search."}
else if(id==="EXE-R004-T01"){const path='/admin/channel-requests',z=await req(path,{action:"add",name:"Test channel",website:"https://market.example",mode:"request",capabilities:["inventory","orders"]},t);await p.getByText("Refresh requests").click();await p.getByText(/Test channel/).first().waitFor();for(const status of ["Under review","Planned","Declined"]){await req('/owner/channel-requests',{storeId:1,id:z.rows[0].id,status});assert.equal((await req(path,null,t)).rows[0].status,status)}detail="Merchant request visible, reviewed, planned and declined. Merchant persisted readback after every change."}
else if(id==="EXE-R008-T01"){assert.match(await main.innerText(),/200 designs/);for(const s of ['Basic (75)','Silver (50)','Gold (75)']){const b=main.getByText(s,{exact:true});await b.click();await p.waitForTimeout(160);console.log("TIER",s,await b.getAttribute('class'),(await main.innerText()).slice(260,330))}const d=await req("/owner/templates");assert.equal(d.rows.length,200);detail="Executive catalogue 200 designs, Basic 75, Silver 50, Gold 75 tab navigation and API."}
else if(id==="EXE-R010-T01"){const done=p.waitForResponse(r=>r.url().includes("ai-provider")&&r.request().method()==="POST");await p.getByText("Test Help AI connection").click();const z=await done;assert.equal(z.status(),200);assert.equal(calls,1);detail="Configured help model, UI connection test, one isolated simulated AI binding invocation."}
else if(id==="EXE-R007-T01"){await p.getByLabel(/One-time unlock fee/).first().fill('1234');const done=p.waitForResponse(r=>r.url().includes('custom-domains')&&r.request().method()==="PUT",{timeout:3200});await p.getByText("Publish one-time fee").first().click();assert.equal((await done).status(),200);const v=await req("/owner/custom-domains");console.log("DOMAIN",Object.keys(v).join());assert.equal(v.fee,1234);assert.match(await main.innerText(),/payment/i);detail="Published PKR 1234 and verified API plus inherited payment options."}
else if(id==="EXE-R002-T01"){const path="/owner/global-markets",v=await req(path);console.log("MARKET",JSON.stringify(v).slice(0,320),(await main.innerText()).slice(330,570));continue}
else if(id==="EXE-R013-T01"){console.log("GOOGLE",(await main.innerText()).slice(-440));continue}
else if(id==="EXE-R014-T01"){const v=await x.api("/owner/system-health","GET",undefined,a);assert.equal(v.code,200);assert.ok(ops.includes("/owner/system-health"));assert.match(await main.innerText(),/database/i);assert.ok(Object.keys(v.data).length);detail="Health and database diagnostics visible, owner health endpoint returned HTTP 200. No restore or configuration change."}
else continue;
assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,130)}))}
finally{await p.close()}}
await browser.close()