import {staff} from "../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({plugins:[{name:"synthetic-identity",setup(build){build.onLoad({filter:/checkoutClient\.(js|mjs)$/},async args=>{const {readFile}=await import("node:fs/promises");let orig=await readFile(args.path,"utf8");if(!orig.includes("function firebasePassword"))return;for(const f of ["firebasePassword","requiresEmailVerification","sendVerificationEmail"])orig=orig.replace("function "+f+"(","function original"+f+"(");
return {contents:orig+';export function requiresEmailVerification(){return true} export async function sendVerificationEmail(){window.verified=true} export async function firebasePassword(action){if(window.fault)throw Error("Identity service unavailable");if(action==="signInWithPassword"&&!window.verified)throw Error("Not verified"); return "fake-identity"}'}})}}],stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {useWishlist} from "./src/AdvancedStore";
function Wish(){const w=useWishlist("qa02-alpha",{token:"test"});return <button disabled={w.busy} onClick={()=>w.toggle(1)}>{w.ids.includes(1)?"Saved":"Save"}</button>}
import Menu from "./src/StoreAccountMenu";import Customer from "./src/CustomerAccount";import W from "./src/WholesaleStore";import S from "./src/StoreSupport";import AI from "./src/ShoppingAssistant";import H from "./src/SystemHealth";import Web from "./src/WebhookManagement";import Rec from "./src/RecurringGatewayConfig";import {ConsentBanner} from "./src/AdvancedStore";
function Panel(){const buyer={email:"buyer@example.com",token:"fixture"},[account,A]=React.useState(["orders","addresses"].includes(m[1])?buyer:null),path="/stores/qa02-alpha";
switch(m[1]){
case "wish":return <Wish/>;case "menu":return <Menu account={account} t={x=>x} onMode={mode=>{window.lastMode=mode;if(!account)A(buyer)}} onSignOut={()=>A(null)}/>;case "hook":return <Web/>;
case "health":return <H/>;
case "rec":return <Rec/>;
case "wholesale":return <W path={path} enabled account={buyer}/>;
case "support":return <S path={path} policy={{enabled:true,title:"Help",availability:"Support ".repeat(30),firstReplyHours:24,faqs:[]}} account={buyer}/>;
case "ai":return <AI path={path} country="PK" products={[{id:1,name:"Tea ".repeat(36),salePrice:20}]} formatPrice={String}/>;
case "cookie":return <ConsentBanner config={{enabled:true,title:"Privacy",message:"Choose cookies"}} slug={m[2]}/>;
default:return <Customer slug="qa02-alpha" account={account} setAccount={A} close={()=>{}} mode={m[1]} brand={{name:"Shop"}} receipt={{id:25,trackingCode:"abc123456789"}}/>}}
import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]!=="store"?<Panel/>:m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;

const cases=[{"id":"WEB-R006-X05","title":"Timeout, offline and server rejection"},{"id":"WEB-R012-C01","title":"Render tab, controls and table alignment"},{"id":"WEB-R012-C03","title":"Reload, empty/error state and retry"},{"id":"WEB-R012-T03","title":"Verify guest/customer header"},{"id":"WEB-R012-X06","title":"Long content and alternate interaction"},{"id":"WEB-R013-C01","title":"Render tab, controls and table alignment"},{"id":"WEB-R013-C03","title":"Reload, empty/error state and retry"},{"id":"WEB-R013-T02","title":"Edit allowed fields and sign out"},{"id":"WEB-R013-X05","title":"Timeout, offline and server rejection"},{"id":"WEB-R013-X06","title":"Long content and alternate interaction"},{"id":"WEB-R014-C01","title":"Render tab, controls and table alignment"},{"id":"WEB-R014-C03","title":"Reload, empty/error state and retry"},{"id":"WEB-R014-X05","title":"Timeout, offline and server rejection"},{"id":"WEB-R014-X06","title":"Long content and alternate interaction"},{"id":"WEB-R015-C01","title":"Render tab, controls and table alignment"},{"id":"WEB-R015-C03","title":"Reload, empty/error state and retry"},{"id":"WEB-R015-X05","title":"Timeout, offline and server rejection"},{"id":"WEB-R015-X06","title":"Long content and alternate interaction"},{"id":"WEB-R016-C01","title":"Render tab, controls and table alignment"},{"id":"WEB-R016-C03","title":"Reload, empty/error state and retry"},{"id":"WEB-R016-X05","title":"Timeout, offline and server rejection"},{"id":"WEB-R016-X06","title":"Long content and alternate interaction"},{"id":"WEB-R017-T03","title":"Persist and update preference"},{"id":"WEB-R017-X05","title":"Timeout, offline and server rejection"},{"id":"WEB-R022-C01","title":"Render tab, controls and table alignment"},{"id":"WEB-R022-C03","title":"Reload, empty/error state and retry"},{"id":"WEB-R022-X04","title":"Stale state and concurrent actions"},{"id":"WEB-R022-X06","title":"Long content and alternate interaction"}];
for(const {id,title} of cases){
if(process.env.ONLY&&!process.env.ONLY.split(",").includes(id))continue;
console.log("START",id,title);
const step=msg=>console.log("STEP",id,msg);
const ctx=await browser.newContext({hasTouch:true});
try{
let empty=false;
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await ctx.newPage();p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await ctx.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const order={id:25,orderNumber:"QA25",total:150,subtotal:120,tax:30,createdAt:new Date().toISOString(),status:"Confirmed",items:[{productName:"Tea ".repeat(28),quantity:2,unitPrice:60}]};
const payload=r.method()==="POST"?r.postDataJSON():{},op=payload.operation;
 if(op==="add")saved=[1];if(op==="remove")saved=[];
 if(path.endsWith("/addresses")&&op==="save")addr=[{...payload,id:"one"}];const results={account:{email:"buyer@example.com"},wishlist:{ids:saved},history:empty?[]:[order],tracking:order,wholesale:{quotes:[],account:empty?null:{company:"Example ".repeat(30),status:"Approved"}},support:{id:payload.id||"ticket",subject:"QA request",messages:[{id:"1",side:"Buyer",text:payload.text||"Question",at:new Date().toISOString()}],status:"Open",revision:1},addresses:addr,webhooks:{topics:["order.created"],configured:true,allowedOrigins:["https://qa.example"],subscriptions:empty?[]:[{id:4,name:"Long webhook ".repeat(8),url:"https://qa.example/test",topics:["order.created"],enabled:true}],stats:{},deliveries:[],attempts:[]},"ai-shopper":{ids:empty?[]:[1]},"system-health":empty?{}:{environment:"qa",live:{status:"ok"},history:{incidents:1,recoveries:1}},"subscription-renewal":{available:true,providers:[{id:"example",name:"Sandbox",adapterId:"safepay"}],plans:[{name:"Launch",fee:1000,days:30}],mappings:r.method()==="GET"?[]:[{providerId:"example",plan:"Launch",amount:100000,interval:"MONTH",providerPlanId:"plan_12345678"}]}};
 const key=path.split("/").pop();if(key==="wholesale"&&op==="catalog")results.wholesale={methods:[],total:1,minimumOrder:100,group:"Team",rows:[{productId:1,name:"Tea",stock:4,pack:1,minimum:1,tiers:[{quantity:1,price:450}]}]};if(key in results){requests.push(key);await new Promise(f=>setTimeout(f,80));return route.fulfill({json:results[key]})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
const zoom=await p.context().newCDPSession(p);const widths=async()=>{for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:840});await p.waitForTimeout(70);await p.emulateMedia({colorScheme:width%3?"dark":"light"});await zoom.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>document.activeElement!==null&&visualViewport.scale>=1.99));await zoom.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=2,width+" overflow "+delta)}await p.setViewportSize({width:1280,height:840})};

let addr=[],saved=[];const btn=name=>p.getByRole("button",{name,exact:true}).first(),go=async path=>{await p.goto(origin+"/"+path);await p.waitForTimeout(310)},body=()=>p.locator("body").innerText();
const code=id.slice(-3),name=({6:"wish",12:"signup",13:"orders",14:"tracking",15:"support",16:"wholesale",17:"cookie/a",22:"ai"})[+id.slice(5,8)];
const open=async()=>{await go(name);if(name==="support")await btn("Help").tap();if(name==="wholesale")await btn("Wholesale").tap();if(name==="ai")await p.locator("summary").tap();await p.waitForTimeout(170);assert.ok((await body()).length>4)};
if(name==="signup"&&["C03","X06"].includes(code)){
 for(empty of [true,false]){
 await open();await p.reload();await p.locator("input[type=email]").waitFor();
 await p.fill("input[type=email]","buyer@example.com");await p.fill("input[type=password]","abcDEF1234567");if(code==="C03"){await p.evaluate(()=>window.fault=true);await p.locator("form .cta").last().click();await p.getByText(/Identity service unavailable/).waitFor();await p.evaluate(()=>window.fault=false);step("signup rejection and retry")}
 await widths();await p.locator("form .cta").last().tap();await p.getByText(/Check your email/).waitFor();assert.ok(await p.evaluate(()=>window.verified));
 await p.fill("input[type=password]","abcDEF1234567");await p.locator("form .cta").last().press("Enter");await btn("Sign out").waitFor();await btn("Sign out").tap();step("empty="+empty+" register, simulated email verification, login and logout")
 }
}else if(["C01","X06"].includes(code)){
for(empty of [true,false]){
 await open();step("render "+name+" empty="+empty);
 if(name==="signup"){await p.fill("input[type=email]","buyer@example.com");await p.fill("input[type=password]","abcDEF1234567");assert.ok(await p.locator("form").last().evaluate(f=>f.checkValidity()))}
 if(name==="orders"){if(empty)assert.match(await body(),/No orders/);else await btn("View order details").tap()}
 if(name==="tracking"){await btn("Track order").tap();await p.getByText(/Order #QA25/).waitFor()}
 if(name==="support")await p.getByLabel("Subject",{exact:true}).fill("Support ".repeat(14));
 if(name==="ai"){await p.fill("textarea","Tea ".repeat(75));await p.check("input[type=checkbox]");await btn("Find products").press("Enter");await p.getByText("Suggested products").waitFor()}
 if(name==="wholesale"&&!empty){await btn("Search").tap();await p.getByText(/450/).first().waitFor()}
 await widths();step("320/360/390/768/1280/1920 keyboard themes touch 200% no overflow");
}
}else if(code==="T03"&&name==="signup"){
 await go("menu");await btn("Sign In").tap();await btn("My Account").tap();await btn("My Orders").waitFor();await btn("Track Order").waitFor();await btn("Sign Out").tap();await btn("Sign In").waitFor();step("guest, authenticated menu and sign-out");
}else if(name==="cookie/a"){
 await open();if(code==="X05"){await p.evaluate(()=>Storage.prototype.setItem=()=>{throw Error("storage denied")});await btn("Essential only").tap();await p.reload();await btn("Essential only").waitFor();step("storage refused and restored")}
 await btn("Essential only").tap();await p.reload();await btn("Cookie settings").press("Enter");await btn("Allow analytics").tap();await p.reload();await btn("Cookie settings").waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem("buildzy.consent."+location.origin+".a")),"allow");await go("cookie/b");await btn("Essential only").waitFor();step("choice updated and isolated");
}else if(code==="T02"){
 await go("addresses");for(const [i,v] of ["Home","Name","03001234567","Karachi","Street 1"].entries())await p.locator("form input").nth(i).fill(v);await btn("Save address").click();await p.getByText("Home",{exact:true}).first().waitFor();await p.reload();await btn("Edit").click();await p.locator("form input").last().fill("Changed street");await btn("Save address").click();await p.getByText(/Changed street/).waitFor();await btn("Sign out").tap();assert.ok(!(await body()).includes("Changed street"));step("save, reload, edit, sign out");
}else if(code==="X04"){
 await open();await p.fill("textarea","Tea");await p.check("input[type=checkbox]");await btn("Find products").tap();await p.getByText("Suggested products").waitFor();const b=await ctx.newPage();await b.goto(origin+"/ai");await b.locator("summary").tap();empty=true;await b.fill("textarea","Tea");await b.check("input[type=checkbox]");await b.getByText("Find products").click();await b.getByText(/No matching products/).waitFor();await p.fill("textarea","Other");assert.equal(await p.getByText("Suggested products").count(),0);await p.check("input[type=checkbox]");await btn("Find products").evaluate(b=>{b.click();b.click()});await p.getByText(/No matching products/).waitFor();step("stale suggestions cleared on new query, unavailable result");
}else if(name==="signup"){
 await open();await p.reload();await p.fill("input[type=email]","bad");assert.ok(!await p.locator("form").last().evaluate(f=>f.checkValidity()));await p.fill("input[type=email]","buyer@example.com");await p.fill("input[type=password]","abcDEF1234567");assert.ok(await p.locator("form").last().evaluate(f=>f.checkValidity()));step("local rejection and retry");
}else{
 if(code==="C03"){empty=true;await open();await p.reload();await p.waitForTimeout(340);empty=false;step("empty, reload")}
 for(const fault of code==="C03"?[503]:[1,409,429,503]){
 const code=fault;
 if(name==="orders"||name==="tracking"){
 const n=hits;bad=code;await open();if(name==="tracking")await btn("Track order").tap();await p.waitForTimeout(260);assert.ok(hits>n);assert.ok(!(await body()).includes("QA25"));bad=0;await open();if(name==="tracking"){await btn("Track order").tap();await p.getByText(/Order #QA25/).waitFor()}else await btn("View order details").waitFor()
 }else{
 await go(name);let action;if(name==="support"){await btn("Help").click();await p.getByLabel("Name",{exact:true}).first().fill("Buyer");await p.getByLabel("Subject",{exact:true}).fill("QA request");await p.locator("textarea").first().fill("Question");action=()=>btn("Submit ticket").click()}
 if(name==="wholesale"){await btn("Wholesale").click();action=()=>btn("Search").click();await btn("Search").waitFor()}
 if(name==="wish"){saved=[];action=()=>btn("Save").click()}
 if(name==="ai"){await p.locator("summary").click();await p.fill("textarea","Tea");action=async()=>{await p.check("input[type=checkbox]");await btn("Find products").click()}}
 const n=hits;bad=code;await action();await p.waitForTimeout(330);assert.ok(hits>n);bad=0;await action();await p.waitForTimeout(300);
 if(name==="wish"){await btn("Saved").waitFor();await p.reload();await btn("Saved").click();await btn("Save").waitFor()}
 if(name==="wholesale")await p.getByText(/450/).first().waitFor();
 if(name==="support"){await p.getByLabel("Reply",{exact:true}).fill("More help");bad=code;await btn("Send reply").click();await p.waitForTimeout(280);bad=0;await btn("Send reply").click();await p.getByText("More help",{exact:true}).waitFor()}
 if(name==="ai"){await p.getByText("Suggested products").waitFor();await p.fill("textarea","Other");assert.equal(await p.getByText("Suggested products").count(),0);assert.ok(await btn("Find products").isDisabled())}

 }step("recovered "+fault);
 }
}
assert.deepEqual(errors,[]);step("DOM "+await p.locator("body").innerText().then(x=>x.replace(/\s+/g," ").slice(0,84))+" requests "+requests.slice(-4).join(","));console.log("PASS",id)
}catch(e){console.log("FAIL",id,e.message.slice(0,198).replace(/\s+/g," "),e.stack?.split("\n").find(x=>x.includes(".mjs:")));failures++}finally{await ctx.close()}
}
await browser.close();process.exitCode=failures?1:0;