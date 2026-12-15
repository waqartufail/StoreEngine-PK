import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const pages=["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Custom domains","Business Templates","Application Marketplace","AI Provider","Executive accounts","User presence","Google settings","System Health",null,"My profile","Themes & Appearance"];let failures=0;
for(const [i,tab] of pages.entries()){
 if(!tab||[0,4,5,10].includes(i))continue;
 const id="EXE-R"+String(i+1).padStart(3,'0');
 const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(4200);
 const x=await setup();let bad=0,errors=[],calls=[],overflow=[],focus=true;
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
const fields=await p.evaluate(()=>[...document.querySelectorAll('section input,section select,section textarea,section button,main input,main button')].filter(e=>e.getBoundingClientRect().width).map(e=>e.getAttribute("aria-label")||e.placeholder||e.title||e.closest("label")?.textContent.slice(0,25)||e.innerText.slice(0,33)).filter(Boolean));console.log("UI5",id,JSON.stringify([...new Set(fields)].slice(-24)),calls.slice(-5).join());}catch(e){console.log("FAIL",id,e.message.slice(0,100));failures++}finally{await p.close()}}await browser.close();process.exitCode=failures?1:0;