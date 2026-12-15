import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.flip=()=>S({...s,brand:{...s.brand,theme:themes.find(t=>t.id!==s.brand.theme).id}});return <Admin settings={s} refresh={async()=>{}} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const tabs=["orders","support","businessTemplates","fraud","customers"];
async function run(tab){
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const prod=(await x.api("/admin/products","POST",{name:"Tea "+"Long name ".repeat(10),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""},a)).data;
if(tab==="fraud"){let cfg=(await x.api("/admin/fraud","GET",undefined,a)).data.policy;await x.api("/admin/fraud","PUT",{...cfg,enabled:true,mode:"hold",blockPhones:["03001234567"],denyBlocked:false},a)}
 if(tab==="support"){const cfg=(await x.api("/admin/support","GET",undefined,a)).data.policy;await x.api("/admin/support","PUT",{...cfg,enabled:true},a);await x.api("/stores/qa02-alpha/support","POST",{id:crypto.randomUUID(),key:"a".repeat(64),messageId:crypto.randomUUID(),operation:"create",name:"Buyer",email:"buyer@example.com",category:"Delivery",subject:"Sample",text:"Help"})}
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

 const target=armed&&r.method()!=="GET";
 if(target&&bad){hits++;await new Promise(res=>setTimeout(res,180));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"QA retry"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(target&&out.code<300)done++;if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path==="/admin")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.goto("https://exec-qa02.example/admin#"+tab);await p.locator(".merchantMain").waitFor();await p.waitForTimeout(420);
 const h=tab==="headerDesigner"?await p.locator(".merchantMain").innerText():await p.locator(".merchantMain h1").first().innerText();
 assert.ok(h.includes(adminTabLabels[tab])||tab==="headerDesigner"&&/Header/.test(h),"wrong panel "+h.slice(0,32));

 const button=name=>p.getByRole("button",{name,exact:true}).first(),fill=async(k,v)=>p.getByLabel(k,{exact:true}).first().fill(v);

 const names={fraud:"Confirm decision",customers:"Save contact",support:"Send reply",businessTemplates:"Apply",orders:"Update selected (1)"};
 if(tab==="customers"){await p.locator(".customerNameLink").first().tap();await fill("Contact city","Multan")}
 if(tab==="orders")await p.getByLabel("Select order 1",{exact:true}).first().check();
 if(tab==="support"){await button("Open").tap();await fill("Message","Support reply")}
 if(tab==="fraud"){await button("Review").tap();await fill("Reason","Verified buyer")}
 const name=names[tab];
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