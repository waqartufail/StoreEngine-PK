import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {defaultResetTemplate} from "../../checkout-service/authEmailTemplate.mjs";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import AuthEmailManagement from "./src/AuthEmailManagement.jsx";import "./src/style.css";import "./src/dashboard.css";createRoot(document.getElementById("root")).render(<div className="executiveWorkspace"><aside/><main className="executiveContent"><AuthEmailManagement/></main></div>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"email.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 let state={...defaultResetTemplate,senderEmail:"onboarding@resend.dev",configured:false,firebaseConfigured:false,resendConfigured:false,firebaseEnabled:false,resendEnabled:false,primaryProvider:"none",enabled:false,revision:0,environment:"dev",provider:"Resend"},writes=0;
 await page.route("https://email-layout.example/**",async route=>{
  if(new URL(route.request().url()).pathname==="/api/owner/auth-email"){
   if(route.request().method()==="PUT"){writes++;state={...state,...route.request().postDataJSON(),revision:state.revision+1};}
   return route.fulfill({json:state});
  }
  return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>'});
 });
 await page.goto("https://email-layout.example/");
 await page.addStyleTag({content:bundle.outputFiles.find(x=>x.path.endsWith(".css")).text});
 await page.addScriptTag({content:bundle.outputFiles.find(x=>x.path.endsWith(".js")).text});
 const toggle=page.getByRole("checkbox",{name:/Enable Firebase Email/});
 const resend=page.getByRole("checkbox",{name:/Enable Resend Email/});
 await toggle.waitFor();
 assert.ok(await toggle.isDisabled());
 const variables=page.locator(".bzAuthEmailVariables");assert.equal(await variables.locator(".bzAuthEmailVariable").count(),4);
 assert.deepEqual(await variables.locator(".bzAuthEmailVariable code").allTextContents(),["%APP_NAME%","%EMAIL%","%LINK%","%ENVIRONMENT%"]);
 assert.equal(await variables.locator(".bzAuthEmailLogoToken").textContent(),"%LOGO%");
 assert.ok(await variables.locator("img").evaluate(async img=>{try{await img.decode();return img.naturalWidth>0&&img.naturalHeight>0;}catch{return false;}}));
 const tiles=page.locator(".bzAuthEmailMetric");
 assert.equal(await tiles.count(),4);
 const boxes=await tiles.evaluateAll(es=>es.map(e=>({x:e.offsetLeft,y:e.getBoundingClientRect().y})));
 assert.ok(boxes.every(b=>Math.abs(b.y-boxes[0].y)<1));
 const checkbox=await toggle.boundingBox(),label=await page.locator(".bzAuthEmailToggle span").first().boundingBox();
 assert.ok(checkbox.width>=18&&checkbox.width<=21&&checkbox.x+checkbox.width<=label.x&&Math.abs(checkbox.y+checkbox.height/2-label.y-label.height/2)<3);
 state.configured=true;state.firebaseConfigured=true;state.resendConfigured=true;
 await page.getByRole("button",{name:"Refresh saved template"}).click();
 await page.waitForFunction(()=>!document.querySelector(".bzAuthEmailToggle input").disabled);
 await toggle.check();await resend.check();assert.equal(await toggle.isChecked(),false);await toggle.check();assert.equal(await resend.isChecked(),false);
 assert.equal(await page.locator(".bzAuthEmailPending").textContent(),"Unsaved provider change");
 assert.equal(writes,0);
 assert.equal(await page.locator(".bzAuthEmailMetric").last().locator("strong").textContent(),"Enabled");
 page.once("dialog",dialog=>dialog.accept());
 await page.getByRole("button",{name:"Save template",exact:true}).click();
 await page.waitForFunction(()=>document.querySelector(".bzAuthEmailMetric:last-child strong").textContent==="Enabled"&&!document.querySelector(".bzAuthEmailPending")&&document.body.textContent.includes("Email template saved."));
 assert.equal(writes,1);assert.equal(state.enabled,true);assert.equal(state.firebaseEnabled,true);assert.equal(state.resendEnabled,false);assert.equal(state.primaryProvider,"firebase");
 await toggle.uncheck();assert.equal(await page.locator(".bzAuthEmailMetric").last().locator("strong").textContent(),"Disabled");assert.equal(await page.locator(".bzAuthEmailPending").textContent(),"Unsaved provider change");assert.equal(writes,1);
 await page.setViewportSize({width:390,height:850});
 assert.ok(await page.locator(".bzAuthEmailEnvironment").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 assert.ok(await variables.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 const mobileCheckbox=await toggle.boundingBox(),mobileLabel=await page.locator(".bzAuthEmailToggle").filter({has:toggle}).locator("span").boundingBox();
 assert.ok(mobileCheckbox.x+mobileCheckbox.width<=mobileLabel.x);
 console.log("Email environment desktop/mobile alignment, credential guard, explicit confirmation and persisted delivery status passed.");
}finally{await browser.close();}
