import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const pages=["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Custom domains","Business Templates","Application Marketplace","AI Provider",null,"User presence","Google settings","System Health",null,"My profile","Themes & Appearance"];let failures=0;
for(const [i,tab] of pages.entries()){
 if(![5,11].includes(i))continue;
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
 if(bad&&!["/api/owner/access","/api/owner/profile","/api/owner/presence"].includes(path))return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Test interruption"}});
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
 for(const width of [320,360,390,768,1280,1920]){
 await p.setViewportSize({width,height:900});await p.evaluate(()=>window.qaSetTheme(window.qaThemeIds.at(-1)));await p.keyboard.press("Tab");await p.waitForTimeout(90);
 const m=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.activeElement!==document.body]);if(m[0]>2){overflow.push(width);console.log("LEAK",width,JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll("main *, .panel *")].filter(e=>e.getBoundingClientRect().right>innerWidth+2&&!e.closest("table")).slice(0,10).map(e=>[e.tagName,e.className,Math.round(e.getBoundingClientRect().right)]))));}if(!m[1])focus=false;
 }
 await p.evaluate(()=>document.body.style.zoom="2");await h.first().waitFor();await p.evaluate(()=>document.body.style.zoom="1");
 console.log("VIEW",id,JSON.stringify({overflow,focus,errors,calls:[...new Set(calls)],alert:await p.getByRole("alert").count()}));
 if(overflow.length||errors.length)failures++;
 for(const fault of [0]){
 bad=fault;await p.reload();await h.first().waitFor();await p.waitForTimeout(200);
 console.log("RECOVER",id,fault,await p.getByRole("alert").count(),errors.length);
 }
 }catch(e){console.log("VIEWFAIL",id,e.message.split("\n")[0],errors);failures++;}
 finally{await p.close();}
}
await browser.close();process.exitCode=failures?1:0;