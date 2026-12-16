import {setup} from "../cloudflare/qa1113Fixture.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import StoreSupport from "./src/StoreSupport";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.themeCount=themes.length;window.flip=i=>S({...s,brand:{...s.brand,theme:themes[i].id}});if(location.hash==="#guest")return <StoreSupport path="/stores/qa02-alpha" policy={{title:"Customer support",enabled:true}}/>;return <Admin settings={s} refresh={async()=>S(await (await fetch("/api/admin/settings")).json())} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {paymentNames,adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const tabs=["cookieConsent","traffic"];
async function run(tab){
const x=await setup({plan:tab==="domainPayment"?"Launch":"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const prod=(await x.api("/admin/products","POST",{name:"Tea "+"Long name ".repeat(10),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,description:"Black tea",imageUrl:"https://example.com/tea.jpg"},a)).data;
const o=await x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:prod.id,quantity:1}]});
if(tab==="pos"){const cfg=(await x.api("/admin/pos","GET",undefined,a)).data.settings,id=crypto.randomUUID();let c=await x.api("/admin/pos","PUT",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},a);assert.equal(c.code,200);const opened=await x.api("/admin/pos","POST",{operation:"open",registerId:id,opening:1000,requestId:crypto.randomUUID()},a);assert.equal(opened.code,200)}
 if(tab==="support"){const cfg=(await x.api("/admin/support","GET",undefined,a)).data.policy;assert.equal((await x.api("/admin/support","PUT",{...cfg,enabled:true},a)).code,200)}
await x.api("/admin/orders/"+o.data.id+"/status","PATCH",{status:"Delivered"},a);
let bad=0,hits=0,done=0,armed=false;
const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(5000);
p.on("dialog",d=>d.accept());const errors=[],calls=[];p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>window.initial=s,initial);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 const target=armed&&path.startsWith("/api/admin/");
 if(!armed&&!calls.includes(path))calls.push(path);if(target&&bad){hits++;await new Promise(res=>setTimeout(res,180));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"QA retry"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(target&&out.code<300)done++;if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path==="/admin")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.goto("https://exec-qa02.example/admin#"+tab);await p.locator(".merchantMain").waitFor();await p.waitForTimeout(420);
const main=p.locator(".merchantMain"),title=async()=>(await main.innerText()).slice(0,68).replaceAll("\n"," ");
console.log("PANEL",tab,await title(),calls.join(","),await main.locator('button').evaluateAll(els=>els.map(b=>b.innerText).filter(Boolean).slice(-5).join("/").slice(-95).replaceAll("\n"," ")));

if(tab==="cookieConsent"){
await main.getByLabel("Enable cookie consent banner").check();await main.getByLabel("Banner title").fill("Z".repeat(100));await main.getByText("Save cookie consent").click();
await main.getByText("Cookie consent settings saved.",{exact:false}).waitFor();
const fresh=(await x.api("/admin/settings","GET",undefined,a)).data;let saved=fresh.brand.homepage.advancedStore.consent;assert.ok(saved.enabled);assert.equal(saved.title,"Z".repeat(100));const stale=await x.api("/admin/brand","PUT",{...initial.brand,version:initial.version},a);assert.equal(stale.code,409);
}else{let panel=main.locator(".trafficReport");await panel.locator(".chartFilters select").nth(1).selectOption("01");for(let g of ["Month","Year","Date"]){await panel.locator(".chartFilters select").first().selectOption(g);for(let style of ["Line","Area","Scatter","Bar"]){await panel.locator(".chartFilters select").last().selectOption(style);assert.equal(await panel.locator(".chartFilters select").last().inputValue(),style);assert.equal(await panel.locator('[role="alert"]').count(),0)}}assert.match(await panel.innerText(),/Current sessions/)}
console.log("PASS saved",tab);
}catch(e){console.log("FAIL",tab,e.message.replaceAll("\n"," ").slice(0,145),errors);failures++}finally{await p.close()}}
for(let i=0;i<tabs.length;i+=4)await Promise.all(tabs.slice(i,i+4).map(run));await browser.close();process.exitCode=failures?1:0;