import {chromium} from "playwright-core";import {build} from "esbuild";import assert from "node:assert/strict";
import {setup} from "../cloudflare/qa1113Fixture.mjs";import {gatewayCatalog} from "../checkout-service/paymentCatalog.mjs";import {themes} from "./src/themes.js";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Providers from "./src/PaymentProviders";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<Providers base="/admin" selectedProvider="new"/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch(),origin="https://fixture.example";
for(const kind of ["X01","X02","X04","C03","X05","C01"])for(const [i,provider] of gatewayCatalog.slice(0,13).entries()){
const id="ADM-R"+String(i+96).padStart(3,"0")+"-"+kind;let page,errors=[],writes=0,down=0,notes=[],hits=0;
try{
const x=await setup({plan:"Apex"}),login=async()=> (await x.login("a")).data.token;let token=await login();
const get=async(path,t=token)=>{const r=await x.api("/admin/"+path,"GET",undefined,t);assert.equal(r.code,200);return r.data};
const catalog=await get("payment-gateway-catalog");assert.ok(catalog.gateways.some(g=>g.id===provider.id));assert.equal(catalog.country,"PK");assert.deepEqual(await get("payment-providers"),[]);
async function open(){
page=await browser.newPage({hasTouch:true});page.setDefaultTimeout(2500);page.on("pageerror",e=>errors.push(e.message.slice(0,120)));
await page.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();const path=u.pathname;
if(path==="/app.js"||path==="/app.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
if(path.startsWith("/api/")){
if(route.request().method()!=="GET"){writes++;return route.abort()}
if(down&&path.endsWith("/payment-gateway-catalog")){hits++;await new Promise(r=>setTimeout(r,230));return down===1?route.abort("internetdisconnected"):route.fulfill({status:down,json:{message:"Catalog unavailable"}})}
return route.fulfill({json:await get(path.slice(11))})}
return route.fulfill({contentType:"text/html",body:'<div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});await page.goto(origin+"/")}
async function select(){const el=page.getByLabel(/^Payment gateway/).first();await el.selectOption(provider.id);assert.equal(await el.inputValue(),provider.id);assert.match(await page.locator("body").innerText(),/Pakistan.*PKR/);return el}
await open();const field=await select();
if(kind==="X01"){await page.close();const t=await login();assert.notEqual(t,token);token=t;await open();await select();assert.deepEqual(await get("payment-gateway-catalog"),catalog);notes.push("two independent browser sessions and catalog readbacks")}
if(kind==="X02"){
for(const adapterId of ["unknown-qa",null,{}]){const r=await x.api("/admin/payment-providers","PUT",{action:"save",adapterId,environment:"sandbox"},token);assert.ok([400,403,409,422].includes(r.code),"invalid provider "+r.code);assert.ok(r.data.message);assert.doesNotMatch(r.data.message,/credentialVault|stack|sqlite/i)}
assert.deepEqual(await get("payment-providers"),[]);await page.reload();await select();notes.push("unknown, missing and malformed adapter rejected; valid eligibility read restored")}
if(kind==="X04"){
const changed=await x.update("Set plan","Launch");assert.equal(changed.code,204);const live=await login();const expected=await get("payment-gateway-catalog",live);assert.notDeepEqual(expected.limits,catalog.limits);
for(const r of await Promise.all([1,2].map(()=>x.api("/admin/payment-gateway-catalog","GET",undefined,token)))){if(r.code===200)assert.deepEqual(r.data,expected);else assert.ok([401,409].includes(r.code))}
token=live;await page.reload();await select();assert.deepEqual(await get("payment-gateway-catalog"),expected);notes.push("Apex to Launch, two stale reads checked against fresh actor, page reloaded")}
if(kind==="C03"||kind==="X05"){
for(const code of kind==="C03"?[503]:[1,409,429,503]){down=code;let prev=hits;await page.reload();await page.getByText(/catalog unavailable|fetch|network|connection|unavailable|failed/i).first().waitFor();assert.ok(hits>prev);assert.equal(await field.count(),0);down=0;await page.reload();await select();assert.equal(await page.getByText("Catalog unavailable").count(),0);notes.push("recovered "+code)}
}
if(kind==="C01"){
for(const [j,width] of [360,768,1280,1920].entries()){await page.setViewportSize({width,height:900});await page.evaluate(t=>{for(const [k,v] of Object.entries(t.vars))document.documentElement.style.setProperty("--"+k,v)},themes[j]);await field.focus();await page.keyboard.press("Tab");assert.ok(await page.evaluate(()=>document.activeElement!==document.body&&document.documentElement.scrollWidth<=innerWidth+2&&[...document.querySelectorAll('input,select,button,textarea')].filter(e=>e.getBoundingClientRect().width>0).every(e=>{const r=e.getBoundingClientRect();return r.left>=-2&&r.right<=innerWidth+2&&(e.labels?.length||e.getAttribute("aria-label")||e.textContent.trim()||e.title)})),"bounds/label/focus "+width);notes.push(width)}
}
assert.deepEqual(errors,[]);assert.equal(writes,0);assert.deepEqual(await get("payment-providers"),[]);
console.log("WB "+JSON.stringify({id,status:"Passed",detail:provider.name+" · synthetic PK catalog, actual provider screen, "+notes.join(", ")+", zero stored providers, no payment"}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Review",detail:provider.name+" "+e.message.slice(0,138)+" "+errors.join(" ")}));process.exitCode=1}finally{await page?.close()}
}
await browser.close()