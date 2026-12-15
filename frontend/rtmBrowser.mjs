import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const pages=["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Custom domains","Business Templates","Application Marketplace","AI Provider","Executive accounts","User presence","Google settings","System Health",null,"My profile","Themes & Appearance"];let failures=0;
for(const empty of [true,false])for(const [i,tab] of pages.entries()){
 if(!tab||[0,4,5,10].includes(i))continue;
 const id="EXE-R"+String(i+1).padStart(3,'0');
 const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(4200);
 const n=i+1,x=await setup({plan:"Apex",name:"Shop "+"Q".repeat(50)});let fails=0,done=0,armed=false;
p.on("dialog",d=>d.accept());Object.assign(x.env,{AI_CENTER_ENABLED:"true",AI_CENTER_MODEL:"@cf/fixture",AI:{run:async()=>({response:"OK"})}});
const a=(await x.login("a")).data.token;
if(!empty&&n===3)await x.api("/admin/platform-support","POST",{operation:"create",id:crypto.randomUUID(),key:"a".repeat(64),messageId:crypto.randomUUID(),subject:"Example",text:"Synthetic",name:"QA",email:"alpha@example.com",category:"Delivery"},a);
if(!empty&&n===4)await x.api("/admin/channel-requests","PUT",{action:"add",name:"Fixture",website:"https://example.com",mode:"request",capabilities:["inventory"]},a);
if(!empty&&n===9)try{const {marketplaceMerchant}=await import("../cloudflare/appMarketplace.mjs");await marketplaceMerchant(x.db,{id:1},"POST",{confirm:true,operation:"submit",name:"Demo app",description:"Orders",category:"Orders",version:"1",redirectUri:"https://erp.example.com/callback",scopes:["products.read"],price:500})}catch(e){console.log("FAIL setup",id,e.message);failures++;await p.close();continue}
let bad=0,errors=[],calls=[],overflow=[],focus=true;
 p.on("pageerror",e=>errors.push(e.message.slice(0,68)));
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){
 const target=armed&&(n===12?path.includes("activity-history"):n===14?path.includes("system-health"):r.method()==="POST"||r.method()==="PUT");
 if(bad&&target){fails++;await new Promise(res=>setTimeout(res,140));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Test interruption"}});}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,x.executive);
 if(target&&out.code<300)done++;calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});
 }
 if(path==="/")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{
 await p.addInitScript(page=>sessionStorage.setItem("buildzy.executive.navigation.v1",JSON.stringify({page})),tab);
 const h=p.locator('h1').filter({hasText:tab==="Approvals"?"Store approvals":tab});
 await p.goto("https://exec-qa02.example/");await h.first().waitFor();await p.waitForTimeout(350);

if(empty){for(const width of [320,390,768,1280,1920]){await p.setViewportSize({width,height:900});await p.keyboard.press('Tab');await p.waitForTimeout(90);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"empty overflow "+width)}assert.equal(errors.length,0);console.log("DEFAULT",id);continue}
const btn=name=>p.getByRole('button',{name,exact:true}).first(),tap=async l=>{await l.scrollIntoViewIfNeeded();await l.tap()},field=t=>p.getByLabel(t,{exact:true}).first();let target;
if(n===2){await tap(btn("Configure"));await field("Launch notes").fill("Launch "+"R".repeat(100));target=btn("Save market")}
if(n===3){await p.locator('select').filter({has:p.locator("option[value='1']")}).first().selectOption("1");await tap(btn("Open"));const assigned=p.getByLabel("Assigned Executive");await assigned.selectOption("executive@example.com");await p.waitForFunction(()=>document.querySelector('option[value="executive@example.com"]')?.selected);const editor=p.locator('[contenteditable=true]').first();await editor.fill("QA reply");target=btn("Send reply")}
if(n===4)target=btn("Planned");
if(n===7){await field("One-time unlock fee (PKR)").fill("1234.56");target=btn("Publish one-time fee")}
if(n===8){for(const t of ["Silver (50)","Gold (75)","Basic (75)"]){const tab=p.getByText(t,{exact:true}).first();await tap(tab);assert.equal(await tab.getAttribute("aria-selected"),"true")}target=btn('Duplicate')}
if(n===9){await p.locator('.bzAppMarketplace article input,.bzAppMarketplace article textarea').first().fill("Approved");target=btn('Approve & publish')}
if(n===10)target=btn("Test Merchant AI Center connection");
if(n===12)target=btn("Load / refresh history");
if(n===13){await field("Google web client ID").fill("qa5.apps.googleusercontent.com");target=btn("Save Google settings")}
if(n===14)target=p.locator('button[title="Refresh service health"]').first();
if(n===16){await field("User name").fill("QA5 "+"x".repeat(70));target=btn("Save user name")}
if(n===17)target=p.getByRole("button",{name:/Ocean Blue/}).first();
await target.waitFor();
for(let w of [320,360,390,768,1280,1920]){await p.setViewportSize({width:w,height:900});await target.focus();assert.ok(await target.evaluate(e=>e===document.activeElement),"focus "+w);await p.keyboard.press("Tab");await p.keyboard.press("Shift+Tab");assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+w)}
await p.setViewportSize({width:390,height:920});armed=true;
if(n!==17)for(bad of [409,429,503,1]){const start=fails;await tap(target);await p.waitForTimeout(490);assert.equal(fails,start+1,"failure injection "+bad);assert.equal(done,0)}
bad=0;await tap(target);await p.waitForTimeout(650);assert.equal(errors.length,0);if(n!==17)assert.equal(done,1,"success writes");console.log("PASS",id,fails,done);
}catch(e){console.log("FAIL",id,e.message.slice(0,135).replaceAll("\n"," "),calls.slice(-4).join(),errors.slice(0,1).join().slice(0,55));failures++}finally{await p.close()}}
await browser.close();process.exitCode=failures?1:0;