import {themes} from "../src/themes.js";
import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const [i,tab] of ["Catalog","Inventory","Orders","Customers","Reports","Financial summary","Marketing","Customer support","Point of Sale","My security"].entries())for(const kind of ["T01","X05"]){
if(i!==1||kind!=="X05")continue;const id="STF-R"+String(i+1).padStart(3,"0")+"-"+kind;let details=[];
try{
for(const empty of [false]){
const {x,p:product,member,admin,ok,view}=await staff(empty);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&r.method()==="POST"){hits++;await new Promise(res=>setTimeout(res,380));return bad===2?route.abort("timedout"):bad===1?route.abort("internetdisconnected"):route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});

try{
await p.goto(origin+"/admin");
const btn=p.locator("nav").getByRole("button",{name:tab,exact:true});
await btn.click();await p.waitForTimeout(200);assert.equal(await btn.getAttribute("aria-pressed"),"true");

const v=["catalog","inventory","orders","customers","reports","finance"][i],base=await view(v);
const refresh=p.getByRole("button",{name:"Refresh",exact:true}).first();
async function verify(){
const content=await p.locator("body").innerText();
assert.match(content,[/Tea Long/,/Main warehouse: (?:10|12)/,/Buyer/,/Buyer/,/orders: 1/,/gross: 700/][i]);
assert.doesNotMatch(content,/costPrice|gatewayPayment|accessHash|firebaseIdToken/);assert.ok(!JSON.stringify(await view(v)).includes('costPrice'))}
await verify();
if(kind==="T01"){
if(i===1){await p.getByRole('button',{name:'Adjust stock'}).first().click();const field=p.locator("input[name=stock]");assert.equal(await field.inputValue(),"10");await field.fill("12");await field.locator("xpath=ancestor::form").locator("button").click();await p.getByText("Saved.",{exact:true}).waitFor();assert.equal((await view(v)).rows[0].rows[0].stock,12)}
await p.reload();await btn.click();await p.waitForTimeout(400);await verify();details.push("Seeded UI and Worker API verified again after reload"+(i===1?" stock 10 to 12":""))
}else{
for(const code of [1,2,409,429,503]){
await p.getByRole("button",{name:"Adjust stock"}).first().click();let f=p.locator("input[name=stock]");await f.fill("12");const save=f.locator("xpath=ancestor::form").locator("button");bad=code;const old=hits;await save.click();await p.waitForTimeout(120);assert.ok(hits>old);assert.ok(await save.isDisabled());
await p.getByText(/Temporary request error|failed|timed out|network|connection|unavailable/i).first().waitFor();bad=0;assert.deepEqual(await view(v),base);await p.getByRole('button',{name:'Close',exact:true}).first().click();await refresh.click();await p.waitForTimeout(420);await verify();assert.deepEqual(await view(v),base);assert.doesNotMatch(await p.locator('body').innerText(),/Temporary request error/);details.push("recovered "+code)
}
await p.getByRole("button",{name:"Adjust stock"}).first().click();const field=p.locator("input[name=stock]");await field.fill("12");await field.press("Enter");await p.getByText("Saved.",{exact:true}).waitFor();assert.equal((await view(v)).rows[0].rows[0].stock,12);details.push("failed writes unchanged, successful stock retry to 12")
}
assert.deepEqual(errors,[]);
}finally{await p.close()}}
console.log("CASE "+JSON.stringify({id,status:"Passed",detail:tab+" "+details.join(", ")}))
}catch(e){console.log("CASE "+JSON.stringify({id,status:"Partial",detail:tab+" "+details.join(", ")+" "+e.message.slice(0,130)}));failures++}
}await browser.close();if(failures)process.exitCode=1