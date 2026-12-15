import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const pages=["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Custom domains","Business Templates","Application Marketplace","AI Provider",null,"User presence","Google settings","System Health",null,"My profile","Themes & Appearance"];let failures=0;
for(const task of ["stalePlan","stalePrice","stores","grants","prices",1,409,429,503]){
 const tab=task==="stores"||task==="stalePlan"?"Approvals":"Plans & fees"; if(!tab)continue;
 const id="EXE-R"+String(1).padStart(3,'0');
 const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(4200);
 const x=await setup({plan:'Launch'});for(const name of ['Launch','Momentum','Scale','Apex'])assert.equal((await x.api('/owner/fees','PUT',{name,fee:13000},x.executive)).code,200);let writes=0;let bad=0,errors=[],calls=[],overflow=[],focus=true;
 p.on("pageerror",e=>errors.push(e.message.slice(0,68)));
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){
 if(bad&&r.method()==="PUT"){await new Promise(r=>setTimeout(r,200));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Test interruption"}});}
 if(r.method()==="PUT")writes++;const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,x.executive);
 calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});
 }
 if(path==="/")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{
 await p.addInitScript(page=>sessionStorage.getItem("buildzy.executive.navigation.v1")||sessionStorage.setItem("buildzy.executive.navigation.v1",JSON.stringify({page})),tab);
 const h=p.locator('h1').filter({hasText:tab==="Approvals"?"Store approvals":tab});
 await p.goto("https://exec-qa02.example/");await h.first().waitFor();await p.waitForTimeout(350);


 const btn=name=>p.getByRole("button",{name,exact:true});
 if(task==="stalePlan"){
 await p.locator('.executiveStoreCard').filter({hasText:'QA02 Alpha'}).click();await p.getByLabel('Approval plan').selectOption("Momentum");await btn("Set plan").click();const confirm=btn("Confirm plan assignment");await confirm.waitFor();assert.equal((await x.update("Set plan","Scale")).code,204);await confirm.click();await p.waitForTimeout(550);assert.ok(calls.includes("/api/owner/stores/1=409"));assert.equal((await x.current()).plan,'Scale');
 }else if(task==="stalePrice"){
 await p.locator(".bzTierTable tr").filter({hasText:"Launch"}).first().getByText("Edit",{exact:true}).click();await p.getByLabel("Regular plan fee (PKR)").fill("10000");
 assert.equal((await x.api('/owner/fees','PUT',{name:"Launch",fee:12888},x.executive)).code,200);await btn("Save changes").click();await p.waitForTimeout(500);assert.ok(calls.includes("/api/owner/plans=409"));assert.equal((await x.api('/owner/fees','GET',null,x.executive)).data.find(t=>t.name==='Launch').fee,12888);
 }else if(task==="stores"){
 const s=p.getByLabel("Search stores");await s.tap();await s.fill("missing");await p.waitForTimeout(200);assert.equal(await p.locator(".executiveStoreCard").count(),0);
 await s.fill("Alpha");await p.locator(".executiveStoreCard").first().tap();await p.locator(".executiveStoreDetail").waitFor();
 }else if(task==="grants"){
 const search=p.getByLabel('Search permissions');await search.fill("Product SEO");await btn("Clear permission search").click();await btn("Expand all").click();
 const cb=p.getByRole("checkbox",{name:"Launch Product SEO",exact:true});await cb.waitFor();const v=await cb.isChecked();await btn("Collapse all").click();await btn("Expand all").click();await cb.setChecked(!v);await btn("Save Permissions").click();await p.getByText("Permissions saved successfully.",{exact:true}).waitFor();await p.reload();await btn("Expand all").click();assert.equal(await cb.isChecked(),!v);assert.equal(writes,1);
 }else{
 const plans=async()=>{const t=(await x.login("exec","owner")).data.token;return (await x.api("/owner/fees","GET",null,t)).data};
 for(const [i,name] of (task==="prices"?["Launch","Momentum","Scale","Apex"]:["Launch"]).entries()){
 const row=p.locator(".bzTierTable tr").filter({hasText:name}).first();await row.getByText("Edit",{exact:true}).tap();
 await p.getByLabel("Promotional pricing").check();await p.getByLabel("Discounted price (PKR)").fill(String(11000+i));await p.getByLabel("Offer name").fill("New offer "+"X".repeat(60));
 if(i!==3)await p.getByLabel("Free trial days").fill(String(4+i));
 if(task==="prices"){
 for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:910});await p.keyboard.press("Tab");await p.waitForTimeout(80);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width);await p.getByLabel("Offer name").tap()}
 for(const theme of await p.evaluate(()=>window.qaThemeIds)){await p.evaluate(t=>window.qaSetTheme(t),theme);await p.waitForFunction(t=>document.documentElement.dataset.storeTheme===t,theme)}
 }else{bad=task;await btn("Save changes").tap();await p.waitForTimeout(600);assert.equal(writes,0);assert.equal((await plans()).find(r=>r.name===name).fee,13000);assert.equal(await p.getByText(/Plan saved/).count(),0);bad=0;}
 await btn("Save changes").tap();await p.getByText(/Plan saved/).waitFor();await p.waitForTimeout(150);
 const saved=(await plans()).find(r=>r.name===name);assert.equal(saved.fee,11000+i);assert.equal(saved.freeDays,i===3?0:4+i);assert.equal(writes,i+1);await p.reload();await row.waitFor();assert.ok((await row.textContent()).includes("New offer"));
 }}
 assert.equal(errors.length,0);console.log("PASS",task,writes);
 }catch(e){console.log("FAIL",task,e.message.slice(0,160),calls.slice(-5).join(),(await p.locator("body").innerText()).split("\n").filter(l=>/invalid|require|fail|must|cannot/i.test(l)).slice(-2).join().slice(0,110));failures++}finally{await p.close()}
}await browser.close();process.exitCode=failures?1:0;