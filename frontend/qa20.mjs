import {staff} from "../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {useWishlist} from "./src/AdvancedStore";
function Wish(){const w=useWishlist("qa02-alpha",{token:"test"});return <button disabled={w.busy} onClick={()=>w.toggle(1)}>{w.ids.includes(1)?"Saved":"Save"}</button>}
import Customer from "./src/CustomerAccount";import W from "./src/WholesaleStore";import S from "./src/StoreSupport";import AI from "./src/ShoppingAssistant";import H from "./src/SystemHealth";import Web from "./src/WebhookManagement";import Rec from "./src/RecurringGatewayConfig";import {ConsentBanner} from "./src/AdvancedStore";
function Panel(){const buyer={email:"buyer@example.com",token:"fixture"},[account,A]=React.useState(["orders","addresses"].includes(m[1])?buyer:null),path="/stores/qa02-alpha";
switch(m[1]){
case "wish":return <Wish/>;case "hook":return <Web/>;
case "health":return <H/>;
case "rec":return <Rec/>;
case "wholesale":return <W path={path} enabled account={buyer}/>;
case "support":return <S path={path} policy={{enabled:true,title:"Help",availability:"Support ".repeat(30),firstReplyHours:24,faqs:[]}} account={buyer}/>;
case "ai":return <AI path={path} country="PK" products={[{id:1,name:"Tea ".repeat(36),salePrice:20}]} formatPrice={String}/>;
case "cookie":return <ConsentBanner config={{enabled:true,title:"Privacy",message:"Choose cookies"}} slug={m[2]}/>;
default:return <Customer slug="qa02-alpha" account={account} setAccount={A} close={()=>{}} mode={m[1]} brand={{name:"Shop"}} receipt={{id:25,trackingCode:"abc123456789"}}/>}}
import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]!=="store"?<Panel/>:m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const empty of [false]){
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const order={id:25,orderNumber:"QA25",total:150,subtotal:120,tax:30,createdAt:new Date().toISOString(),status:"Confirmed",items:[{productName:"Tea ".repeat(28),quantity:2,unitPrice:60}]};
const payload=r.method()==="POST"?r.postDataJSON():{},op=payload.operation;
 if(op==="add")saved=[1];if(op==="remove")saved=[];
 const results={wishlist:{ids:saved},history:empty?[]:[order],tracking:order,wholesale:{quotes:[],account:empty?null:{company:"Example ".repeat(30),status:"Approved"}},support:{id:payload.id||"ticket",subject:"QA request",messages:[{id:"1",side:"Buyer",text:payload.text||"Question",at:new Date().toISOString()}],status:"Open",revision:1},addresses:[],webhooks:{topics:["order.created"],configured:true,allowedOrigins:["https://qa.example"],subscriptions:empty?[]:[{id:4,name:"Long webhook ".repeat(8),url:"https://qa.example/test",topics:["order.created"],enabled:true}],stats:{},deliveries:[],attempts:[]},"ai-shopper":{ids:empty?[]:[1]},"system-health":empty?{}:{environment:"qa",live:{status:"ok"},history:{incidents:1,recoveries:1}},"subscription-renewal":{available:true,providers:[{id:"example",name:"Sandbox",adapterId:"safepay"}],plans:[{name:"Launch",fee:1000,days:30}],mappings:r.method()==="GET"?[]:[{providerId:"example",plan:"Launch",amount:100000,interval:"MONTH",providerPlanId:"plan_12345678"}]}};
 const key=path.split("/").pop();if(key==="wholesale"&&op==="catalog")results.wholesale={methods:[],total:1,minimumOrder:100,group:"Team",rows:[{productId:1,name:"Tea",stock:4,pack:1,minimum:1,tiers:[{quantity:1,price:450}]}]};if(key in results){requests.push(key);await new Promise(f=>setTimeout(f,80));return route.fulfill({json:results[key]})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
const check=async(name,fn)=>{try{await fn();assert.deepEqual(errors,[]);console.log("OK",name,empty)}catch(e){console.log("FAIL",name,empty,e.message.slice(0,134),errors.slice(-1),requests.slice(-2));failures++}errors=[];bad=0};
const zoom=await p.context().newCDPSession(p);const widths=async()=>{for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:840});await p.waitForTimeout(70);await p.emulateMedia({colorScheme:width%3?"dark":"light"});await zoom.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});await p.keyboard.press("Tab");await zoom.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=2,width+" overflow "+delta)}await p.setViewportSize({width:1280,height:840})};

let saved=[];const btn=name=>p.getByRole("button",{name,exact:true}).first(),go=async path=>{await p.goto(origin+"/"+path);await p.waitForTimeout(310)},body=()=>p.locator("body").innerText();
for(const name of ["wish","wholesale","support","ai"])await check(name,async()=>{
 for(const code of [1,409,429,503]){
 await go(name);
 let action;if(name==="support"){await btn("Help").click();await p.getByLabel("Name",{exact:true}).first().fill("Buyer");await p.getByLabel("Subject",{exact:true}).fill("QA request");await p.locator("textarea").first().fill("Question");action=()=>btn("Submit ticket").click()}
 if(name==="wholesale"){await btn("Wholesale").click();action=()=>btn("Search").click();await btn("Search").waitFor()}
 if(name==="wish"){saved=[];action=()=>btn("Save").click()}
 if(name==="ai"){await p.locator("summary").click();await p.fill("textarea","Tea");action=async()=>{await p.check("input[type=checkbox]");await btn("Find products").click()}}
 const n=hits;bad=code;await action();await p.waitForTimeout(330);assert.ok(hits>n);bad=0;await action();await p.waitForTimeout(300);
 if(name==="wish"){await btn("Saved").waitFor();await p.reload();await btn("Saved").click();await btn("Save").waitFor()}
 if(name==="wholesale")await p.getByText(/450/).first().waitFor();
 if(name==="support"){await p.getByLabel("Reply",{exact:true}).fill("More help");bad=code;await btn("Send reply").click();await p.waitForTimeout(280);bad=0;await btn("Send reply").click();await p.getByText("More help",{exact:true}).waitFor()}
 if(name==="ai"){await p.getByText("Suggested products").waitFor();await p.fill("textarea","Other");assert.equal(await p.getByText("Suggested products").count(),0);assert.ok(await btn("Find products").isDisabled())}
 }});
await p.close()}await browser.close();process.exitCode=failures?1:0;