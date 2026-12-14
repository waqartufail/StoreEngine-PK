import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import "./src/style.css";import "./src/adminTables.css";function Test(){useTheme({theme:"royal"},"owner");return <Owner logout={()=>{}} chooseExecutiveTheme={()=>{}}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
const results=[];
async function run(id,fn){
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 const page=await context.newPage();
 try{
 const one={id:101,name:"Disposable Alpha",slug:"qa02-fixture-alpha",email:"alpha@example.invalid",adminName:"Alpha admin",businessCountry:"PK",status:"Active",plan:"Launch",expiresAt:"2099-01-01T00:00:00Z",staff:[],staffRoles:[],adminAccountStatus:"Active"};
 const two={...one,id:102,name:"Disposable Beta",slug:"qa02-fixture-beta",email:"beta@example.invalid",adminName:"Beta admin",status:"Inactive",plan:"Momentum"};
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
 if(id==="C02"){
  primary=false;
  await page.addInitScript(()=>{const key="buildzy.executive.navigation.v1";if(!sessionStorage.getItem(key))sessionStorage.setItem(key,JSON.stringify({page:"Database Backups",storeId:null}));});
 }
 await page.goto("https://exec-qa02.example/");
 const cards=page.locator(".executiveStoreCard"),search=page.getByRole("searchbox",{name:"Search stores"}),status=page.getByLabel("Store status");
 await page.waitForFunction(()=>document.querySelectorAll(".executiveStoreCard").length===2);

 const count=async n=>{await page.waitForFunction(n=>document.querySelectorAll(".executiveStoreCard").length===n,n);assert.equal(await cards.count(),n);};
 const open=async()=>{await cards.filter({hasText:one.name}).click();await page.getByRole("heading",{name:"Store details",exact:true}).waitFor();await page.locator(".executiveStoreDetail").waitFor();};
 const refresh=async()=>{await page.getByRole("button",{name:"Refresh",exact:true}).click();};
 const suspend=page.getByRole("button",{name:"Suspend",exact:true});
 await fn({page,cards,search,status,count,open,refresh,suspend,one,two,setStores:value=>{stores=value;},setReadFailure:value=>{failRead=value;},getWrites:()=>writes,getBackupReads:()=>backupReads});
 results.push({id,status:"Passed"});console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated browser regression"}));
 }catch(e){results.push({id,status:"Failed"});console.log("QA02_RESULT "+JSON.stringify({id,status:"Failed",scope:"isolated browser regression",detail:String(e.message).slice(0,700)}));console.error(e);}
 finally{await context.close();}
}
try{
 await run("T01",async({page,cards,search,status,count,open,one})=>{
  await search.fill("ALPHA");await count(1);assert.ok((await cards.first().textContent()).includes(one.name));
  await status.selectOption("Suspended");await count(0);await page.getByText("No matching stores.").waitFor();
  await page.getByRole("button",{name:"Clear filters"}).click();await count(2);
  await status.selectOption("Suspended");await count(1);assert.ok((await cards.first().textContent()).includes("Disposable Beta"));
  await page.getByRole("button",{name:"Clear filters"}).click();await count(2);
  await search.fill("Beta admin");await count(1);await search.fill("alpha@example.invalid");await count(1);
  await search.fill("101");await count(1);await open();assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes(one.name));
 });
 await run("C01",async({page,search,open})=>{
  for(const width of [360,768,1280,1920]){
   await page.setViewportSize({width,height:900});
   const boxes=await page.locator(".bzExecutiveStoreFilters").evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth,fields:[...e.querySelectorAll("input,select,button")].map(v=>v.getBoundingClientRect().width)}));
   assert.ok(boxes.scroll<=boxes.client+1&&boxes.fields.every(w=>w>0&&w<=width),"Filter overflow at "+width);
  }
  await search.focus();assert.equal(await search.evaluate(e=>document.activeElement===e),true);
  await page.keyboard.press("Tab");assert.equal(await page.getByLabel("Store status").evaluate(e=>document.activeElement===e),true);
  await open();assert.ok(await page.locator(".executiveStoreDetail").isVisible());
 });
 await run("C02",async({page,open,suspend,getWrites,getBackupReads})=>{
  await page.getByRole("heading",{name:"Store approvals",exact:true}).waitFor();
  assert.equal(getBackupReads(),0);
  await open();assert.ok(await suspend.isDisabled());
  assert.ok(await page.getByRole("button",{name:"Suspend admin",exact:true}).isDisabled());
  assert.ok(await page.getByRole("button",{name:"Delete permanently"}).isDisabled());
  assert.equal(getWrites(),0);
 });
 await run("C03",async({page,cards,open,refresh,suspend,one,setReadFailure,setStores})=>{
  await open();await page.reload();await page.getByRole("heading",{name:"Store details",exact:true}).waitFor();await page.locator(".executiveStoreDetail").waitFor();
  assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes(one.name));
  await page.waitForFunction(()=>[...document.querySelectorAll("button")].some(b=>b.textContent==="Suspend"&&!b.disabled));
  setReadFailure(true);await refresh();await page.getByRole("alert").filter({hasText:"Store data could not be refreshed"}).waitFor();
  assert.ok(await suspend.isDisabled());assert.ok(await page.getByRole("button",{name:"Suspend admin",exact:true}).isDisabled());
  setReadFailure(false);await page.getByRole("button",{name:"Retry stores"}).click();await page.waitForFunction(()=>!document.querySelector(".bzExecutiveStoreError")&&[...document.querySelectorAll("button")].some(b=>b.textContent==="Suspend"&&!b.disabled));
  await page.getByRole("button",{name:"Back to stores",exact:false}).click();
  setStores([]);await refresh();await page.getByText("No stores have registered yet.").waitFor();assert.equal(await cards.count(),0);
 });
 await run("DEV-EXEC-008",async({page,open,suspend,one,getWrites})=>{
  await open();await page.waitForFunction(()=>[...document.querySelectorAll("button")].some(b=>b.textContent==="Suspend"&&!b.disabled));
  assert.ok(await page.getByRole("button",{name:"Delete permanently"}).isDisabled());
  const dialogPromise=page.waitForEvent("dialog",{timeout:10000});
  const clicked=suspend.click();
  const dialog=await dialogPromise;
  const confirmed=dialog.type()==="confirm"&&dialog.message().includes(one.name);
  await dialog.dismiss();await clicked;
  assert.equal(confirmed,true);assert.equal(getWrites(),0);assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes("Active"));
 });
}finally{await browser.close();}
console.log("QA02_SUMMARY "+JSON.stringify(results));
if(results.some(r=>r.status!=="Passed"))process.exitCode=1;
