import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import "./src/style.css";import "./src/adminTables.css";function Test(){useTheme({theme:"royal"},"owner");return <Owner logout={()=>{}} chooseExecutiveTheme={()=>{}}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const one={id:101,name:"Disposable Alpha",slug:"qa02-fixture-alpha",email:"alpha@example.invalid",adminName:"Alpha admin",businessCountry:"PK",status:"Active",plan:"Launch",expiresAt:"2099-01-01T00:00:00Z",staff:[],staffRoles:[],adminAccountStatus:"Active"};
 const two={...one,id:102,name:"Disposable Beta",slug:"qa02-fixture-beta",email:"beta@example.invalid",status:"Inactive",plan:"Momentum"};
 let stores=[one,two],failRead=false,primary=true,writes=0,backupReads=0;
 const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,styles=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
 await page.route("https://exec-qa02.example/**",async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
  if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:styles});
  if(path.startsWith("/api/")){
   if(route.request().method()!=="GET"){writes++;return route.fulfill({status:403,json:{message:"Fixture mutations forbidden"}});}
   if(path==="/api/owner/stores")return failRead?route.fulfill({status:503,json:{message:"Fixture read unavailable"}}):route.fulfill({json:stores});
   if(path==="/api/owner/access")return route.fulfill({json:{primary,permissions:primary?["stores.lifecycle"]:[]}});
   if(path==="/api/owner/profile")return route.fulfill({json:{name:"QA actor"}});
   if(path==="/api/owner/fees")return route.fulfill({json:[{name:"Launch"},{name:"Momentum"}]});
   if(path==="/api/owner/plans")return route.fulfill({json:[]});
   if(path==="/api/owner/presence")return route.fulfill({json:{executives:[],admins:[],staff:[],customers:[]}});
   if(path.includes("backup"))backupReads++;
   return route.fulfill({json:{}});
  }
  return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 });
 await page.goto("https://exec-qa02.example/");
 const cards=page.locator(".executiveStoreCard"),search=page.getByRole("searchbox",{name:"Search stores"}),status=page.getByLabel("Store status");
 await page.waitForFunction(()=>document.querySelectorAll(".executiveStoreCard").length===2);
 await search.fill("ALPHA");assert.equal(await cards.count(),1);await status.selectOption("Suspended");assert.equal(await cards.count(),0);assert.ok(await page.getByText("No matching stores.").isVisible());
 await page.getByRole("button",{name:"Clear filters"}).click();assert.equal(await cards.count(),2);await status.selectOption("Suspended");assert.equal(await cards.count(),1);await page.getByRole("button",{name:"Clear filters"}).click();
 console.log("QA02 T01 isolated: search, status filter, no results and clear passed");
 for(const width of [360,768,1280,1920]){
  await page.setViewportSize({width,height:900});const boxes=await page.locator(".bzExecutiveStoreFilters").evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth,fields:[...e.querySelectorAll("input,select,button")].map(v=>v.getBoundingClientRect().width)}));assert.ok(boxes.scroll<=boxes.client+1&&boxes.fields.every(w=>w>0&&w<=width));
 }
 await search.focus();assert.equal(await search.evaluate(e=>document.activeElement===e),true);
 console.log("QA02 C01 isolated: store filters responsive and focus passed");
 await cards.filter({hasText:one.name}).click();await page.getByRole("heading",{name:"Store details",exact:true}).waitFor();await page.waitForFunction(()=>!Array.from(document.querySelectorAll("button")).find(b=>b.textContent==="Suspend")?.disabled);
 assert.ok(await page.getByRole("button",{name:"Delete permanently"}).isDisabled());
 let confirmed=false;page.once("dialog",async d=>{confirmed=d.type()==="confirm"&&d.message().includes(one.name);await d.dismiss();});
 await page.getByRole("button",{name:"Suspend",exact:true}).click();assert.equal(confirmed,true);assert.equal(writes,0);
 console.log("QA02 DEV-EXEC-008 isolated: native suspend dialog dismissed, zero mutation requests");
 await page.reload();await page.getByRole("heading",{name:"Store details",exact:true}).waitFor();await page.locator(".executiveStoreDetail").waitFor();
 assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes(one.name));
 failRead=true;await page.getByRole("button",{name:"Refresh",exact:true}).click();await page.getByRole("alert").filter({hasText:"Store data could not be refreshed"}).waitFor();
 assert.ok(await page.getByRole("button",{name:"Suspend",exact:true}).isDisabled());assert.ok(await page.getByRole("button",{name:"Suspend admin",exact:true}).isDisabled());
 failRead=false;await page.getByRole("button",{name:"Retry stores"}).click();await page.waitForFunction(()=>!document.querySelector(".bzExecutiveStoreError"));await page.getByRole("button",{name:"Back to stores",exact:false}).click();
 stores=[];await page.getByRole("button",{name:"Refresh",exact:true}).click();await page.getByText("No stores have registered yet.").waitFor();assert.equal(await cards.count(),0);
 console.log("QA02 C03 isolated: detail retention, read failure, safe stale state, retry and empty list passed");
 stores=[one,two];primary=false;await page.evaluate(()=>sessionStorage.setItem("buildzy.executive.navigation.v1",JSON.stringify({page:"Database Backups",storeId:null})));await page.reload();await page.getByRole("heading",{name:"Store approvals",exact:true}).waitFor();await page.waitForFunction(()=>document.querySelectorAll(".executiveStoreCard").length===2);assert.equal(backupReads,0);
 await cards.filter({hasText:one.name}).click();await page.locator(".executiveStoreDetail").waitFor();assert.ok(await page.getByRole("button",{name:"Suspend",exact:true}).isDisabled());assert.ok(await page.getByRole("button",{name:"Suspend admin",exact:true}).isDisabled());assert.ok(await page.getByRole("button",{name:"Delete permanently"}).isDisabled());assert.equal(writes,0);
 console.log("QA02 C02 isolated: restricted navigation and lifecycle/account controls denied in UI");
}finally{await browser.close();}
