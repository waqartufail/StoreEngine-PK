import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.ids=themes.map(t=>t.id);window.change=t=>S({...s,brand:{...s.brand,theme:t}});window.flip=()=>S({...s,brand:{...s.brand,theme:themes.find(t=>t.id!==s.brand.theme).id}});return <Admin settings={s} refresh={async()=>{}} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const product=await x.api("/admin/products","POST",{name:"Tea "+"Long name ".repeat(10),stock:10,price:500,sku:"T",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,category:"Tea",imageUrl:""},a);
assert.equal(product.code,200);
const order=await x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.data.id,quantity:1}]});assert.equal(order.code,200);
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const tabs=adminModules.filter(m=>["products","sales","customers","design"].includes(m.id)).flatMap(m=>m.items);
async function run(tab){
const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(8500);
const errors=[],calls=[],paths=new Set();let bad=false,injected=0;p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>window.initial=s,initial);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 paths.add(path);
 if(bad&&/\/api\/admin\/(products|warehouses|orders|draft-orders|fraud-risk|pos|customers|support|wholesale|templates|design-schedule|package-access)$/.test(path)){injected++;return route.fulfill({status:503,json:{message:"QA interruption"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path==="/admin")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.goto("https://exec-qa02.example/admin#"+tab);await p.locator(".merchantMain").waitFor();await p.waitForTimeout(420);
 const h=tab==="headerDesigner"?await p.locator(".merchantMain").innerText():await p.locator(".merchantMain h1").first().innerText();
 assert.ok(h.includes(adminTabLabels[tab])||tab==="headerDesigner"&&/Header/.test(h),"wrong panel "+h.slice(0,32));

 const labels=()=>p.locator(".merchantMain :is(button,input,select,textarea):visible").evaluateAll(xs=>xs.slice(6,38).map(e=>(e.textContent||e.placeholder||e.title||e.labels?.[0]?.textContent||e.getAttribute("aria-label")||e.type||"").trim().slice(0,25)).join("|"));
 console.log("UI",tab,await labels());
 console.log("READ",tab,[...paths].map(x=>x.split('/').pop()).join());
 
 await p.locator(".merchantMain").waitFor();assert.ok((await p.locator(".merchantMain").innerText()).includes(tab==="headerDesigner"?"Header":adminTabLabels[tab]));assert.equal(errors.length,0);console.log("RETRY",tab,injected);
 const themes=await p.evaluate(()=>window.ids);for(const t of themes){await p.evaluate(t=>window.change(t),t);await p.waitForTimeout(65);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"theme "+t)}
 for(let width of [320,390,768,1280,1920]){
 await p.setViewportSize({width,height:900});await p.waitForTimeout(150);
 const ctrl=p.locator(".merchantMain :is(input,button,select,textarea):visible:not(:disabled)").last();await ctrl.focus();assert.ok(await ctrl.evaluate(e=>e===document.activeElement),"focus "+width);await p.keyboard.press("Shift+Tab");
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width)}
 const session=await p.context().newCDPSession(p);await session.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await p.evaluate(()=>window.visualViewport.scale),2);await p.waitForTimeout(210);const heading=p.locator(".merchantMain h1,.merchantMain h2").first();await heading.evaluate(el=>el.scrollIntoView({block:"center",inline:"center"}));await p.waitForTimeout(200);assert.ok(await heading.isVisible());await session.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});await p.setViewportSize({width:390,height:910});await p.waitForTimeout(220);await heading.scrollIntoViewIfNeeded();await heading.tap({timeout:5000});
 assert.equal(errors.length,0);console.log("ZOOM",tab,themes.length);
 }catch(e){console.log("FAIL",tab,e.message.slice(0,210).replaceAll("\n"," "),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i+=3)await Promise.all(tabs.slice(i,i+3).map(run));
await browser.close();process.exitCode=failures?1:0;