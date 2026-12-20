import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../cloudflare/qa1113Fixture.mjs';import {adminTabLabels} from '../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};
for(const [i,act,confirm] of [[2,"Activate","Confirm activation"],[3,"Suspend","Confirm suspension"],[4,"Set plan","Confirm plan assignment"],[5,"Delete permanently","Confirm permanent deletion"]]){
const id="EXE-R001-T0"+i,p=await browser.newPage();p.setDefaultTimeout(6000);const errors=[];
try{
const x=await setup(i===2?{status:"Pending",plan:"",expiresAt:null,tierOnboarding:false,tierTrialUsed:false,planSelectionRequired:true}:i===4?{subscriptionPayments:[paid]}:{}),a=x.executive;
const bt=(await x.login("b")).data.token;const snapshot=async()=>Promise.all(["settings","products","orders"].map(async path=>{let r=await x.api("/admin/"+path,"GET",undefined,bt);assert.equal(r.code,200);return r.data}));const first=await snapshot();const before=await x.current(),other=async()=> (await x.rows()).find(o=>o.id===2),beta=await other(),publicCode=async()=> (await x.api("/stores/qa02-alpha")).code;
const token=i===3?(await x.login("a")).data.token:null;
if(i===5)assert.equal((await x.update("Suspend")).code,204);
if(i===2)assert.equal(await publicCode(),404);
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=r.status===204?null:await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
p.on("pageerror",e=>errors.push(e.message.slice(0,90)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});
const card=p.locator('.executiveStoreCard').filter({hasText:"QA02 Alpha"}),detail=p.locator('.executiveStoreDetail');await p.goto(origin+"/owner.html#/owner#stores");await card.click();
const btn=name=>p.getByRole("button",{name,exact:true});const plan=i===4?"Momentum":"Launch";if(i===4||i===2)await detail.getByLabel("Approval plan",{exact:false}).selectOption({label:plan});
async function perform(action,label){await btn(action).click();if(i===5){assert.ok(await btn(label).isDisabled());await p.getByPlaceholder(x.a.name,{exact:true}).fill(x.a.name);await p.getByPlaceholder(x.a.slug,{exact:true}).fill(x.a.slug)}
const resp=p.waitForResponse(r=>r.url().endsWith("/api/owner/stores/1")&&r.request().method()!=="GET");await btn(label).click();assert.equal((await resp).status(),i===5?200:204);await p.waitForTimeout(300)}
await perform(act,confirm);if(i===3){assert.equal(await publicCode(),404);assert.equal((await x.current()).status,"Inactive");assert.ok([401,403].includes((await x.api("/admin/settings","GET",undefined,token)).code));await perform("Resume","Confirm resume")}
await p.reload();await p.locator(".executiveStoreCard,.executiveStoreDetail").first().waitFor();const result=await x.current();
if(i===5){assert.equal(result,undefined);assert.equal(await card.count(),0);assert.equal(await publicCode(),404)}else{if(!await detail.isVisible())await card.click();await detail.waitFor();assert.equal(result.status,"Active");assert.equal(result.plan,plan);assert.equal(await publicCode(),200);assert.equal((await x.login("a")).code,200)}
if(i===3)assert.equal(before.expiresAt,result.expiresAt);
if(i===4){assert.ok(Date.parse(result.expiresAt)>Date.now());assert.ok((await x.api("/owner/payment-history","GET",undefined,a)).data.some(h=>h.id===paid.id&&h.reference===paid.transactionId))}
const fresh=await other();let changes=Object.keys({...fresh,...beta}).filter(k=>JSON.stringify(fresh[k])!==JSON.stringify(beta[k]));console.log("DIFF",i,changes);assert.deepEqual(changes.filter(k=>!/(?:presenceCheckedAt|serverTime|checkedAt|generatedAt|asOf|now)$/i.test(k)),[]);const norm=v=>JSON.stringify(v,(k,x)=>/^(?:presenceCheckedAt|serverTime|checkedAt|generatedAt|asOf|now)$/i.test(k)?null:x);assert.ok(norm(first)===norm(await snapshot()),"tenant B settings/catalog/orders changed");assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:"Passed",detail:"Synthetic Executive UI "+act+(i===3?" + Resume":"")+", confirmation, Worker success, reload, persisted state and public visibility, other tenant unchanged. "+(i===4?"Payment history retained.":"")}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,170)+" "+errors.join()+" "+(await p.locator("body").innerText()).slice(-130)}));process.exitCode=1}finally{await p.close()}}
await browser.close()