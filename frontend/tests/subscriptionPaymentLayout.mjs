import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import SubscriptionPaymentCard from "./src/SubscriptionPaymentCard.jsx";import "./src/style.css";import "./src/dashboard.css";
const root=createRoot(document.querySelector("#root"));let calls={verify:0,resume:0};window.calls=calls;
window.draw=(changed,busy=false)=>root.render(<main style={{width:"100%",maxWidth:1000,margin:"0 auto",padding:8,boxSizing:"border-box"}}><SubscriptionPaymentCard pending={{plan:"Monthly",status:"pending",environment:"sandbox",checkoutMode:"hosted",configuredCheckoutMode:changed?"embedded":"hosted",unstarted:true,providerState:"TRACKER_STARTED",nextAction:"PAYER_AUTH_SETUP",lastCheckedAt:"2026-12-12T19:36:02Z"}} modeChanged={changed} amountLabel="PKR 15,000" clock={10000} nextCheck={17000} monitorUntil={432000} busy={busy} onVerify={()=>calls.verify++} onResume={()=>calls.resume++}/></main>);window.draw(true);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"subscription.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"'}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{for(const width of [1280,768,360]){
 const page=await browser.newPage({viewport:{width,height:900}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>');
 await page.addStyleTag({content:css});await page.addScriptTag({content:js});
 const verify=page.getByRole("button",{name:"Verify payment",exact:true});
 await verify.waitFor();assert.equal(await page.getByRole("button",{name:"Resume checkout"}).count(),0);
 assert.equal(await page.getByText("Payment not started",{exact:true}).count(),1);
 assert.equal(await page.getByText("00:07",{exact:true}).count(),1);
 const g=await page.locator(".bzSubscriptionPayment").evaluate(el=>{const r=q=>el.querySelector(q).getBoundingClientRect();const card=el.getBoundingClientRect(),state=r(".bzSubscriptionState"),button=r(".bzSubscriptionActions button");return {gap:button.top-state.bottom,inside:button.right<=card.right-8&&button.left>=card.left+8,overflow:document.documentElement.scrollWidth>innerWidth+1};});
 assert.ok(g.gap>=16&&g.inside&&!g.overflow,"Subscription card geometry at "+width+": "+JSON.stringify(g));
 await verify.click();assert.equal(await page.evaluate(()=>window.calls.verify),1);
 await page.evaluate(()=>window.draw(false));const resume=page.getByRole("button",{name:"Resume checkout"});await resume.click();assert.equal(await page.evaluate(()=>window.calls.resume),1);
 await page.evaluate(()=>window.draw(false,true));await page.getByRole("button",{name:"Checking…",exact:true}).waitFor();assert.ok(await resume.isDisabled());assert.deepEqual(errors,[]);
 console.log("Subscription payment layout, action spacing and mode guard verified at "+width+"px");await page.close();
}}finally{await browser.close();}
