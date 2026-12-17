import {staff} from "../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Customer from "./src/CustomerAccount";import W from "./src/WholesaleStore";import S from "./src/StoreSupport";import AI from "./src/ShoppingAssistant";import H from "./src/SystemHealth";import Web from "./src/WebhookManagement";import Rec from "./src/RecurringGatewayConfig";import {ConsentBanner} from "./src/AdvancedStore";
function Panel(){const buyer={email:"buyer@example.com",token:"fixture"},[account,A]=React.useState(["orders","addresses"].includes(m[1])?buyer:null),path="/stores/qa02-alpha";
switch(m[1]){
case "hook":return <Web/>;
case "health":return <H/>;
case "rec":return <Rec/>;
case "wholesale":return <W path={path} enabled account={buyer}/>;
case "support":return <S path={path} policy={{enabled:true,title:"Help",availability:"Support ".repeat(30),firstReplyHours:24,faqs:[]}} account={buyer}/>;
case "ai":return <AI path={path} country="PK" products={[{id:1,name:"Tea ".repeat(36),salePrice:20}]} formatPrice={String}/>;
case "cookie":return <ConsentBanner config={{enabled:true,title:"Privacy",message:"Choose cookies"}} slug={m[2]}/>;
default:return <Customer slug="qa02-alpha" account={account} setAccount={A} close={()=>{}} mode={m[1]} brand={{name:"Shop"}} receipt={{id:25,trackingCode:"abc123456789"}}/>}}
import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]!=="store"?<Panel/>:m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const empty of [true,false]){
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const order={id:25,orderNumber:"QA25",total:150,subtotal:120,tax:30,createdAt:new Date().toISOString(),status:"Confirmed",items:[{productName:"Tea ".repeat(28),quantity:2,unitPrice:60}]};
const results={history:empty?[]:[order],tracking:order,wholesale:{quotes:[],account:empty?null:{company:"Example ".repeat(30),status:"Pending"}},support:[],addresses:[],webhooks:{topics:["order.created"],configured:true,allowedOrigins:["https://qa.example"],subscriptions:empty?[]:[{id:4,name:"Long webhook ".repeat(8),url:"https://qa.example/test",topics:["order.created"],enabled:true}],stats:{},deliveries:[],attempts:[]},"ai-shopper":{ids:empty?[]:[1]},"system-health":empty?{}:{environment:"qa",live:{status:"ok"},history:{incidents:1,recoveries:1}},"subscription-renewal":{available:true,providers:[{id:"example",name:"Sandbox",adapterId:"safepay"}],plans:[{name:"Launch",fee:1000,days:30}],mappings:r.method()==="GET"?[]:[{providerId:"example",plan:"Launch",amount:100000,interval:"MONTH",providerPlanId:"plan_12345678"}]}};
 const key=path.split("/").pop();if(key in results){requests.push(key);await new Promise(f=>setTimeout(f,80));return route.fulfill({json:results[key]})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
const check=async(name,fn)=>{try{await fn();assert.deepEqual(errors,[]);console.log("OK",name,empty)}catch(e){console.log("FAIL",name,empty,e.message.slice(0,134),errors.slice(-1),requests.slice(-2));failures++}errors=[];bad=0};
const zoom=await p.context().newCDPSession(p);const widths=async()=>{for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:840});await p.waitForTimeout(70);await p.emulateMedia({colorScheme:width%3?"dark":"light"});await zoom.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});await p.keyboard.press("Tab");await zoom.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=2,width+" overflow "+delta)}await p.setViewportSize({width:1280,height:840})};

const btn=name=>p.getByRole("button",{name,exact:true}).first(),go=async path=>{await p.goto(origin+"/"+path);await p.waitForTimeout(310)},body=()=>p.locator("body").innerText();
for(const name of ["signup","account","orders","tracking","support","wholesale","ai","hook","health","rec","cookie/a","addresses"])await check(name,async()=>{
 await go(name);if(name==="support")await btn("Help").tap();if(name==="wholesale")await btn("Wholesale").tap();
 if(name==="ai"){await p.locator("summary").tap();await p.fill("textarea","Tea ".repeat(75));await p.check("input[type=checkbox]");await btn("Find products").press("Enter");await p.getByText("Suggested products").waitFor()}
 await p.waitForTimeout(180);assert.ok((await body()).length>5);await widths();
 if(name==="cookie/a"){await btn("Essential only").tap();await p.reload();await btn("Cookie settings").press("Enter");await btn("Allow analytics").tap();await p.reload();await btn("Cookie settings").waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem("buildzy.consent."+location.origin+".a")),"allow");await go("cookie/b");await btn("Essential only").waitFor()}
 if(name==="rec"){await p.locator("select").first().selectOption({index:1});await p.locator("select").last().selectOption({index:1});await p.fill('input[placeholder="plan_..."]',"plan_12345678");await p.check("input[type=checkbox]");await btn("Save recurring plan mapping").click();await p.getByText(/mapping saved/).waitFor()}
 if(name==="signup"){await p.fill("input[type=email]","invalid");await p.fill("input[type=password]","tiny");assert.equal(await p.locator("form").last().evaluate(f=>f.checkValidity()),false)}
 if(name==="orders"&&!empty){await btn("View order details").tap();const [dl]=await Promise.all([p.waitForEvent("download"),btn("Download invoice").click()]);assert.match(dl.suggestedFilename(),/invoice-25/);await btn("Sign out").tap();assert.ok(!(await body()).includes("buyer@example.com"))}
 if(name==="tracking"){await btn("Track order").click();await p.getByText(/Order #QA25/).waitFor()}
 if(name==="addresses"){for(const [i,v] of ["Home","Name","03001234567","Karachi","Street 1"].entries())await p.locator("form input").nth(i).fill(v);await btn("Save address").click();await p.waitForTimeout(160);assert.ok(requests.includes("addresses"))}
});
if(!empty)for(const name of ["orders","wholesale","hook","health","tracking","support","ai"])await check("Recovery "+name,async()=>{
 for(const fail of [1,409,429,503]){
 const before=hits;bad=fail;const act=async()=>{await go(name);if(name==="wholesale")await btn("Wholesale").tap();if(name==="tracking")await btn("Track order").tap();if(name==="support"){await btn("Help").tap();console.log("SUP",(await body()).slice(0,180));await p.getByRole("button",{name:/My tickets/i}).tap()}if(name==="ai"){await p.locator("summary").tap();await p.fill("textarea","Tea");await p.check("input[type=checkbox]");await btn("Find products").tap()}await p.waitForTimeout(220)};
 await act();assert.ok(hits>before);bad=0;const n=requests.length;await act();assert.ok(requests.length>n);
 }});
await p.close()}await browser.close();process.exitCode=failures?1:0;