import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)
for(const id of ["STF-R008-X03","STF-R009-X03","STF-R010-X03"]){let pages=[]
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


if(n===8){
const path="/admin/support",policy=(await admin("support")).policy;await admin("support",{...policy,enabled:true},"PUT")
const ticket=crypto.randomUUID(),input={operation:"create",id:ticket,messageId:crypto.randomUUID(),key:"a".repeat(64),name:"Buyer",email:"buyer@example.com",category:"Delivery",text:"Help please",subject:"Delivery issue"}
await open(member,"Customer support")
await ok(x.api("/stores/qa02-alpha/support","POST",input))
const get=async()=> (await ok(x.api(path+"?id="+ticket,"GET",undefined,member))).detail
const change=async patch=>x.api(path,"POST",{operation:"reply",id:ticket,messageId:crypto.randomUUID(),revision:(await get()).revision,...patch},member)
assert.equal((await get()).messages.length,1)
for(const len of [0,1,1999,2000,2001]){const r=await change({text:"a".repeat(len)});console.log(id,len,r.code);assert.equal(r.code===200,len>=1&&len<=2000)}
assert.equal((await get()).messages.length,4);await forbid(change({operation:"status",status:"Invalid"}));await ok(change({operation:"status",status:"Resolved"}));assert.equal((await get()).status,"Resolved")
detail="Empty desk, one ticket, 4 messages. Text 0/2001 rejected, 1/1999/2000 accepted. Invalid transition blocked, Resolved persisted."
}else if(n===9){
const regs=Array.from({length:21},(_,i)=>({id:crypto.randomUUID(),name:"Shop "+i,warehouseId:"main",enabled:true}))
const save=async(num,enabled=true)=>x.api("/admin/pos","PUT",{...(await admin("pos")).settings,enabled,taxRate:0,maxDiscount:10,registers:regs.slice(0,num),confirm:true},owner)
assert.equal((await admin("pos")).settings.registers.length,0)
for(const size of [1,19,20,21]){const r=await save(size);console.log(id,size,r.code);assert.equal(r.code===200,size<=20);assert.equal((await admin("pos")).settings.registers.length,Math.min(size,20))}
await forbid(save(1,"invalid"));await open(member,"Point of Sale")
const call=b=>x.api("/admin/pos","POST",{requestId:crypto.randomUUID(),...b},member)
const shiftId=(await ok(call({operation:"open",registerId:regs[0].id,opening:1000}))).id
for(const quantity of [-1,0,1,9,10,11]){const r=await call({operation:"quote",shiftId,items:[{productId:p.id,quantity}],discount:0});console.log(id,quantity,r.code);assert.equal(r.code===200,quantity>=1&&quantity<=10)}
assert.equal(await stock(),10)
detail="POS registers 0/1/19/20, 21st and invalid enabled status rejected. Staff quotes for 1/9/10 allowed, -1/0/11 refused. Stock unchanged."
}else{
const sec=(b)=>x.api("/admin/security",b?"POST":"GET",b,member),devices=async()=>(await ok(sec())).devices
assert.equal((await devices()).length,0)
const {session_version}=await x.db.prepare("SELECT session_version FROM auth_sessions WHERE session_version LIKE ?").bind("staff:"+staffId+":%").first()
for(const ch of ["a","b"]){await x.db.prepare("INSERT INTO portal_trusted_device VALUES (?,?,?,?,?,?,?)").bind(ch.repeat(64),"admin:1:staff:"+staffId,0,session_version,Date.now(),Date.now()+600000,"Isolated "+ch).run();assert.equal((await devices()).length,ch==="a"?1:2)}
await open(member,"My security")
for(const size of [63,65,64]){const r=await sec({action:"revokeDevice",id:"a".repeat(size)});console.log(id,size,r.code);assert.equal(r.code===200,size===64)}
const left=await devices();assert.equal(left.length,1);assert.equal(left[0].id,"b".repeat(64))
detail="Synthetic staff device count 0/1/2, IDs 63/65 denied and 64 accepted. Only targeted trusted device removed."
}
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,165)}));process.exitCode=1}finally{for(const pg of pages)await pg.close()}}
await browser.close()