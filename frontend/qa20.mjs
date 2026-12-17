import {staff} from "../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {CanvasBlock,CanvasProductCard} from "./src/CanvasSurface";import {cleanCanvasBlock,cleanCanvasCard,cleanCanvasHeader,cleanCanvasHeaderMenu,removeCanvasControl} from "../checkout-service/buildzyCanvas.mjs";import "./src/buildzyCanvas.css";import Customer from "./src/CustomerAccount";import W from "./src/WholesaleStore";import S from "./src/StoreSupport";import AI from "./src/ShoppingAssistant";import H from "./src/SystemHealth";import Web from "./src/WebhookManagement";import Rec from "./src/RecurringGatewayConfig";import {ConsentBanner} from "./src/AdvancedStore";
function Panel(){const buyer={email:"buyer@example.com",token:"fixture"},[account,A]=React.useState(["orders","addresses"].includes(m[1])?buyer:null),path="/stores/qa02-alpha";
switch(m[1]){
case "canvas":{
const images=[1,2,3].map(i=>({url:"https://images.example/"+i+".png",alt:"Slide "+i})),story=cleanCanvasBlock({id:"story",type:"image",label:"Story",text:"چائے 茶 ".repeat(200),image:images[0].url,composition:m[2]});
const header=cleanCanvasHeader({desktop:m[2]==="cover"?"center":m[2],background:"#eeeeee",color:"#eeeeee"}),items=[1,2,3].map(i=>({id:"item-"+i,label:"Menu ".repeat(18),href:"#catalog"})),menu=cleanCanvasHeaderMenu({items}),after=cleanCanvasHeaderMenu({items:items.slice(1)});
const config=cleanCanvasCard({hover:"flip",backImageMode:"alternate",action:"both",desktopColumns:1,mobileColumns:1});
const copy=structuredClone(story);copy.id="copy";copy.label="Own copy";
const blocks=removeCanvasControl([story,{id:"extra"},copy],"extra");
window.audit={header,menu,after,blocks,cols:[1,2,4,6].map(desktopColumns=>cleanCanvasCard({desktopColumns}).desktopColumns)};
return <main className="wrap"><CanvasBlock block={cleanCanvasBlock({id:"hero",type:"hero",label:"Tea hero",action:"Shop now",href:"#catalog",layout:"slider",images,fit:"cover",composition:"left"})}/>{blocks.map(b=><CanvasBlock key={b.id} block={b}/>)}<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,240px),1fr))",gap:12}}>{[1,2,3].map(id=><CanvasProductCard key={id} product={{id,name:"Tea "+id,imageUrl:images[0].url,gallery:[images[1].url],variants:[],stock:4,salePrice:100}} config={config} price="PKR 100" url={"/product/"+id} add={<button>Add</button>} variantControl={<select><option>{"Long variant ".repeat(8)}</option></select>}/>)}</div></main>}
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
for(const empty of [false]){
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
for(const pos of ["left","right","cover"])await check("Canvas "+pos,async()=>{
 await go("canvas/"+pos);const a=await p.evaluate(()=>window.audit);assert.deepEqual(a.cols,[1,2,4,6]);assert.equal(a.menu.items.length,3);assert.equal(a.after.items.length,2);assert.equal(a.menu.items[0].label.length<=48,true);assert.deepEqual(a.blocks.map(x=>x.label),["Story","Own copy"]);assert.equal(a.blocks[0].composition,pos);assert.equal(a.header.desktop,pos==='cover'?'center':pos);
 const hero=p.locator(".bzCanvasHeroFront img").first();for(const i of [1,2,3]){assert.ok((await hero.getAttribute("src")).endsWith(i+".png"));await btn("Next image").tap()}await btn("Previous image").click();assert.match(await hero.getAttribute("src"),/3.png/);
 assert.equal(await p.locator(".bzCanvasSectionComposition").first().getAttribute("data-composition"),pos);
 await widths();
});
await check("Cards rapid flip and touch",async()=>{
 await go("canvas/left");const cards=p.locator("article.bzCanvasProduct");assert.equal(await cards.count(),3);
 for(const i of [0,1,2,0]){await cards.nth(i).hover({position:{x:8,y:10}});await p.waitForTimeout(55);assert.equal(await cards.nth(i).getAttribute("data-back"),"true");assert.equal(await p.locator("article.bzCanvasProduct[data-back=true]").count(),1)}
 await p.mouse.move(1,1);await p.setViewportSize({width:390,height:760});await cards.nth(1).tap({position:{x:12,y:12}});assert.equal(await cards.nth(1).getAttribute("data-back"),"true");await p.setViewportSize({width:1280,height:800});
});
await check("Storage disabled consent and retry",async()=>{await go("cookie/c");await p.evaluate(()=>Storage.prototype.setItem=()=>{throw new Error("Offline")});await btn("Essential only").tap();await btn("Cookie settings").waitFor();await p.reload();await btn("Essential only").tap();await p.reload();await btn("Cookie settings").waitFor()});
await p.close()}await browser.close();process.exitCode=failures?1:0;