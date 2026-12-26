import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";


import {paymentProviders} from '../../cloudflare/paymentFoundation.mjs'
import {reserveSubscription,activateSubscription} from '../../cloudflare/subscriptionPayments.mjs'
async function open(x,a){const p=await browser.newPage(),ops=[],errors=[],name="Payment gateways";let fault=false;p.setDefaultTimeout(6600);
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=r.status===204?null:await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
p.on("pageerror",e=>errors.push(e.message.slice(0,90)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){
if(fault&&u.pathname==="/api/owner/stores"){hits++;return route.fulfill({status:503,json:{message:"QA read unavailable"}})}
ops.push(u.pathname.slice(4)+u.search);const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});

await p.goto(origin+"/owner.html#/owner#stores");await p.locator('.executiveStoreCard').first().waitFor();const title=p.locator('main h1').first(),theme=p.getByRole("button",{name:/^Theme:/}).first();
if(name==="My profile")await p.getByRole("button",{name:/my profile/i}).first().click();
else if(name==="Themes & Appearance")await theme.click();
else await p.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click();

await p.waitForTimeout(700);assert.equal(await title.innerText(),"Payment gateway");assert.deepEqual(errors,[]);return p}
for(const k of ["X05"]){
const id="EXE-R006-"+k;let detail="",page,fresh
try{
const {setup}=await import("../../cloudflare/prep26.mjs?case="+k)
const secret=crypto.randomUUID(),input={action:"save",name:"QA gateway",adapterId:"safepay",environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"},credentials:{apiKey:crypto.randomUUID(),secretKey:secret,webhookSecret:crypto.randomUUID()}}

const slug="qa06-qa-ci-"+process.env.GITHUB_RUN_ID+"-1-payments",draft={id:crypto.randomUUID(),transactionId:"track_123456789",plan:"Launch",environment:"sandbox",adapterId:"safepay",checkoutMode:"embedded",fee:100.01,amount:10001,currency:"PKR",status:"pending",createdAt:new Date().toISOString()}
let snapshot
const x=await setup(k==="T04"?{slug,email:slug+"@example.com"}:{},false,async(d,env)=>{
snapshot=d;d.stores[0].businessCountry="PK";d.stores[1].businessCountry="GB";d.globalMarkets.push({country:"GB",paymentGateways:["stripe"]})
if(k==="T04"){
await paymentProviders(d,null,"PUT",{...input,checkoutMode:"embedded"},env)
const gateway=d.paymentProviders[0];Object.assign(draft,{providerId:gateway.id,providerRevision:gateway.updatedAt})
d.stores[0].subscriptionPayments=[draft]
}})
const t=x.executive,other=(await x.login("exec","owner")).data.token
const p="/owner/payment-providers",get=async token=>{const z=await x.api(p,"GET",undefined,token);assert.equal(z.code,200);return z.data},save=(data,token=t)=>x.api(p,"PUT",data,token)

const original=globalThis.fetch
if(k==="T04"){
globalThis.fetch=async url=>{if(!String(url).includes(draft.transactionId))throw Error("Unexpected provider request")
return Response.json({data:{client:input.credentials.apiKey,metadata:{order_id:draft.id},token:draft.transactionId,environment:"sandbox",state:"TRACKER_STARTED",mode:"payment",purchase_totals:{quote_amount:{amount:draft.amount,currency:"PKR"}},intent:"pay",next_actions:{pay:{kind:"PAYER_AUTH_SETUP"}}}})}
page=await open(x,t)
const read=async()=> (await x.api("/owner/payment-history","GET",undefined,other)).data.find(r=>r.id===draft.id)
const row=await read();assert.equal(row.amount,100.01);assert.equal(row.reference,draft.transactionId);assert.match(row.status,/not submitted/)
const clear=(patch={})=>x.api("/owner/subscription-payments","POST",{action:"clearQaFixture",storeId:1,id:draft.id,slug,confirm:true,...patch},t)
assert.equal((await clear({slug:"other"})).code,409);const result=await clear();assert.equal(result.code,200,result.data?.message);assert.equal((await read()).status,"Cleared sandbox session");assert.equal((await clear()).code,409);detail="Synthetic untouched QA embedded draft reviewed at PKR 100.01. Wrong slug and repeat denied. Simulated tracker verified and history updated without a payment."
}else{
let stage=200,requests=0;
globalThis.fetch=async(u,o)=>{if(!String(u).includes("/client/passport/v1/token"))return original(u,o)
assert.equal(o.headers['X-SFPY-MERCHANT-SECRET'],secret);requests++
await new Promise(done=>setTimeout(done,520));if(stage===0)throw new Error("offline")
await new Promise(done=>setTimeout(done,240))
return Response.json({data:"synthetic-passport"},{status:stage})}
const initial=await get(t);assert.equal(initial.length,0)
if(k==="X02"){for(const patch of [{name:""},{checkoutMode:"bad"},{environment:"wrong"},{credentials:{apiKey:"bad value"}}]){const d=await save({...input,...patch});assert.ok(d.code>=400&&d.code<500,'invalid field '+Object.keys(patch)[0]+' returned '+d.code);assert.deepEqual(await get(t),initial)}}
const post=await save(input);assert.equal(post.code,200,post.data.message)
const first=(await get(other))[0];assert.ok(first.credentialsConfigured);assert.equal(first.checkoutMode,"hosted");assert.ok(!JSON.stringify(first).includes(secret))
const test=()=>x.api(p+"/test","POST",{id:first.id},t)
if(k==="X05"){for(stage of [0,409,429,503]){const r=await test();assert.ok(r.code>=400);assert.ok(!(await get(other))[0].connectionVerifiedAt)}stage=200}
const check=await test();assert.equal(check.code,200,check.data.message);assert.equal(check.data.authenticated,true)
let current=(await get(other))[0];assert.ok(current.connectionVerifiedAt)
assert.equal((await x.api(p)).code,401)
detail="Executive saved synthetic Safepay sandbox gateway, authenticated via isolated passport simulator and verified persisted connectivity in a second session. No live provider call."
if(k==="X02")detail+=" Missing name, invalid mode/environment and malformed credentials refused before valid retry."
if(k==="X05")detail+=" Offline, 409/429/503 recovered. API only, UI feedback not verified."

page=await open(x,t)
console.log('PANEL',k,(await page.locator("main").innerText()).slice(0,305))
if(k==="X05"){
await page.getByRole("button",{name:"Configure",exact:true}).first().click()
const btn=page.getByRole("button",{name:"Test saved connection",exact:true}).first()
for(stage of [0,409,429,503,200]){
const wait=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith("/payment-providers/test"))
await btn.click();await page.waitForTimeout(95);assert.ok(await btn.isDisabled())
const result=await wait;assert.equal(result.ok(),stage===200)
await page.waitForTimeout(520);assert.ok(await btn.isEnabled())
assert.equal(!!(await get(t))[0].connectionVerifiedAt,stage===200)
console.log('TEST',stage,result.status(),(await page.locator("main .feedback").allInnerTexts()).join(" ").slice(0,86));assert.ok(await page.locator("main .feedback:visible").count())
}
detail="Portal Test saved connection with simulated provider offline, delayed 409, 429 and 503. Busy and error state, verified field cleared then restored on successful retry."
}
if(k==="T02"){
const methods=async()=> (await x.api("/owner/payment-methods","GET",undefined,t)).data
let list=await methods();const method=list.find(m=>m.kind==="bank");Object.assign(method,{enabled:true,country:"PK",accountName:"QA bank",accountNumber:"0000"})
const saved=await x.api("/owner/payment-methods","PUT",{methods:list},t);assert.equal(saved.code,200,saved.data.message)
assert.ok((await methods()).find(m=>m.kind==="bank").enabled)
for(const uid of ["a","b"]){const merchant=(await x.login(uid)).data.token;const res=await x.api("/admin/plans","GET",undefined,merchant);assert.equal(res.code,200);assert.equal(res.data.paymentMethods.some(m=>m.kind==="bank"),uid==="a")}
detail="Pakistan-only subscription bank destination persisted and visible to PK merchant, absent for GB merchant."
}
if(k==="X01"){fresh=await open(x,other);const row=(await get(other))[0];assert.equal(row.name,"QA gateway");assert.equal(row.id,current.id);assert.ok(row.connectionVerifiedAt);assert.ok((await fresh.locator("main").innerText()).includes("QA gateway"));detail+=" Second browser confirms saved name and authenticated provider ID."}
if(k==="X03"){
await paymentProviders(snapshot,null,"PUT",input,x.env);const provider=snapshot.paymentProviders[0];provider.connectionVerifiedAt=new Date().toISOString()
const method={kind:"custom-"+provider.id,providerId:provider.id,type:"api",country:"PK",enabled:false}
snapshot.planPaymentMethods=[method]
for(const fee of [0,0.01,100.01]){const shop=structuredClone(snapshot.stores[0]);snapshot.planFees=[{name:"Momentum",fee}];const body={name:"Momentum",fee,paymentMethod:method.kind};method.enabled=false;assert.throws(()=>reserveSubscription(snapshot,shop,body,x.env));method.enabled=true;if(!fee){assert.throws(()=>reserveSubscription(snapshot,shop,body,x.env));continue}
const receipt=reserveSubscription(snapshot,shop,body,x.env);assert.equal(receipt.amount,Math.round(fee*100));const row=shop.subscriptionPayments[0];row.status="pending";row.transactionId=crypto.randomUUID();assert.throws(()=>reserveSubscription(snapshot,shop,body,x.env))
const evidence={status:"paid",reference:row.id,transactionId:row.transactionId,amount:row.amount,currency:"PKR",captureId:crypto.randomUUID()};activateSubscription(snapshot,shop,row,evidence,x.env);const after=shop.expiresAt;activateSubscription(snapshot,shop,row,evidence,x.env);assert.equal(shop.expiresAt,after);assert.equal(shop.subscriptionPayments.length,1);assert.equal(row.status,"paid")}
detail="Enable/disable, zero denied and PKR 0.01/100.01 reserved at exact minor units. Pending lock and repeated capture preserved one renewal."
}
}
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,190)}));process.exitCode=1}finally{await page?.close();await fresh?.close()}}
await browser.close()