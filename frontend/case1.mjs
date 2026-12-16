import {setup} from "../cloudflare/qa1113Fixture.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import StoreSupport from "./src/StoreSupport";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.themeCount=themes.length;window.flip=i=>S({...s,brand:{...s.brand,theme:themes[i].id}});if(location.hash==="#guest")return <StoreSupport path="/stores/qa02-alpha" policy={{title:"Customer support",enabled:true}}/>;return <Admin settings={s} refresh={async()=>S(await (await fetch("/api/admin/settings")).json())} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {paymentNames,adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const tabs=adminModules.find(x=>x.id==="analytics").items.filter(x=>!["traffic","cookieConsent","customReportBuilder"].includes(x));
async function run(tab){
const x=await setup({plan:tab==="domainPayment"?"Launch":"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const prod=(await x.api("/admin/products","POST",{name:"Tea "+"Long name ".repeat(10),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""},a)).data;
const o=await x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:prod.id,quantity:1}]});
if(tab==="pos"){const cfg=(await x.api("/admin/pos","GET",undefined,a)).data.settings,id=crypto.randomUUID();let c=await x.api("/admin/pos","PUT",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},a);assert.equal(c.code,200);const opened=await x.api("/admin/pos","POST",{operation:"open",registerId:id,opening:1000,requestId:crypto.randomUUID()},a);assert.equal(opened.code,200)}
 if(tab==="support"){const cfg=(await x.api("/admin/support","GET",undefined,a)).data.policy;assert.equal((await x.api("/admin/support","PUT",{...cfg,enabled:true},a)).code,200)}
await x.api("/admin/orders/"+o.data.id+"/status","PATCH",{status:"Delivered"},a);
for(const source of ["Direct","Referral","Paid","Organic search"]){const session=crypto.randomUUID();for(const event of ["visit","add_to_cart","begin_checkout"]){const v=await x.api("/stores/qa02-alpha/performance-event","POST",{source,session,analyticsConsent:true,event});assert.ok(v.data.recorded,JSON.stringify(v).slice(0,100))}}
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
const label=adminTabLabels[tab]||paymentNames[tab.slice(8)];assert.ok((await main.innerText()).toLowerCase().includes(label.toLowerCase()),label);
const btn=name=>main.getByRole("button",{name,exact:true}).first();
if(tab==="trafficSources"){console.log("OPTIONS",await main.locator("select").allInnerTexts());await main.locator("select").first().selectOption({label:"Referral"});await p.waitForTimeout(180);assert.match(await main.innerText(),/Referral/)}
if(tab==="salesReports"){await main.getByLabel(/Order status/).selectOption("Delivered");await btn("Apply filters").click();await p.waitForTimeout(360)}
const [dl]=await Promise.all([p.waitForEvent('download'),btn("Export CSV").click()]);let csv=await (await import('node:fs/promises')).readFile(await dl.path(),'utf8');assert.ok(csv.length>65);if(tab==="salesReports"){assert.match(csv,/Delivered/);assert.match(csv,/700/)}if(tab==="trafficSources"){assert.match(csv,/Referral/);assert.doesNotMatch(csv,/"Direct"/)}
console.log("CSV",tab,csv.slice(-155).replaceAll("\n"," "));
const [pdf]=await Promise.all([p.waitForEvent('popup'),btn('Export PDF').click()]);await pdf.waitForTimeout(240);const report=await pdf.locator("body").innerText();assert.ok(report.length>60);if(tab==="trafficSources")assert.match(report,/Referral/);await pdf.close();
const widths=[360,768,1280,1920,320,390];const n=await p.evaluate(()=>window.themeCount);
for(let i=0;i<n;i++){let width=widths[i%6];await p.setViewportSize({width,height:880});await p.evaluate(i=>window.flip(i),i);await p.waitForTimeout(85);const extra=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(extra<=2,width+" overflow "+extra);await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>!!document.activeElement));}
let cdp=await p.context().newCDPSession(p);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await p.evaluate(()=>window.visualViewport.scale),2);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});
let el=main.locator("button:visible:not(:disabled),input:visible:not(:disabled),select:visible:not(:disabled)").first();if(await el.count())await el.tap({trial:true});await p.setViewportSize({width:1280,height:900});armed=true;for(const f of [1,409,429,503]){bad=f;let before=hits;await p.reload();await main.waitFor();await p.waitForTimeout(530);assert.ok(hits>before)}bad=503;await p.reload();await main.waitFor();await p.waitForTimeout(500);bad=0;await p.reload();await main.waitFor();await p.waitForTimeout(550);assert.ok((await main.innerText()).toLowerCase().includes(label.toLowerCase()));assert.equal(errors.length,0);assert.ok(!calls.some(c=>c.includes("=404")));console.log("OK UI",tab,n,hits);
}catch(e){console.log("FAIL",tab,e.message.replaceAll("\n"," ").slice(0,145),errors);failures++}finally{await p.close()}}
for(let i=0;i<tabs.length;i+=4)await Promise.all(tabs.slice(i,i+4).map(run));await browser.close();process.exitCode=failures?1:0;