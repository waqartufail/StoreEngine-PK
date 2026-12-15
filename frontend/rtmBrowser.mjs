import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import StoreSupport from "./src/StoreSupport";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.flip=()=>S({...s,brand:{...s.brand,theme:themes.find(t=>t.id!==s.brand.theme).id}});if(location.hash==="#guest")return <StoreSupport path="/stores/qa02-alpha" policy={{title:"Customer support",enabled:true}}/>;return <Admin settings={s} refresh={async()=>S(await (await fetch("/api/admin/settings")).json())} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const tabs=["pos","hero","products","details"];
async function run(tab){
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const prod=(await x.api("/admin/products","POST",{name:"Tea "+"Long name ".repeat(10),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""},a)).data;
const o=await x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:prod.id,quantity:1}]});
if(tab==="pos"){const cfg=(await x.api("/admin/pos","GET",undefined,a)).data.settings,id=crypto.randomUUID();let c=await x.api("/admin/pos","PUT",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},a);assert.equal(c.code,200);const opened=await x.api("/admin/pos","POST",{operation:"open",registerId:id,opening:1000,requestId:crypto.randomUUID()},a);assert.equal(opened.code,200)}
 if(tab==="support"){const cfg=(await x.api("/admin/support","GET",undefined,a)).data.policy;assert.equal((await x.api("/admin/support","PUT",{...cfg,enabled:true},a)).code,200)}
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
 if(path==="/admin")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.goto("https://exec-qa02.example/admin#"+tab);await p.locator(".merchantMain").waitFor();await p.waitForTimeout(420);
 const h=tab==="headerDesigner"?await p.locator(".merchantMain").innerText():await p.locator(".merchantMain h1").first().innerText();
 assert.ok(h.includes(adminTabLabels[tab])||tab==="headerDesigner"&&/Header/.test(h),"wrong panel "+h.slice(0,32));

 const button=name=>p.getByRole("button",{name,exact:true}).first(),fill=async(k,v)=>p.getByLabel(k,{exact:true}).first().fill(v);

 const file=async(name)=>{const [d]=await Promise.all([p.waitForEvent("download"),button(name).tap()]);return (await import("node:fs/promises")).readFile(await d.path(),"utf8")};
 const upload=async()=>{const base=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=200;c.height=110;return c.toDataURL().split(",")[1]});await p.locator('input[type=file]:visible').last().setInputFiles({name:"s.png",mimeType:"image/png",buffer:Buffer.from(base,"base64")});await button("Remove screenshot").waitFor()};

 if(tab==="pos"){
 await button("Add").first().tap();await button("Calculate total").tap();const target=button("Complete sale");await target.waitFor();armed=true;
 for(bad of [409,429,503,1]){const old=hits;await target.tap();await p.waitForTimeout(720);assert.equal(hits,old+1)}
 bad=0;await target.tap();await button("Print receipt").waitFor();let receipt=await p.locator(".bzPosReceipt").innerText();assert.ok(receipt.includes("500"));assert.equal((await x.api("/admin/products","GET",undefined,a)).data[0].stock,9);const data=(await x.api("/admin/pos?view=history","GET",undefined,a)).data;assert.equal(data.rows[0].total,500);console.log("POS RETRY",hits)}
 if(tab==="hero"){const gif=Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64");
 await p.getByLabel("Upload banner GIF").setInputFiles({name:"a.gif",mimeType:"image/gif",buffer:gif});await p.locator('img[alt="GIF banner preview"]').waitFor();await button("Save section").tap();await p.waitForTimeout(600);assert.match((await x.api("/stores/qa02-alpha")).data.brand.banner,/^data:image\/gif/);
 const encoded=await p.evaluate(async()=>{const canvas=document.createElement("canvas"),stream=canvas.captureStream(10),rec=new MediaRecorder(stream,{mimeType:"video/webm"}),data=[];rec.ondataavailable=e=>data.push(e.data);const end=new Promise(r=>rec.onstop=r);rec.start();canvas.getContext("2d").fillRect(1,2,50,60);await new Promise(r=>setTimeout(r,350));rec.stop();await end;return [...new Uint8Array(await new Blob(data).arrayBuffer())]});
 await p.getByLabel("Upload banner video").setInputFiles({name:"a.webm",mimeType:"video/webm",buffer:Buffer.from(encoded)});await p.locator(".promoPreview").waitFor();await p.waitForTimeout(400);await button("Save section").tap();await p.waitForTimeout(720);assert.match((await x.api("/stores/qa02-alpha")).data.brand.promoVideo,/^data:video\/webm/)
 }
 if(tab==="products"||tab==="details"){const getter=async()=>await x.api("/admin/products","GET",undefined,a);const product=(await getter()).data[0];const variants=[{id:"small",sku:"SMALL",label:"Small",stock:1},{id:"large",sku:"LARGE",label:"Large",stock:10}];const r=await x.api("/admin/products","POST",{...product,id:undefined,version:undefined,name:"Variant product",sku:"M",variants,variantPlaceholder:"Choose size",variantOptionName:"Size"},a);assert.equal(r.code,200);const created=(await getter()).data.find(z=>z.sku==="M");assert.equal(created.stock,11);assert.equal(created.variantPlaceholder,"Choose size");await p.reload();await p.waitForTimeout(450);if(tab==="details"){await p.locator(".productDetailEditor select").first().selectOption(String(created.id));await p.locator("[contenteditable=true]").first().fill("Tea story");await fill("Product disclosures","Returns in seven days");await button("Save product details").tap();await p.waitForTimeout(860);const saved=(await getter()).data.find(z=>z.sku==="M");assert.match(saved.details,/Tea story/);assert.equal(saved.disclosures,"Returns in seven days")}}
 assert.equal(errors.length,0);console.log("VERIFIED",tab)
 }catch(e){console.log("FAIL",tab,e.message.slice(0,190).replaceAll("\n"," "),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i++)await Promise.all(tabs.slice(i,i+1).map(run));
await browser.close();process.exitCode=failures?1:0;