import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
import {mkdir,writeFile} from "node:fs/promises";
const ext=process.cwd()+"/zoom";await mkdir(ext,{recursive:true});
await writeFile(ext+"/manifest.json",JSON.stringify({manifest_version:3,name:"Fixture zoom",version:"1.0",permissions:["tabs"],background:{service_worker:"worker.js"}}));await writeFile(ext+"/worker.js","chrome.runtime.onInstalled.addListener(()=>{});");
const browser=await chromium.launchPersistentContext("",{channel:"chromium",headless:false,viewport:null,args:["--no-sandbox","--disable-extensions-except="+ext,"--load-extension="+ext,"--window-size=1920,1000"]});
const sw=browser.serviceWorkers()[0]||await browser.waitForEvent("serviceworker",{timeout:15000});
const zoom=async f=>sw.evaluate(async f=>{const tab=(await chrome.tabs.query({})).find(t=>t.url?.startsWith("https://exec-qa02.example/"));await chrome.tabs.setZoom(tab.id,f);return chrome.tabs.getZoom(tab.id);},f);

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const pages=["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Custom domains","Business Templates","Application Marketplace","AI Provider","Executive accounts","User presence","Google settings","System Health",null,"My profile","Themes & Appearance"];let failures=0;
for(const [i,tab] of pages.entries()){
 if(!tab)continue;
 const id="EXE-R"+String(i+1).padStart(3,'0');
 const p=await browser.newPage();p.setDefaultTimeout(4200);
 const x=await setup({name:"Long fixture "+"Q".repeat(77)});let bad=0,errors=[],calls=[],overflow=[],focus=true;
 p.on("pageerror",e=>errors.push(e.message.slice(0,68)));
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){
 if(bad&&path==="/api/owner/executive-directory")return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Test interruption"}});
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,x.executive);
 calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});
 }
 if(path==="/")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{
 await p.addInitScript(page=>sessionStorage.setItem("buildzy.executive.navigation.v1",JSON.stringify({page})),tab);
 const h=p.locator('h1').filter({hasText:tab==="Approvals"?"Store approvals":tab});
 await p.goto("https://exec-qa02.example/");await h.first().waitFor();await p.waitForTimeout(350);

 const before=await p.evaluate(()=>innerWidth);assert.equal(await zoom(2),2);await p.waitForFunction(w=>innerWidth<w,before);
 const cdp=await browser.newCDPSession(p);await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
 const button=p.getByRole("button",{name:/^Theme:/});await button.waitFor();const box=await button.boundingBox();assert.ok(box);await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 await p.getByRole("group",{name:"Choose theme"}).waitFor();await p.keyboard.press("Escape");await p.keyboard.press("Tab");
 const metrics=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.activeElement!==document.body]);console.log("ZOOM",id,metrics,errors.length);assert.ok(metrics[1]<=metrics[0]+2);assert.equal(errors.length,0);
 }catch(e){console.log("ZOOMFAIL",id,e.message.slice(0,105));failures++;}
 finally{await zoom(1).catch(()=>{});await p.close();}
}
await browser.close();process.exitCode=failures?1:0;