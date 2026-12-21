import {themes} from "../src/themes.js";
import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;

for(const v of ['support','pos']){const id=v==="support"?"STF-R008-X05":"STF-R009-X05";
try{for(const fault of [1,2,409,429,503]){

const p=await browser.newPage();p.setDefaultTimeout(5200);let bad=0,hits=0,requests=[],errors=[];
try{
const {x,admin,view,read,member,ok,staffId,p:product}=await staff();if(v==="marketing"){const popup={enabled:true,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"SAVE10",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"};
const order=(productId,expectedTotal,extra={})=>({customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal,requestId:crypto.randomUUID(),items:[{productId,quantity:1}],...extra});
const coupon={code:'SAVE10',enabled:true,kind:'Percent',value:10,minimum:1000,expires:'',scope:'product',targetProduct:1,usageLimit:1};

await admin("marketing",{version:(await admin("settings")).version,coupons:[{...coupon,targetProduct:product.id}],popup},"PUT");}
const ticket=crypto.randomUUID();if(v==="support"){const policy=(await admin("support")).policy;await admin("support",{...policy,enabled:true},"PUT");await ok(x.api("/stores/qa02-alpha/support","POST",{operation:"create",id:ticket,messageId:crypto.randomUUID(),key:"a".repeat(64),name:"Buyer",email:"buyer@example.com",category:"Delivery",text:"Help please",subject:"Delivery issue"}));await admin("support",{operation:"assign",id:ticket,revision:1,assignee:staffId})}
let data,operation=v==="support"?"reply":"sale";if(v==="pos"){const cfg=(await admin("pos")).settings,registerId=crypto.randomUUID();
 await admin("pos",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id:registerId,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},"PUT");
 const call=b=>ok(x.api("/admin/pos","POST",{requestId:crypto.randomUUID(),...b},member));
 const shiftId=(await call({operation:"open",registerId,opening:1000})).id,items=[{productId:product.id,quantity:1}],q=await call({operation:"quote",shiftId,items,discount:0});
 const b={operation:"sale",shiftId,requestId:crypto.randomUUID(),items,discount:0,expectedTotal:q.total/100,quoteKey:q.quoteKey,policyRevision:q.policyRevision,tenders:[{method:"Cash",amount:q.total/100,received:q.total/100}],confirm:true};data=b}else data={operation,id:ticket,messageId:crypto.randomUUID(),text:"Message after retry",revision:2};
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&r.method()==="POST"&&r.postDataJSON()?.operation===operation){hits++;await new Promise(res=>setTimeout(res,380));return bad===2?route.abort("timedout"):bad===1?route.abort("internetdisconnected"):route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});


await p.goto(origin+"/admin");
const title={marketing:"Marketing",reports:"Reports",finance:"Financial summary",support:"Customer support",security:"My security",pos:"Point of Sale"}[v];const btn=p.locator("nav").getByRole("button",{name:title,exact:true});await btn.click();await p.waitForTimeout(380);

const call=()=>p.evaluate(async({v,data})=>{try{const r=await fetch('/api/admin/'+v,{method:'POST',headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});return {code:r.status,data:await r.json()}}catch{return {code:0}}},{v,data});
bad=fault;const before=await admin("orders");const z=await call();assert.equal(z.code,fault<3?0:fault);assert.equal(hits,1);assert.deepEqual(await admin("orders"),before);bad=0;const q=await call();assert.ok(q.code<300&&q.code>=200,"retry "+q.code+" "+q.data?.message);if(v==="support"){const check=await admin("support?id="+ticket);assert.equal((JSON.stringify(check).match(/Message after retry/g)||[]).length,1)}else{assert.equal((await call()).data.id,q.data.id);assert.equal((await admin("orders")).length,before.length+1)}console.log("FAULT",v,fault)
}finally{await p.close()}}
console.log("WB "+JSON.stringify({id,status:"Passed",detail:"Assigned staff workspace, browser transport and Worker. Delayed offline, timeout, 409, 429, 503. Explicit retry produced one persisted "+(v==="support"?"reply":"sale and same receipt on replay")+". No real delivery."}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,124)}));process.exitCode=1}}
await browser.close()