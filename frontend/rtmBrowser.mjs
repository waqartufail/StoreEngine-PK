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
 if(!tab)continue;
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
 const check=()=>p.evaluate(()=>{
 const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden";
 const controls=[...document.querySelectorAll("main button,main input:not([type=hidden]),main select,main textarea")].filter(visible);
 const lost=controls.filter(e=>{let r=e.getBoundingClientRect();if(!r.width||!r.height||e.closest("table"))return false;return r.left< -2||r.right>innerWidth+2}).length;
 const overlap=controls.filter(e=>{const a=e.getBoundingClientRect(),b=e.nextElementSibling;if(!b?.matches("button,select,input")||!visible(b))return false;const r=b.getBoundingClientRect();return Math.min(a.right,r.right)-Math.max(a.left,r.left)>3&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>3}).length;
 return {outside:lost,overlap,w:document.documentElement.scrollWidth-innerWidth,focus:document.activeElement!==document.body};
 });
 const widths=[320,360,390,768,1280,1920],themes=await p.evaluate(()=>window.qaThemeIds),miss=[];
 for(const [k,width] of widths.entries()){
 await p.setViewportSize({width,height:900});await p.evaluate(id=>window.qaSetTheme(id),themes[k%themes.length]);await p.keyboard.press("Tab");await p.waitForTimeout(110);
 const data=await check();if(data.w>2||data.overlap||!data.focus||data.outside)miss.push([width,data]);
 }
 for(const theme of themes){await p.evaluate(id=>window.qaSetTheme(id),theme);await p.waitForFunction(id=>document.documentElement.dataset.storeTheme===id,theme);}
 await p.evaluate(()=>document.body.style.zoom="2");await h.first().waitFor();await p.keyboard.press("Tab");await p.evaluate(()=>document.body.style.zoom="1");
 console.log("CHECK",id,JSON.stringify(miss),themes.length,errors.length);
 if(i===10){
 const manage=p.getByRole("button",{name:"Manage permissions"}).first();await manage.tap();await p.getByRole("checkbox").first().check();await p.getByRole("button",{name:"Save permissions"}).click();
 await p.getByText("Executive permissions saved.",{exact:true}).waitFor();await p.reload();await manage.click();assert.equal(await p.getByRole("checkbox").first().isChecked(),true);console.log("PRIV UI saved");
 for(const code of [409,429,503,1]){bad=code;await p.reload();await h.first().waitFor();await p.waitForTimeout(280);assert.equal(await manage.count(),0);bad=0;await p.reload();await manage.waitFor();console.log("RETRY",code,"restored");}
 }
 if(errors.length||miss.length)failures++;
 }catch(e){console.log("SCREENFAIL",id,e.message.slice(0,180));failures++;}
 finally{await p.close();}
}
await browser.close();process.exitCode=failures?1:0;