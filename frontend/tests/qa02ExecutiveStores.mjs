import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
const results=[];
async function run(id,fn){
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 const page=await context.newPage();
 try{
 const one={id:101,name:"Disposable Alpha",slug:"qa02-fixture-alpha",email:"alpha@example.invalid",adminName:"Alpha admin",businessCountry:"PK",status:"Active",plan:"Launch",expiresAt:"2099-01-01T00:00:00Z",staff:[],staffRoles:[],adminAccountStatus:"Active"};
 const two={...one,id:102,name:"Disposable Beta",slug:"qa02-fixture-beta",email:"beta@example.invalid",adminName:"Beta admin",status:"Inactive",plan:"Momentum"};
 let stores=[one,two],failRead=false,readDelay=0,primary=true,writes=0,backupReads=0,writeStatus=403;const mutations=[];
 const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,styles=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
 await page.route("https://exec-qa02.example/**",async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
  if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:styles});
  if(path.startsWith("/api/")){
   if(route.request().method()!=="GET"){writes++;const body=route.request().postDataJSON();mutations.push({path,body});if(writeStatus===204&&path==="/api/owner/stores/101"&&["Suspend","Resume","Activate","Set plan","Reject"].includes(body.action)){stores=stores.map(s=>s.id===101?{...s,status:body.action==="Suspend"?"Inactive":body.action==="Reject"?"Rejected":"Active",...(["Activate","Set plan"].includes(body.action)?{plan:body.plan,expiresAt:"2099-02-01T00:00:00Z",planSelectionRequired:false}:{})}:s);return route.fulfill({status:204});}if(writeStatus===204&&path==="/api/owner/stores/101"&&body.action==="Delete"){stores=stores.filter(s=>s.id!==101);return route.fulfill({json:{deletedStoreId:101}});}return route.fulfill({status:writeStatus,json:{message:"Fixture mutation rejected "+writeStatus}});}
   if(path==="/api/owner/stores"){if(readDelay)await new Promise(resolve=>setTimeout(resolve,readDelay));if(failRead==="offline")return route.abort("internetdisconnected");return failRead?route.fulfill({status:typeof failRead==="number"?failRead:503,json:{message:"Fixture read unavailable"}}):route.fulfill({json:stores});}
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
 if(id==="T02-T04-UI"){stores=[{...one,status:"Active",plan:"",expiresAt:new Date(0).toISOString(),planSelectionRequired:true},two];}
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
 await fn({page,cards,search,status,count,open,refresh,suspend,one,two,setStores:value=>{stores=value;},setReadFailure:value=>{failRead=value;},getWrites:()=>writes,getMutations:()=>mutations,getStores:()=>stores,getBackupReads:()=>backupReads,setReadDelay:value=>{readDelay=value;},setWriteStatus:value=>{writeStatus=value;}});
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
  await suspend.click();const dialog=page.getByRole("dialog",{name:"Suspend store?"});await dialog.waitFor();assert.ok((await dialog.textContent()).includes(one.name));assert.equal(getWrites(),0);
  const cancel=dialog.getByRole("button",{name:"Cancel",exact:true});assert.equal(await cancel.evaluate(e=>document.activeElement===e),true);
  await cancel.click();await dialog.waitFor({state:"detached"});assert.equal(getWrites(),0);assert.equal(await suspend.evaluate(e=>document.activeElement===e),true);
  await suspend.click();await dialog.waitFor();await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});assert.equal(getWrites(),0);assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes("Active"));

 });

 await run("T03-UI",async({page,open,suspend,one,two,getWrites,getMutations,getStores,setWriteStatus})=>{
  await open();await page.waitForFunction(()=>[...document.querySelectorAll("button")].some(b=>b.textContent==="Suspend"&&!b.disabled));setWriteStatus(204);
  await suspend.click();const dialog=page.getByRole("dialog",{name:"Suspend store?"});await dialog.waitFor();assert.equal(getWrites(),0);
  await dialog.getByRole("button",{name:"Confirm suspension",exact:true}).click();
  const resume=page.getByRole("button",{name:"Resume",exact:true});await resume.waitFor();assert.equal(getWrites(),1);
  assert.equal(getStores()[0].status,"Inactive");assert.equal(getStores()[0].plan,one.plan);assert.equal(getStores()[0].expiresAt,one.expiresAt);
  await resume.click();const resumed=page.getByRole("dialog",{name:"Resume store?"});await resumed.waitFor();assert.equal(getWrites(),1);
  await resumed.getByRole("button",{name:"Confirm resume",exact:true}).click();await suspend.waitFor();
  assert.equal(getWrites(),2);assert.deepEqual(getStores(),[one,two]);assert.deepEqual(getMutations().map(x=>[x.path,x.body.action,x.body.plan]),[["/api/owner/stores/101","Suspend","Launch"],["/api/owner/stores/101","Resume","Launch"]]);
 });
 await run("T02-T04-UI",async({page,open,getWrites,getStores,setWriteStatus})=>{
  await open();setWriteStatus(204);
  const detail=page.locator(".executiveStoreDetail");assert.ok((await detail.textContent()).includes("Awaiting plan selection"));assert.ok((await detail.textContent()).includes("Not assigned yet"));assert.equal(await page.getByRole("button",{name:"Set plan",exact:true}).count(),0);
  const plan=page.getByLabel("Approval plan");await plan.selectOption("Launch");
  await page.getByRole("button",{name:"Activate",exact:true}).click();const activate=page.getByRole("dialog",{name:"Activate store?"});await activate.waitFor();assert.ok((await activate.textContent()).includes("Launch"));assert.equal(getWrites(),0);
  await activate.getByRole("button",{name:"Cancel",exact:true}).click();assert.equal(getWrites(),0);
  await page.getByRole("button",{name:"Activate",exact:true}).click();await activate.getByRole("button",{name:"Confirm activation"}).click();await page.getByRole("button",{name:"Set plan",exact:true}).waitFor();assert.equal(getWrites(),1);assert.equal(getStores()[0].plan,"Launch");
  await plan.selectOption("Momentum");await page.getByRole("button",{name:"Set plan",exact:true}).click();const assign=page.getByRole("dialog",{name:"Assign subscription plan?"});await assign.waitFor();assert.ok((await assign.textContent()).includes("Momentum"));await assign.getByRole("button",{name:"Confirm plan assignment"}).click();
  await page.waitForFunction(()=>!document.querySelector(".bzStoreLifecycleDialog")&&document.querySelector(".executiveStoreDetail")?.textContent.includes("Momentum"));assert.equal(getWrites(),2);assert.equal(getStores()[0].plan,"Momentum");
 });
 await run("T05-UI",async({page,open,suspend,one,getWrites,getStores,setWriteStatus})=>{
  await open();setWriteStatus(204);await suspend.click();await page.getByRole("button",{name:"Confirm suspension",exact:true}).click();await page.getByRole("button",{name:"Resume",exact:true}).waitFor();
  await page.getByRole("button",{name:"Delete permanently"}).click();const d=page.getByRole("dialog",{name:"Permanently delete store?"});await d.waitFor();const confirm=d.getByRole("button",{name:"Confirm permanent deletion"});assert.ok(await confirm.isDisabled());
  await d.getByLabel("Type exact store name").fill(one.name);assert.ok(await confirm.isDisabled());await d.getByLabel("Type exact store link slug").fill("wrong");assert.ok(await confirm.isDisabled());await d.getByLabel("Type exact store link slug").fill(one.slug);assert.ok(await confirm.isEnabled());
  await d.getByRole("button",{name:"Cancel",exact:true}).click();assert.equal(getWrites(),1);
  await page.getByRole("button",{name:"Delete permanently"}).click();await d.getByLabel("Type exact store name").fill(one.name);await d.getByLabel("Type exact store link slug").fill(one.slug);await confirm.click();await page.getByRole("heading",{name:"Store approvals",exact:true}).waitFor();assert.equal(getWrites(),2);assert.equal(getStores().length,1);assert.equal(getStores()[0].id,102);
 });
 await run("X01-UI",async({page,cards,search,count,one,open})=>{
  await search.fill(" Alpha ");await count(1);assert.ok((await cards.first().textContent()).includes(one.email));await open();assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes(one.slug));await page.reload();await page.locator(".executiveStoreDetail").waitFor();assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes(one.email));
 });
 await run("X02-UI",async({page,cards,search,count,getWrites})=>{
  for(const value of ["unmatched","<script>alert(1)</script>","-999999","' OR 1=1 --"]){await search.fill(value);await count(0);await page.getByText("No matching stores.").waitFor();}
  await search.fill("102");await count(1);assert.ok((await cards.first().textContent()).includes("Disposable Beta"));assert.equal(getWrites(),0);
 });
 await run("X03-UI",async({page,cards,search,count,refresh,one,setStores})=>{
  setStores([]);await refresh();await count(0);await page.getByText("No stores have registered yet.").waitFor();
  setStores([one]);await refresh();await count(1);
  setStores(Array.from({length:250},(_,i)=>({...one,id:1000+i,name:"Store "+i,slug:"store-"+i,email:"store"+i+"@example.invalid",adminName:"Owner "+i})));
  await refresh();await count(250);await search.fill("1249");await count(1);assert.ok((await cards.first().textContent()).includes("Store 249"));
  await search.fill("x".repeat(1024));await count(0);await search.fill("");await count(250);
 });
 await run("X04-UI",async({page,cards,one,two,refresh,setStores,search,count,open})=>{
  await search.fill("Alpha");await count(1);await open();assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes("Active"));
  setStores([{...one,status:"Inactive"},two]);await refresh();await page.getByRole("button",{name:"Resume",exact:true}).waitFor();assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes("Suspended"));
  await page.getByRole("button",{name:"Back to stores",exact:false}).click();await count(1);assert.ok((await cards.first().textContent()).includes("Suspended"));
 });
 await run("X05",async({page,open,refresh,suspend,setReadFailure,setReadDelay,setWriteStatus,getWrites})=>{
  await open();await page.waitForFunction(()=>[...document.querySelectorAll("button")].some(b=>b.textContent==="Suspend"&&!b.disabled));
  for(const reason of [409,429,503,"offline"]){
   setReadFailure(reason);await refresh();await page.getByRole("alert").filter({hasText:"Store data could not be refreshed"}).waitFor();assert.ok(await suspend.isDisabled());assert.equal(getWrites(),0);
   setReadFailure(false);await page.getByRole("button",{name:"Retry stores"}).click();await page.waitForFunction(()=>!document.querySelector(".bzExecutiveStoreError")&&[...document.querySelectorAll("button")].some(b=>b.textContent==="Suspend"&&!b.disabled));
  }
  setReadDelay(500);await refresh();await page.waitForFunction(()=>!document.querySelector(".bzExecutiveStoreError"));setReadDelay(0);
  for(const code of [409,429,503]){
   setWriteStatus(code);const writes=getWrites();
   await suspend.click();const dialog=page.getByRole("dialog",{name:"Suspend store?"});await dialog.waitFor();await dialog.getByRole("button",{name:"Confirm suspension",exact:true}).click();
   await page.getByText("Fixture mutation rejected "+code,{exact:true}).waitFor();assert.equal(getWrites(),writes+1);assert.ok((await page.locator(".executiveStoreDetail").textContent()).includes("Active"));
  }
 });
 await run("X06",async({page,cards,search,status,count,refresh,one,two,setStores})=>{
  const issues=[];page.on("pageerror",e=>issues.push(e.message));
  const long={...one,name:"Long store "+"W".repeat(100),adminName:"Long owner "+"M".repeat(80),email:"x".repeat(100)+"@example.invalid",slug:"long-"+"x".repeat(100)};
  setStores([long,two]);await refresh();await page.waitForFunction(()=>document.querySelector(".executiveStoreCard")&&document.body.textContent.includes("Long store"));
  for(const width of [320,390,768,1280,1920]){
   await page.setViewportSize({width,height:900});
   assert.ok(await page.locator(".bzExecutiveStoreFilters").evaluate(e=>e.scrollWidth<=e.clientWidth+1),"Filters overflow "+width);
   assert.ok(await cards.evaluateAll(es=>es.every(e=>e.scrollWidth<=e.clientWidth+2)),"Card overflow "+width);
  }
  const ids=await page.evaluate(()=>window.qaThemeIds);
  for(const id of ids){await page.evaluate(id=>window.qaSetTheme(id),id);await page.waitForFunction(id=>document.documentElement.dataset.storeTheme===id,id);assert.ok(await search.isVisible());assert.ok(await status.isVisible());}
  await page.setViewportSize({width:640,height:900});await search.focus();await page.keyboard.press("Tab");assert.equal(await status.evaluate(e=>document.activeElement===e),true);
  await page.setViewportSize({width:1280,height:900});await page.evaluate(()=>document.body.style.zoom="2");assert.ok(await search.isVisible());await page.evaluate(()=>document.body.style.zoom="1");
  await search.fill("Long store");await count(1);await cards.first().focus();await page.keyboard.press("Enter");await page.locator(".executiveStoreDetail").waitFor();assert.equal(issues.length,0);
 });
}finally{await browser.close();}
console.log("QA02_SUMMARY "+JSON.stringify(results));
if(results.some(r=>r.status!=="Passed"))process.exitCode=1;
