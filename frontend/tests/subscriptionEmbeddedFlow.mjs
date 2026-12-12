import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {MerchantPlans} from "./src/ExecutiveTools.jsx";import "./src/style.css";createRoot(document.getElementById("root")).render(<MerchantPlans settings={{plan:"Trial",brand:{name:"Test"}}}/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"plans.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{for(const multiple of [false,true]){
 const page=await browser.newPage({viewport:{width:1000,height:800}});let creates=0,rows=[];
 const method={kind:"custom-safe",adapterId:"safepay",label:"Safepay",type:"api",checkoutMode:"embedded"};
 const row={id:"sub-1",status:"pending",plan:"Monthly",fee:15000,amount:1500000,currency:"PKR",checkoutMode:"embedded",environment:"sandbox"};
 await page.route("https://plans.example/**",async route=>{const path=new URL(route.request().url()).pathname;if(path==="/api/admin/plans")return route.fulfill({json:{plans:[{name:"Monthly",fee:15000,days:30,permissions:{"navigation.productSeo":false,"products.warehouses":false}}],paymentMethods:multiple?[method,{kind:"bank",label:"Bank",type:"manual"}]:[method]}});if(path==="/api/admin/subscription-payments"){if(route.request().method()==="GET")return route.fulfill({json:rows});const req=route.request().postDataJSON();assert.equal(req.action,"create");assert.equal(req.expectedCheckoutMode,"embedded");creates++;rows=[row];return route.fulfill({json:{...row,embedded:{provider:"safepay",environment:"sandbox",tracker:"track_test",authToken:"mock",shopperId:"cus_test",paymentId:row.id,amount:row.amount,currency:row.currency}}});}return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>'});});
 await page.addInitScript(()=>{customElements.define("safepay-card-atom",class extends HTMLElement{connectedCallback(){this.textContent="Mock secure card fields";this.onReady?.();}});customElements.define("safepay-payer-auth-atom",class extends HTMLElement{});});
 await page.goto("https://plans.example/");await page.addStyleTag({content:css});await page.addScriptTag({content:js});
 await page.getByRole("button",{name:"Selected · View details",exact:true}).click();assert.equal(creates,0);await page.getByRole("region",{name:"Selected plan details"}).waitFor();await page.getByRole("button",{name:"Continue to payment",exact:true}).click();
 if(multiple){assert.equal(creates,0);await page.getByRole("radio",{name:"Safepay"}).check();}
 await page.getByText("Mock secure card fields",{exact:true}).waitFor();assert.equal(creates,1);assert.equal(new URL(page.url()).origin,"https://plans.example");assert.equal(await page.getByRole("button",{name:"Open secure card fields"}).count(),0);assert.ok(await page.getByRole("button",{name:"Pay PKR 15,000"}).isEnabled());await page.close();
}}finally{await browser.close();}
