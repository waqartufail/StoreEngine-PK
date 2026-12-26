import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)
for(const id of ["E2E-R017-X03"]){
let pages=[]
let detail=""
try{
const {x,ok,member,admin,role,roleId,staffId,view,read,send,p,o,owner}=await staff()
const fresh=async()=> (await ok(x.login("member"))).token
const other=(await ok(x.login("b"))).token
const forbid=async res=>{const r=await res;assert.ok([400,401,403,404,409,422].includes(r.code),"expected denial "+r.code);return r}
const stock=async()=>(await admin("products"))[0].stock
const n=Number(id.slice(5,8)),k=id.slice(-3)

async function open(member,tab){
let p;p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.hostname==="images.example")return route.fulfill({contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")});if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&(path.endsWith("qa02-alpha")||path==="/api/stores")){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);if(path.endsWith("qa02-alpha")&&out.code===200){await new Promise(f=>setTimeout(f,20));}requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
pages.push(p);await p.goto(origin+"/admin");await p.getByRole("navigation").first().getByRole("button",{name:tab,exact:true}).click();await p.waitForTimeout(500);assert.deepEqual(errors,[]);return {p,requests}
}
if(n===17){
const {p:page,requests}=await open(member,"Orders")
assert.ok(requests.includes("/api/admin/staff-workspace 200"));const before=await admin("orders");assert.equal(before.length,1)
const change={action:"SaveRole",roleId,name:"Team",permissions:["catalog.read"]}
const menu=page.locator("nav.actions")
if(k==="C01"){for(const width of [360,768,1280,1920])for(const colorScheme of ["light","dark"]){await page.setViewportSize({width,height:910});await page.emulateMedia({colorScheme});await menu.getByText("Orders",{exact:true}).focus();await page.keyboard.press("Tab");assert.ok(await page.evaluate(()=>document.activeElement!==document.body&&document.documentElement.scrollWidth<=innerWidth+2))}}
if(k==="C03"){await page.route("**/api/admin/staff-workspace?*",r=>r.fulfill({status:503,json:{message:"Retry read"}}),{times:1});await page.reload();await page.getByText(/Retry read/).first().waitFor();await page.reload();await menu.getByText("Orders",{exact:true}).click();await page.waitForTimeout(440)}
if(k==="X03"){for(const length of [0,1,59,60,61]){const r=await x.api("/admin/staff-access","PUT",{action:"SaveRole",name:"Q".repeat(length),permissions:["catalog.read"],confirm:true,revision:(await admin("staff-access")).revision},owner);console.log(id,length,r.code);assert.equal(r.code===200,length>=1&&length<=60)}
await raceTransaction(x.db,true,d=>{const roles=d.stores.find(z=>z.id===1).staffAccess.roles;while(roles.length<28)roles.push({id:crypto.randomUUID(),epoch:crypto.randomUUID(),name:"Seed "+roles.length,permissions:["catalog.read"]})},{id:1})
for(let count=(await admin("staff-access")).roles.length;count<30;count++){const now=await role({action:"SaveRole",name:"Group "+count,permissions:["orders.read"]});assert.equal(now.roles.length,count+1);console.log(id,count+1)}
await forbid(roleRaw());function roleRaw(){return admin("staff-access").then(cfg=>x.api("/admin/staff-access","PUT",{revision:cfg.revision,confirm:true,action:"SaveRole",name:"Over 30",permissions:["catalog.read"]},owner))}}
const cfg=await admin("staff-access"),update=(patch,t=owner)=>x.api("/admin/staff-access","PUT",{...change,confirm:true,revision:cfg.revision,...patch},t)
await forbid(update({roleId:"unknown"}));await forbid(update({permissions:["unknown"]}));await forbid(update({},other));await forbid(update({},member));assert.equal((await admin("staff-access")).revision,cfg.revision)
const otherSession=await fresh();await ok(read("orders",otherSession))
if(k==="X05"){
const editor=await open(member,"Orders");await editor.p.route("**/api/admin/staff-access",async r=>{const z=await x.api("/admin/staff-access","PUT",r.request().postDataJSON(),owner);return r.fulfill({status:z.code,json:z.data})})
const attempt=()=>editor.p.evaluate(async body=>{try{return (await fetch("/api/admin/staff-access",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})).status}catch{return 0}},{...change,confirm:true,revision:cfg.revision})
for(const status of ["timedout","internetdisconnected",409,429,503]){await editor.p.route("**/api/admin/staff-access",async r=>{await editor.p.waitForTimeout(420);return typeof status==="number"?r.fulfill({status,json:{message:"Rejected"}}):r.abort(status)},{times:1});assert.equal(await attempt(),typeof status==="number"?status:0);assert.equal((await admin("staff-access")).revision,cfg.revision);await ok(read("orders",member))}
assert.equal(await attempt(),200)
}else await ok(update({}));await forbid(update({}));await forbid(update({}));await menu.getByText("Reports",{exact:true}).click();await page.waitForTimeout(480);assert.ok(requests.includes("/api/admin/staff-workspace 401"))
for(const t of [member,otherSession])assert.equal((await read("orders",t)).code,401)
const restricted=await fresh(),next=await open(restricted,"Catalog");assert.equal(await next.p.locator("nav.actions").getByText("Orders",{exact:true}).count(),0);assert.equal((await read("orders",restricted)).code,403);await ok(read("catalog",restricted));assert.deepEqual(await admin("orders"),before)
detail="Two active sessions lost access (401), restricted login hides Orders and receives 403. Foreign and staff edits, invalid permissions, unknown role and stale saves denied. Original order unchanged."+(k==="X03"?" Role names 0/1/59/60/61 and count 29/30/31.":" Delayed offline, timeout, 409/429/503 retained prior permissions. Retry committed once.")
}else if(n===8){
const path="/admin/support",policy=(await admin("support")).policy;await admin("support",{...policy,enabled:true},"PUT")
const ticket=crypto.randomUUID(),input={operation:"create",id:ticket,messageId:crypto.randomUUID(),key:"a".repeat(64),name:"Buyer",email:"buyer@example.com",category:"Delivery",text:"Help please",subject:"Delivery issue"}
await ok(x.api("/stores/qa02-alpha/support","POST",input))
const reply=(t,patch={})=>x.api(path,"POST",{operation:"reply",id:ticket,messageId:crypto.randomUUID(),text:"Staff reply",revision:1,...patch},t)
await forbid(reply(other));await forbid(reply(member,{id:crypto.randomUUID()}));await forbid(reply(member,{text:""}))
await open(member,"Customer support");const second=await fresh();await ok(reply(second));const check=await open(await fresh(),"Customer support");assert.ok(check.requests.includes("/api/admin/support 200"));assert.ok(JSON.stringify(await ok(x.api(path+"?id="+ticket,"GET",undefined,await fresh()))).split("Staff reply").length===2);for(let j=0;j<2;j++)await forbid(reply(member))
const after=await ok(x.api(path,"GET",undefined,member));assert.ok(JSON.stringify(after).includes(ticket));assert.ok(!JSON.stringify(await ok(x.api(path,"GET",undefined,other))).includes(ticket))
await forbid(x.api(path,"PUT",policy,member))
detail="Tenant B denied on tenant A ticket. Invalid ID and empty reply refused, staff session B replied once, two stale repeats refused. Staff policy write denied."
}else if(n===9){
const cfg=(await admin("pos")).settings,registerId=crypto.randomUUID()
await admin("pos",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id:registerId,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},"PUT")
const call=(b,t=member)=>x.api("/admin/pos","POST",{requestId:crypto.randomUUID(),...b},t)
const shiftId=(await ok(call({operation:"open",registerId,opening:1000}))).id,items=[{productId:p.id,quantity:1}],quote={operation:"quote",shiftId,items,discount:0}
await forbid(call({...quote,shiftId:crypto.randomUUID()}));await forbid(call({...quote,items:[]}));await forbid(call(quote,other))
const q=await ok(call(quote)),b={operation:"sale",shiftId,requestId:crypto.randomUUID(),items,discount:0,expectedTotal:q.total/100,quoteKey:q.quoteKey,policyRevision:q.policyRevision,tenders:[{method:"Cash",amount:q.total/100,received:q.total/100}],confirm:true}
await open(member,"Point of Sale");const sold=await ok(call(b,await fresh()));assert.ok(sold.id);for(let i=0;i<2;i++)assert.equal((await ok(call(b))).id,sold.id)
const check=await open(await fresh(),"Point of Sale");assert.ok(check.requests.includes("/api/admin/pos 200"));assert.equal(await stock(),9);assert.equal((await admin("orders")).length,2);await forbid(x.api("/admin/pos","PUT",cfg,member))
detail="Staff POS shift, invalid quote and foreign shift rejection. Sale from session B plus two retries returned the same receipt ID, one order and stock 10 to 9. Settings restricted."
}else{
const q=await open(member,"My security");assert.ok(q.requests.includes("/api/admin/security 200"));const path="/admin/security";await forbid(x.api("/admin/staff-access","PUT",{action:"Revoke",staffId,confirm:true,revision:(await admin("staff-access")).revision},other));await ok(x.api(path,"GET",undefined,member));await forbid(x.api(path));await forbid(x.api("/admin/staff-access","GET",undefined,member))
await role({action:"Revoke",staffId});await forbid(x.api(path,"GET",undefined,member));await ok(x.api(path,"GET",undefined,other))
detail="Staff security available before revocation and denied afterwards, other tenant independently retained security access."
}
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,165)}));process.exitCode=1}finally{for(const pg of pages)await pg.close()}}
await browser.close()