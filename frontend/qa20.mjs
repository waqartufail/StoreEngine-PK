import {staff} from "../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const empty of [false]){
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&r.method()==="GET"){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
const check=async(name,fn)=>{try{await fn();assert.deepEqual(errors,[]);console.log("OK",name,empty)}catch(e){console.log("FAIL",name,empty,e.message.slice(0,134),errors.slice(-1),requests.slice(-2));failures++}errors=[];bad=0};
const widths=async()=>{for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:840});await p.waitForTimeout(70);await p.keyboard.press("Tab");const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=2,width+" overflow "+delta)}await p.setViewportSize({width:1280,height:840})};
const btn=name=>p.getByRole("button",{name}).first();
await check("purchase",async()=>{
await p.goto(origin+root+"/products/1");await btn(/Add to bag/).click();await btn(/Bag \(1\)/).click();await btn(/checkout/i).click();
for(const [k,v] of Object.entries({customerName:"QA Buyer",phone:"03001234567",address:"Test street 1",city:"Lahore"}))await p.locator('[name="'+k+'"]').first().fill(v);
await btn(/Place order/).click();await p.waitForTimeout(1200);console.log("RECEIPT",(await p.locator("body").innerText()).slice(-540).replaceAll("\n"," "),requests.slice(-5));let r=await admin("financial-reports");assert.equal(r.totals.orders,2);assert.equal(r.totals.netOrderValue,140000);await p.reload();await p.waitForTimeout(700);assert.equal((await admin("financial-reports")).totals.orders,2);
});
await check("variant and stock",async()=>{const path="/stores/qa02-alpha/orders",payload={customerName:"QA",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}]};
for(const quantity of [0,-1,.5,12])assert.ok((await x.api(path,"POST",{...payload,items:[{productId:1,quantity}]})).code>=400);
for(const patch of [{customerName:""},{address:""},{country:"XX"},{expectedTotal:1},{items:[{productId:123456,quantity:1}]},{paymentMethod:"Disabled"}])assert.ok((await x.api(path,"POST",{...payload,...patch})).code>=400);
const sent=await ok(x.api(path,"POST",{...payload,discount:490,total:1,shipping:0,tax:100,items:[{productId:1,quantity:1,unitPrice:1}]}));assert.equal(sent.total,700);const again=await ok(x.api(path,"POST",payload));assert.equal(again.id,sent.id);
for(const slug of ["qa02-alpha","qa02-beta"])assert.ok((await x.api("/stores/"+slug+"/tracking","POST",{orderId:sent.id,code:slug==="qa02-beta"?sent.trackingCode:"unknown"})).code>=400)
});await p.close()}await browser.close();process.exitCode=failures?1:0;