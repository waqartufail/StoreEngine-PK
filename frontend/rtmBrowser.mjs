import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const pages=["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Custom domains","Business Templates","Application Marketplace","AI Provider",null,"User presence","Google settings","System Health",null,"My profile","Themes & Appearance"];let failures=0;
const tiers=["Launch","Momentum","Scale","Apex"];for(const from of tiers)for(const to of tiers){if(from===to)continue;const i=0,tab="Approvals";
 if(!tab)continue;
 const id="EXE-R"+String(i+1).padStart(3,'0');
 const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(4200);
 const x=await setup({plan:from});let writes=0;let bad=0,errors=[],calls=[],overflow=[],focus=true;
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

 const open=async()=>{const card=p.locator(".executiveStoreCard").filter({hasText:"QA02 Alpha"});await card.click();await p.locator(".executiveStoreDetail").waitFor();};
 await open();
 const assign=async()=>{await p.getByLabel("Approval plan").selectOption(to);await p.getByRole("button",{name:"Set plan",exact:true}).click();const dialog=p.getByRole("dialog",{name:"Assign subscription plan?"});await dialog.waitFor();assert.ok((await dialog.textContent()).includes(to));await dialog.getByRole("button",{name:"Confirm plan assignment"}).click();};
 assert.equal((await x.current()).plan,from);
for(const width of [320,360,390,768,1280,1920]){
 await p.setViewportSize({width,height:930});await p.keyboard.press("Tab");assert.ok(await p.getByLabel("Approval plan").isVisible());
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width);
 }
 for(const theme of await p.evaluate(()=>window.qaThemeIds)){await p.evaluate(v=>window.qaSetTheme(v),theme);await p.waitForFunction(v=>document.documentElement.dataset.storeTheme===v,theme);}
 await p.evaluate(()=>document.body.style.zoom="2");await p.getByLabel("Approval plan").tap();await p.keyboard.press("Escape");await p.evaluate(()=>document.body.style.zoom="1");
 bad=[409,429,503,1][tiers.indexOf(to)];await assign();await p.waitForTimeout(560);assert.equal(writes,0);assert.equal((await x.current()).plan,from);
 bad=0;await p.reload();await p.locator(".executiveStoreDetail").waitFor();
 await assign();await p.waitForFunction(to=>!document.querySelector(".bzStoreLifecycleDialog")&&document.querySelector(".executiveStoreDetail")?.textContent.includes(to),to);
 assert.equal(writes,1);assert.equal((await x.current()).plan,to);
 await p.reload();await p.locator(".executiveStoreDetail").waitFor();assert.ok((await p.locator(".executiveStoreDetail").textContent()).includes(to));
 const token=(await x.login("exec","owner")).data.token;
 const rows=(await x.api("/owner/stores","GET",undefined,token)).data;
 assert.equal(rows.find(s=>s.id===1).plan,to);assert.equal(rows.find(s=>s.id===2).plan,"Launch");assert.equal(errors.length,0);
 console.log("TIER",from,to,"PASS",writes);
 }catch(e){console.log("TIER",from,to,"FAIL",e.message.slice(0,180),calls.slice(-6));failures++;}
 finally{await p.close();}
}
await browser.close();process.exitCode=failures?1:0;