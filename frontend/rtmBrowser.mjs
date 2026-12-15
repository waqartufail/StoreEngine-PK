import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.flip=()=>S({...s,brand:{...s.brand,theme:themes.find(t=>t.id!==s.brand.theme).id}});return <Admin settings={s} refresh={async()=>{}} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const tabs=adminModules.filter(m=>["products","sales","customers","design"].includes(m.id)).flatMap(m=>m.items);
async function run(tab){
const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(5000);
const errors=[],calls=[];p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>window.initial=s,initial);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path==="/admin")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.goto("https://exec-qa02.example/admin#"+tab);await p.locator(".merchantMain").waitFor();await p.waitForTimeout(420);
 const h=tab==="headerDesigner"?await p.locator(".merchantMain").innerText():await p.locator(".merchantMain h1").first().innerText();
 assert.ok(h.includes(adminTabLabels[tab])||tab==="headerDesigner"&&/Header/.test(h),"wrong panel "+h.slice(0,32));
 await p.evaluate(()=>window.flip());
 for(let width of [360,768,1280,1920]){
 await p.setViewportSize({width,height:900});await p.waitForTimeout(110);
 const ctrl=p.locator(".merchantMain :is(input,button,select,textarea):visible:not(:disabled)").last();
 const visible=await ctrl.evaluate(e=>!!(e.innerText?.trim()||e.getAttribute("aria-label")||e.title||e.labels?.length||e.placeholder||e.closest("label")||e.getAttribute("aria-labelledby")));assert.ok(visible,"unnamed control "+width);
 const layout=await p.evaluate(()=>Array.from(document.querySelectorAll(".merchantMain table")).every(t=>{const headers=[...t.querySelectorAll("thead tr:first-child th")];if(!headers.length||!headers[0].offsetWidth||getComputedStyle(headers[0]).display!=="table-cell")return true;return [...t.querySelectorAll("tbody tr")].every(r=>{const cells=[...r.cells];return cells.length!==headers.length||!cells[0]?.offsetWidth||cells.every((c,i)=>Math.abs(c.getBoundingClientRect().left-headers[i].getBoundingClientRect().left)<3)})}));assert.ok(layout,"table alignment "+width);
 await ctrl.focus();assert.ok(await ctrl.evaluate(e=>e===document.activeElement),"focus "+width);await p.keyboard.press('Shift+Tab');assert.ok(await p.evaluate(()=>document.activeElement!==null));
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width);
 }
 assert.equal(errors.length,0);assert.equal(calls.length,0);console.log("SCREEN",tab);
 }catch(e){console.log("FAIL",tab,e.message.split("\n")[0].slice(0,90),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i+=3)await Promise.all(tabs.slice(i,i+3).map(run));
await browser.close();process.exitCode=failures?1:0;