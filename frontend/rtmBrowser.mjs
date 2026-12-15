import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import StoreSupport from "./src/StoreSupport";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.flip=()=>S({...s,brand:{...s.brand,theme:themes.find(t=>t.id!==s.brand.theme).id}});if(location.hash==="#guest")return <StoreSupport path="/stores/qa02-alpha" policy={{title:"Customer support",enabled:true}}/>;return <Admin settings={s} refresh={async()=>{}} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const tabs=["customers","warehouses","support"];
async function run(tab){
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const prod=(await x.api("/admin/products","POST",{name:"Tea "+"Long name ".repeat(10),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""},a)).data;
const o=await x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:prod.id,quantity:1}]});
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
 if(tab==="customers"){await p.locator(".customerNameLink").first().tap();await fill("Contact name","Tea guest");await fill("Contact phone","03007654321");await fill("Contact city","Multan");await button("Save contact").tap();await p.getByText("CRM contact saved.",{exact:true}).last().waitFor();await fill("Customer tags (comma separated)","Repeat,VIP");await button("Save tags").tap();await p.waitForTimeout(480);await button("Close").tap();await p.reload();await fill("Search customers","Multan");const text=await file("Export filtered contacts");assert.match(text,/Tea guest/);assert.match(text,/Repeat, VIP/);await p.locator(".customerNameLink").first().tap();assert.equal(await p.locator(".bzCrmOrderTable tbody a").count(),1)}
 if(tab==="warehouses"){await fill("Warehouse name","South");await button("Add warehouse").tap();await p.getByText("Warehouse added.",{exact:true}).waitFor();await p.getByText("Warehouse CSV and inventory history",{exact:true}).tap();const csv=await file("Export warehouse CSV");assert.ok(csv.includes('"10","0"'));await p.getByLabel("Import warehouse CSV").setInputFiles({name:"rows.csv",mimeType:"text/csv",buffer:Buffer.from(csv.replace('"10","0"','"7","3"'))});await p.getByText("Products updated · 1").waitFor();const read=await file("Export warehouse CSV");assert.ok(read.includes('"7","3"'))}
 if(tab==="support"){const url="https://exec-qa02.example/admin";await p.goto(url+"#guest");await p.reload();await button("Customer support").tap();await fill("Name","Buyer");await fill("Email","buyer@example.com");await fill("Subject","Delivery");await fill("Message","Customer screenshot");await upload();await button("Submit ticket").tap();await p.locator("img[alt^='Attached screenshot']").first().waitFor();await p.goto(url+"#support");await p.reload();await button("Open").tap();await p.locator("img[alt^='Attached screenshot']").first().waitFor();await fill("Message","Admin screenshot");await upload();await button("Send reply").tap();await p.locator("img[alt^='Attached screenshot']").nth(1).waitFor();assert.ok(await p.locator("img[alt^='Attached screenshot']").evaluateAll(es=>es.every(e=>e.naturalWidth>0)))}
 assert.equal(errors.length,0);console.log("VERIFIED",tab)
 }catch(e){console.log("FAIL",tab,e.message.slice(0,190).replaceAll("\n"," "),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i++)await Promise.all(tabs.slice(i,i+1).map(run));
await browser.close();process.exitCode=failures?1:0;