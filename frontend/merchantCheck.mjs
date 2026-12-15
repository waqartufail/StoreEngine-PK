import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {MerchantPlatformSupport} from "./src/PlatformSupport.jsx";import SystemHealth from "./src/SystemHealth.jsx";import "./src/style.css";createRoot(document.getElementById("root")).render(location.search==="?merchant"?<MerchantPlatformSupport email="alpha@example.com"/>:<SystemHealth/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {monitorService} from "../cloudflare/recovery.mjs";
for(const merchant of [true,false]){
 const x=await setup(),a=(await x.login("a")).data.token,token=merchant?a:x.executive,p=await browser.newPage();p.setDefaultTimeout(6000);const errors=[];
 p.on("pageerror",e=>errors.push(e.name));let bad=false;
 const id=crypto.randomUUID(),ticket={operation:"create",id,key:"a".repeat(64),messageId:crypto.randomUUID(),subject:"My request",text:"Test ticket",name:"Fixture",email:"alpha@example.com",category:"Delivery"};
 if(merchant)assert.equal((await x.api("/admin/platform-support","POST",ticket,a)).code,200);else await monitorService(x.env);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){
 if(bad&&path==="/api/owner/system-health")return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Test interruption"}});
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,token);
 return route.fulfill({status:out.code,json:out.data??{}});
 }
 if(path==="/")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });

 try{await p.clock.install();await p.goto("https://exec-qa02.example/"+(merchant?"?merchant":"?health"));
 if(merchant){await p.getByRole('button',{name:"My tickets"}).click();await p.getByRole("button",{name:/My request/}).click();const live=p.locator('h3[role=status]');await live.waitFor();assert.match(await live.innerText(),/Open/);let revision=1;
 for(const status of ['Resolved','Closed','Waiting staff']){
 const action=await x.api("/owner/platform-support","POST",{operation:"status",revision:revision++,storeId:1,status,id},x.executive);assert.equal(action.code,200);
 await p.clock.fastForward(31500);await p.waitForTimeout(380);assert.ok((await live.innerText()).includes(status),await live.innerText());}
 console.log("PASS R003 merchant status updates via visible polling");
 }else{
 const refresh=p.locator('button[title="Refresh service health"]');await refresh.waitFor();await p.waitForTimeout(400);await p.reload();await refresh.waitFor();
 for(const status of [409,429,503,1]){bad=status;await refresh.click();const alert=p.getByText(/Live health check unavailable/);await alert.waitFor();bad=0;await refresh.click();await alert.waitFor({state:"hidden"});assert.equal(await p.getByText(/observation missing/i).count(),0)}
 console.log("PASS R014 initialized history recovery no stale alerts")}
 assert.equal(errors.length,0)
 }catch(e){console.log("FAIL",merchant,e.message.slice(0,125),(await p.locator("body").innerText()).slice(0,158).replaceAll("\n"," "),errors.slice(0,2));process.exitCode=1}finally{await p.close()}
}await browser.close();