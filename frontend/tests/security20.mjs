import {themes} from "../src/themes.js";
import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const [i,tab] of ["Catalog","Inventory","Orders","Customers","Reports","Financial summary","Marketing","Customer support","Point of Sale","My security"].entries())for(const kind of ["C03","X05"]){
if(i!==9)continue;const id="STF-R"+String(i+1).padStart(3,"0")+"-"+kind;let details=[];
try{
for(const empty of (kind==="X05"?[false]:[true,false])){
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(path==="/api/admin/security"&&r.method()!=="GET"){throw Error("Unexpected write")}if(path==="/api/admin/security"&&bad&&r.method()==="GET"){hits++;await new Promise(res=>setTimeout(res,400));return bad===2?route.abort('timedout'):bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});

try{
await p.goto(origin+"/admin");
const btn=p.locator("nav").getByRole("button",{name:tab,exact:true});
await btn.click();await p.waitForTimeout(200);assert.equal(await btn.getAttribute("aria-pressed"),"true");

const ready=p.getByRole("button",{name:"Set up authenticator",exact:true});
await ready.waitFor();
const other=p.locator("nav").getByRole("button",{name:"Catalog",exact:true});
const baseline=await ok(x.api("/admin/security","GET",undefined,member));
if(kind==="C03"){await p.reload();await btn.click();await ready.waitFor()}
for(const fault of kind==="C03"?[503]:[1,2,409,429,503]){
await other.click();await ready.waitFor({state:"hidden"});bad=fault;const before=hits;await btn.click();await p.waitForTimeout(90);assert.ok(!await ready.isVisible());await p.getByText(/Temporary request error|network|failed|timeout|connection|timed out|unavailable/i).first().waitFor({timeout:5500});
assert.ok(hits>before);assert.ok(!await ready.isVisible());bad=0;await other.click();await btn.click();await ready.waitFor();assert.ok(!await p.getByText("Temporary request error").count());assert.ok(requests.includes("/api/admin/security 200"));details.push("reopened My security after "+fault);
}
const after=await ok(x.api("/admin/security","GET",undefined,member));assert.equal(after.enabled,baseline.enabled);assert.equal(after.configured,baseline.configured);assert.deepEqual(errors,[]);
}finally{await p.close()}
}
console.log("CASE "+JSON.stringify({id,status:"Passed",detail:details.join(", ")+"; no MFA change, no write, MFA configuration and setup control restored"}))
}catch(e){console.log("CASE "+JSON.stringify({id,status:"Failed",detail:details.join(", ")+" "+e.message.slice(0,155)}));failures++}
}await browser.close();if(failures)process.exitCode=1