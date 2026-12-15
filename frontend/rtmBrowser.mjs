import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts.jsx";import {useTheme} from "./src/ui";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [theme,T]=React.useState("royal");useTheme({theme},"owner");React.useEffect(()=>{window.qaThemeIds=themes.map(x=>x.id);window.qaSetTheme=T;return()=>{delete window.qaSetTheme;delete window.qaThemeIds;};},[]);return <Owner logout={()=>{}} executiveTheme={theme} chooseExecutiveTheme={T}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const pages=["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Custom domains","Business Templates","Application Marketplace","AI Provider",null,"User presence","Google settings","System Health",null,"My profile","Themes & Appearance"];let failures=0;
for(const task of [1,409,429,503]){
 const tab="Payment gateway"; if(!tab)continue;
 const id="EXE-R"+String(1).padStart(3,'0');
 const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(4200);
 const x=await setup({plan:'Launch'});for(const name of ['Launch','Momentum','Scale','Apex'])assert.equal((await x.api('/owner/fees','PUT',{name,fee:13000},x.executive)).code,200);x.env.PAYMENT_ENCRYPTION_SECRET='x'.repeat(32);let writes=0;let bad=0,errors=[],calls=[],overflow=[],focus=true;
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



 const add=p.getByRole('button',{name:/Add new API provider/});await add.tap();
 await p.locator('form:has(button:text-is("Save provider")) select:has(option[value=safepay])').first().selectOption("safepay");const name=p.getByLabel("Provider name");await name.fill("Sandbox "+"Z".repeat(50));const secrets=p.locator('form:has(button:text-is("Save provider")) input[type=password]');await secrets.nth(0).fill("fixture");await secrets.nth(1).fill("demo-payment-secret");
 for(const w of [320,360,390,768,1280,1920]){await p.setViewportSize({width:w,height:930});await name.tap();await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+w)}
 for(const theme of await p.evaluate(()=>window.qaThemeIds)){await p.evaluate(t=>window.qaSetTheme(t),theme);await p.waitForFunction(t=>document.documentElement.dataset.storeTheme===t,theme)}
 const save=p.getByRole("button",{name:"Save provider",exact:true});const read=async()=>{const t=(await x.login("exec","owner")).data.token;return (await x.api('/owner/payment-providers','GET',null,t)).data};
 bad=task;await save.tap();await p.waitForTimeout(650);assert.equal(writes,0);assert.equal((await read()).length,0);
 bad=0;await save.tap();await p.waitForTimeout(800);assert.equal(writes,1);const rows=await read();assert.equal(rows.length,1);assert.ok(!JSON.stringify(rows).includes("demo-payment-secret"));assert.equal(rows[0].adapterId,"safepay");await p.reload();await p.getByRole("button",{name:"Configure",exact:true}).first().waitFor();await p.getByRole("button",{name:"Configure",exact:true}).first().tap();
 const test=p.getByRole("button",{name:"Test saved connection",exact:true});await test.tap();
 await p.getByText(/Secret key authenticated/).first().waitFor();const after=await read();assert.ok(after[0].connectionVerifiedAt);assert.equal(after.length,1);assert.ok(!JSON.stringify(after).includes("demo-payment-secret"));
 await p.reload();await p.getByRole("button",{name:"Configure",exact:true}).first().tap();assert.ok(await test.isEnabled());assert.equal(await p.locator("input[type=password]").first().inputValue(),"");assert.equal(errors.length,0);console.log("PASS gateway",task,"verified persisted");
 }catch(e){console.log("FAIL",task,e.message.slice(0,130),calls.slice(-6).join(),(await p.locator('body').innerText()).split("\n").filter(l=>/required|unknown|failed|invalid|unavailable|secret|name must/i.test(l)).slice(-4).join().slice(0,210));failures++}finally{await p.close()}
}await browser.close();process.exitCode=failures?1:0;