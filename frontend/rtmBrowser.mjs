import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.flip=()=>S({...s,brand:{...s.brand,theme:themes.find(t=>t.id!==s.brand.theme).id}});return <Admin settings={s} refresh={async()=>{}} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const tabs=["menu","designSchedule","businessTemplates","mobileTesting"];
async function run(tab){
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const prod=(await x.api("/admin/products","POST",{name:"Tea "+"Long name ".repeat(10),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""},a)).data;
const o=await x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:prod.id,quantity:1}]});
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

 const target=armed&&(r.method()!=="GET"||path.endsWith(({orders:"orders",fraud:"fraud",pos:"pos",customers:"customers",support:"support",mobileTesting:"qa02-alpha",businessTemplates:"templates"})[tab]||"/none"));
 if(target&&bad){hits++;await new Promise(res=>setTimeout(res,180));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"QA retry"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(target&&out.code<300)done++;if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path==="/store-template.html")return route.fulfill({contentType:"text/html",path:"public/store-template.html"});if(path==="/admin")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.goto("https://exec-qa02.example/admin#"+tab);await p.locator(".merchantMain").waitFor();await p.waitForTimeout(420);
 const h=tab==="headerDesigner"?await p.locator(".merchantMain").innerText():await p.locator(".merchantMain h1").first().innerText();
 assert.ok(h.includes(adminTabLabels[tab])||tab==="headerDesigner"&&/Header/.test(h),"wrong panel "+h.slice(0,32));

 const button=name=>p.getByRole("button",{name,exact:true}).first(),fill=async(k,v)=>p.getByLabel(k,{exact:true}).first().fill(v);
 const names={products:"Save product",details:"Save product details",warehouses:"Add warehouse",manualOrders:"Save draft",fraud:"Refresh",customers:"Refresh customers",support:"Refresh",pos:"Load receipts",wholesale:"Save wholesale settings",menu:"Save menu",customerAuth:"Save Sign In & Sign Up designs",store:"Save branding",designSchedule:"Schedule publish",mobileTesting:"Run automated mobile tests",languages:"Save storefront languages"};
 if(tab==="products")for(let [k,v] of [["Product name","Tea new"],["Price (PKR)","50"],["Category","Tea"],["Stock quantity","2"]])await fill(k,v);
 if(tab==="warehouses")await fill("Warehouse name","South");
 if(tab==="designSchedule"){await fill("Publish date and time (local)",new Date(Date.now()+86400000).toISOString().slice(0,16));await fill("Banner HTTPS URL","https://example.com/hero.png")}
 if(tab==="manualOrders"){for(let [k,v] of [["Customer name","New customer"],["Phone","03001234567"],["City","Lahore"],["Delivery address","Test address"]])await fill(k,v);for(let name of ["Payment method","Product"])await p.getByLabel(name,{exact:true}).first().selectOption({index:1});await button("Add item").click()}

 if(tab==="menu"){
 const group=button("+ Add dropdown"),fields=p.getByPlaceholder("Menu label");const count=await fields.count();
 await button("+ Add menu link").tap();await fields.last().fill("New link");await p.getByLabel("Move menu item up",{exact:true}).last().tap();assert.equal(await fields.nth(count-1).inputValue(),"New link");
 await p.getByRole("button",{name:"Remove",exact:true}).nth(count-1).tap();assert.equal(await fields.count(),count);
 await group.tap();await button("+ Add submenu link").tap();await fields.last().fill("Nested choices");await button("Save menu").tap();await p.waitForTimeout(600);
 const s=(await x.api("/stores/qa02-alpha")).data;assert.ok(s.brand.homepage.menu.includes("Nested choices"));console.log("MENU REORDER OK");return}
 if(tab==="businessTemplates"){for(const tier of ["Gold","Silver","Basic"]){const target=p.getByRole("tab",{name:new RegExp("^"+tier)}).first();await target.tap();await p.waitForTimeout(330);assert.equal(await target.getAttribute("aria-selected"),"true");assert.equal(await p.getByRole("button",{name:"Preview",exact:true}).count(),5);for(let i=0;i<16;i++){const k=button("Load more templates");if(!await k.count())break;await k.evaluate(e=>e.click());await p.waitForTimeout(175)}
 assert.equal(await p.getByRole("button",{name:"Preview",exact:true}).count(),tier==="Silver"?50:75)}console.log("TIERS FIRST LAST OK");return}
 if(tab==="mobileTesting"){const run=button("Run automated mobile tests");for(const n of [0,1]){
 await run.tap();await p.waitForFunction(()=>[...document.querySelectorAll(".bzMobileTestRows article span")].filter(s=>s.innerText==="PASS").length===5,null,{timeout:42000});
 if(!n){const settings=(await x.api("/admin/settings","GET",undefined,a)).data;await x.api("/admin/brand","PUT",{...settings.brand,version:settings.version,browserTitle:"Version B"},a)}}
 console.log("MOBILE FRESH OK");return}
 const name=names[tab]||(["hero","collections","featured","story","footer","catalog"].includes(tab)?"Save section":"Save design");
 const target=button(name);if(!await target.count()){console.log("BUTTONS",tab,(await p.locator(".merchantMain button:visible").allTextContents()).filter(Boolean).slice(-10).join("|"))}
 await target.waitFor({timeout:2200});
 for(let width of [320,390,768,1280,1920]){await p.setViewportSize({width,height:900});await target.focus();assert.ok(await target.evaluate(e=>e===document.activeElement),"focus "+width);await p.keyboard.press("Shift+Tab");assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width)}
 await p.setViewportSize({width:390,height:930});armed=true;
 for(bad of [1,409,429,503]){const old=hits;await target.tap();await p.waitForTimeout(610);assert.equal(hits,old+1,"injection "+bad);assert.equal(done,0)}
 bad=0;await target.tap();await p.waitForTimeout(950);assert.equal(done,1,"retry "+done);assert.equal(errors.length,0);
 console.log("ACTION",tab,hits,done);
 }catch(e){console.log("FAIL",tab,e.message.split("\n")[0].slice(0,90),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i+=2)await Promise.all(tabs.slice(i,i+2).map(run));
await browser.close();process.exitCode=failures?1:0;