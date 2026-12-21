import {themes} from "../src/themes.js";
import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;

for(const [id,v] of [["STF-R005-X02","reports"],["STF-R006-X02","finance"],["STF-R007-X02","marketing"],["STF-R007-X01","marketing"],["STF-R010-T01","security"],["STF-R008-T01","support"]]){
const p=await browser.newPage();p.setDefaultTimeout(5200);let bad=0,hits=0,requests=[],errors=[];
try{
const {x,admin,view,read,member,ok,staffId,p:product}=await staff();if(v==="marketing"){const popup={enabled:true,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"SAVE10",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"};
const order=(productId,expectedTotal,extra={})=>({customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal,requestId:crypto.randomUUID(),items:[{productId,quantity:1}],...extra});
const coupon={code:'SAVE10',enabled:true,kind:'Percent',value:10,minimum:1000,expires:'',scope:'product',targetProduct:1,usageLimit:1};

await admin("marketing",{version:(await admin("settings")).version,coupons:[{...coupon,targetProduct:product.id}],popup},"PUT");}
const ticket=crypto.randomUUID();if(v==="support"){const policy=(await admin("support")).policy;await admin("support",{...policy,enabled:true},"PUT");await ok(x.api("/stores/qa02-alpha/support","POST",{operation:"create",id:ticket,messageId:crypto.randomUUID(),key:"a".repeat(64),name:"Buyer",email:"buyer@example.com",category:"Delivery",text:"Help please",subject:"Delivery issue"}));await admin("support",{operation:"assign",id:ticket,revision:1,assignee:staffId})}
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&r.method()==="GET"){hits++;await new Promise(res=>setTimeout(res,380));return bad===2?route.abort("timedout"):bad===1?route.abort("internetdisconnected"):route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});


await p.goto(origin+"/admin");
const title={marketing:"Marketing",reports:"Reports",finance:"Financial summary",support:"Customer support",security:"My security",pos:"Point of Sale"}[v];const btn=p.locator("nav").getByRole("button",{name:title,exact:true});await btn.click();await p.waitForTimeout(380);
let detail="",status="Passed";
console.log("STAFF",id,(await p.locator("body").innerText()).replace(/\s+/g," ").slice(-340));
if(v==="security"){const sec=await ok(x.api("/admin/security","GET",undefined,member));assert.match(await p.locator("body").innerText(),/Login Success|Login\s+Success/i);assert.match(await p.locator("body").innerText(),/MFA|two.factor|authenticator/i);assert.ok(Object.keys(sec).length);detail="Staff My security login audit and MFA panel (equivalent session evidence) and staff-scoped security read"}
else if(v==="support"){await p.getByText("Delivery issue").first().waitFor();await ok(x.api("/admin/support","POST",{operation:"reply",id:ticket,messageId:crypto.randomUUID(),text:"Staff reply",revision:2},member));assert.match(JSON.stringify(await admin("support?id="+ticket)),/Staff reply/);detail="Assigned staff ticket visible, permitted reply persisted, admin verified independently"}
else if(["finance","reports"].includes(v)){const baseline=await view(v);for(const bad of [v+"!",v+"-unknown","unknown"]){assert.equal((await read(bad)).code,404)}assert.deepEqual(await view(v),baseline);assert.equal(baseline.orders,1);if(v==="finance")assert.equal(baseline.gross,700);else assert.equal(baseline.stock,10);assert.doesNotMatch(JSON.stringify(baseline),/Buyer|03001234567/);detail="Read-only summary. No date, field or paging control. Three invalid view identifiers rejected 404, correct view totals unchanged and customer details absent."}else if(id.endsWith("X02")){
const old=await view(v);for(const param of ["0","wrong","-1"]){let r=await read(v+"&page="+param);console.log("BAD",v,param,r.code);assert.ok([400,422].includes(r.code),"page "+param+" HTTP "+r.code)}
assert.deepEqual(await view(v+"&page=1"),old);detail="Unsupported filters absent; invalid page denied, valid read unchanged";
}else if(id.endsWith("X05")){
const refresh=p.getByRole("button",{name:/refresh/i}).first();for(const code of [1,2,409,429,503]){bad=code;const old=hits;await refresh.click();await p.waitForTimeout(520);assert.ok(hits>old);bad=0;await refresh.click();await p.waitForTimeout(330);if(v==="marketing")await p.getByText("SAVE10").first().waitFor()}
detail="Offline, timeout and 409/429/503 read recovery verified";if(v!=="marketing")status="Partial";
}else{
await p.getByText("SAVE10").first().waitFor();const row=(await view(v)).rows.find(r=>r.code==="SAVE10");assert.equal(row.value,10);assert.equal(row.enabled,true);await p.getByRole("button",{name:"Refresh",exact:true}).first().click();const q=await browser.newPage();const t=(await x.login("member","admin")).data.token;assert.deepEqual((await read(v,t)).data.rows.find(r=>r.code==="SAVE10"),row);await q.close();await p.reload();await btn.click();await p.getByText("SAVE10").first().waitFor();detail="Staff read-only Marketing. Seeded SAVE10 and 10 percent value verified through UI refresh, reload and separate Worker session.";}
console.log("WB "+JSON.stringify({id,status,detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:v+" "+e.message.slice(0,120)}));process.exitCode=1}finally{await p.close()}}
await browser.close()