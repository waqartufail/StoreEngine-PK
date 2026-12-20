import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const [i,v,perm] of [[5,"reports","reports.read"],[6,"finance","finance.read"],]){
const id="STF-R00"+i+(i===4?"-X02":"-T02");try{
const {x,ok,member,view,read,send,admin,role,roleId}=await staff();const initial=await view(v),orders=await admin("orders"),products=await admin("products");
console.log(v,Object.keys(initial),Object.keys(initial.rows?.[0]||{}));
let detail="";
if(i===4){
const r=initial.rows[0];assert.ok(r.id);
for(const id of [undefined,"unknown-9999",{}]){const z=await send({action:"tags",id,tags:["qa"]});assert.ok([400,404,422].includes(z.code),"bad id HTTP "+z.code);assert.deepEqual(await view(v),initial)}
const z=await send({action:"tags",id:r.id,tags:["qa"]});assert.equal(z.code,200);assert.deepEqual((await view(v)).rows[0].tags,["qa"]);detail="Missing, unknown and object customer IDs rejected. Valid tag saved and re-read.";
}else if(i===2){
const r=initial.rows[0],row=r.rows[0],base={id:r.id,variantId:row.variantId,version:r.version};
for(const b of [{...base,action:"stock",stock:-1},{...base,action:"transfer",from:initial.locations[0].id,to:"unknown-warehouse",quantity:1}]){const z=await send(b);assert.ok([400,403,404,409,422].includes(z.code));assert.deepEqual(await view(v),initial)}
await role({action:"SaveRole",id:roleId,roleId,name:"Team",permissions:[perm]});let t=(await x.login("member","admin")).data.token;
const z=await x.api("/admin/staff-workspace","POST",{...base,action:"stock",stock:5},t);assert.equal(z.code,403);detail="Negative stock and invalid warehouse rejected, read-only staff adjustment denied; unchanged stock.";
}else{
await role({action:"SaveRole",id:roleId,roleId,name:"Team",permissions:[perm]});let t=(await x.login("member","admin")).data.token;
const allowed=await read(v,t);assert.equal(allowed.code,200);assert.ok(!/customerName|customerEmail|phone|iban|bankAccount|cardNumber|paymentToken/i.test(JSON.stringify(allowed.data)));
if(i===5)assert.equal((await read("finance",t)).code,403);
for(const path of ["/admin/orders","/admin/reports","/admin/products"]){const z=await x.api(path,"GET",undefined,t);assert.ok([401,403].includes(z.code),path+" HTTP "+z.code)}
const z=await x.api("/admin/staff-workspace","POST",{action:"export",view:v},t);assert.ok([400,403,404,422].includes(z.code),"export HTTP "+z.code);assert.deepEqual((await read(v,t)).data,allowed.data);
{
const p=await browser.newPage();try{
const member=t;let bad=0,hits=0,requests=[];p.setDefaultTimeout(6000);
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&r.method()==="GET"){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});

await p.goto(origin+"/admin");const name=i===5?"Reports":"Financial summary";await p.locator("nav").getByRole("button",{name,exact:true}).click();await p.waitForTimeout(420);assert.ok(requests.includes("/api/admin/staff-workspace 200"));assert.equal(await p.getByRole("button",{name:/export|download/i}).count(),0);assert.equal(await p.getByRole("link",{name:/export|download/i}).count(),0);if(i===5)assert.equal(await p.locator("nav").getByText("Financial summary").count(),0);
}finally{await p.close()}}
detail="No export links or buttons. Export action HTTP "+z.code+". Restricted "+v+" read permitted. "+(i===5?"Finance view denied. ":"")+"No buyer/bank fields, merchant datasets denied, export rejected, summary unchanged.";
}
assert.deepEqual(await admin("orders"),orders);assert.deepEqual(await admin("products"),products);
console.log("WB "+JSON.stringify({id,status:"Passed",detail:detail+" Products and orders unchanged."}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:v+" "+e.message.slice(0,115)}));process.exitCode=1}
}
await browser.close()