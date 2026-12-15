import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
import {mkdir,writeFile} from "node:fs/promises";
const ext=process.cwd()+"/zoom";await mkdir(ext,{recursive:true});
await writeFile(ext+"/manifest.json",JSON.stringify({manifest_version:3,name:"Fixture zoom",version:"1.0",permissions:["tabs"],background:{service_worker:"worker.js"}}));await writeFile(ext+"/worker.js","chrome.runtime.onInstalled.addListener(()=>{});");
const browser=await chromium.launchPersistentContext("",{channel:"chromium",headless:false,viewport:null,hasTouch:true,args:["--no-sandbox","--disable-extensions-except="+ext,"--load-extension="+ext,"--window-size=1920,1000"]});
const sw=browser.serviceWorkers()[0]||await browser.waitForEvent("serviceworker",{timeout:15000});
const zoom=async f=>sw.evaluate(async f=>{const tab=(await chrome.tabs.query({})).find(t=>t.url?.startsWith("https://exec-qa02.example/"));await chrome.tabs.setZoom(tab.id,f);return chrome.tabs.getZoom(tab.id);},f);

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const pages=["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Custom domains","Business Templates","Application Marketplace","AI Provider","Executive accounts","User presence","Google settings","System Health",null,"My profile","Themes & Appearance"];let failures=0;
for(const [i,tab] of pages.entries()){
 if(i!==10)continue;let rows=[],hits=0;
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
 if(path==='/api/owner/executive-directory')return route.fulfill({json:rows});
 if(path==='/api/owner/executives'){hits++;rows.push({email:r.postDataJSON().email,status:"Active",permissions:[]});return route.fulfill({json:{ok:true}})}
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
const email=p.locator("input[name=email]"),password=p.locator("input[name=password]"),submit=p.getByRole('button',{name:'Add executive'});await email.tap();await p.keyboard.press("Tab");assert.ok(await password.evaluate(e=>document.activeElement===e));await zoom(1);const themes=await p.evaluate(()=>window.qaThemeIds);
 for(let n of [0,1]){
 for(let w of [320,360,390,768,1280,1920]){
 await p.setViewportSize({width:w,height:930});await email.tap();await email.fill('a'.repeat(60)+w+'@example.test');await p.keyboard.press('Tab');assert.ok(await password.evaluate(e=>e===document.activeElement));await password.fill('Testing123456789!');await p.keyboard.press("Tab");assert.ok(await submit.evaluate(e=>e===document.activeElement));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 for(let control of [email,password,submit])assert.ok(await control.evaluate(e=>e.getBoundingClientRect().left>=-1&&e.getBoundingClientRect().right<=innerWidth+2));}
 for(const theme of themes){await p.evaluate(t=>window.qaSetTheme(t),theme);await p.waitForFunction(t=>document.documentElement.dataset.storeTheme===t,theme);}
 if(!n){await p.setViewportSize({width:360,height:900});await submit.tap();await p.getByText("Executive added.",{exact:true}).waitFor();assert.equal(hits,1);await p.reload();await p.getByRole('button',{name:"Manage permissions"}).waitFor();}
 console.log("INVITE PASS",n,themes.length);}
 assert.equal(errors.length,0); }catch(e){console.log("ZOOMFAIL",id,e.message.slice(0,105));failures++;}
 finally{await zoom(1).catch(()=>{});await p.close();}
}
await browser.close();process.exitCode=failures?1:0;