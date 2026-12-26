import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
import * as disk from "node:fs/promises";
const src=new URL("../../cloudflare/worker.mjs",import.meta.url),copy=new URL("isolatedWorker.mjs",src)
await disk.writeFile(copy,await disk.readFile(src,"utf8")+"\nexport {transaction as raceTransaction};\n")
const {raceTransaction}=await import(copy)
for(const id of ["STF-R004-X03","STF-R005-X03","STF-R006-X03","STF-R007-X03"]){let pages=[]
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

const screen=["customers","reports","finance","marketing"][n-4],tab=["Customers","Reports","Financial summary","Marketing"][n-4]
const inject=fn=>raceTransaction(x.db,true,d=>fn(d.stores.find(z=>z.id===1)),{id:1})
const sample=(await admin("orders"))[0]
for(const size of [0,1,49,50,51]){
await inject(store=>{const template=store.orders[0]||sample;store.orders=Array.from({length:size},(_,i)=>({...template,id:1000+i,phone:"0300"+String(1000000+i),customerName:"Test "+i,total:700,shipping:200,tax:0,refunds:[],status:"Pending"}));store.config.coupons=Array.from({length:size},(_,i)=>({code:"CODE"+i,enabled:true,kind:"Fixed",value:1,minimum:0}))})
const data=await view(screen)
if(n===4||n===7){
assert.equal(data.total,size);assert.equal(data.rows.length,Math.min(50,size));const more=await view(screen+"&page=2");assert.equal(more.rows.length,Math.max(size-50,0));assert.equal(new Set([...data.rows,...more.rows].map(r=>r.code||r.phone)).size,size);await forbid(read(screen+"&page=0"))
}else{assert.equal(data.orders,size);if(n===5){assert.equal(data.stock,10);assert.equal(data.statuses.Pending||0,size)}else{assert.equal(data.gross,size*700);assert.equal(data.shipping,size*200);assert.equal(data.tax,0);assert.equal(data.recordedRefunds,0)}}
console.log(id,screen,size,"OK")
if([0,1,51].includes(size)){const page=await open(member,tab);assert.ok(page.requests.includes("/api/admin/staff-workspace 200"))}
}
const row=(await view("orders")).rows[0],cmd={action:"status",id:row.id,revision:row.revision}
await forbid(send({...cmd,status:"Unknown"}));await ok(send({...cmd,status:"Confirmed"}))
const after=await view(screen);if(n===5)assert.equal(after.statuses.Confirmed,1);if(n===6)assert.equal(after.gross,35700)
detail=tab+" checked for 0/1/49/50/51 rows, unknown status rejected, Confirmed accepted. "+([4,7].includes(n)?"Page 0 rejected. Pages 1 and 2 have distinct entries across the 50-row boundary.":"Aggregate reconciled across the 50-row staff order page boundary.")
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,165)}));process.exitCode=1}finally{for(const pg of pages)await pg.close()}}
await browser.close()