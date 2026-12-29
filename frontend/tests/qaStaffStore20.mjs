import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const empty of [false,true]){
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&r.method()==="GET"){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
const check=async(name,fn)=>{try{await fn();assert.deepEqual(errors,[]);console.log("OK",name,empty)}catch(e){console.log("FAIL",name,empty,e.message.slice(0,134),errors.slice(-1),requests.slice(-2));failures++}errors=[];bad=0};
const widths=async()=>{for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:840});await p.waitForTimeout(70);await p.keyboard.press("Tab");const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=2,width+" overflow "+delta)}await p.setViewportSize({width:1280,height:840})};
await p.goto(origin+"/admin");await p.waitForTimeout(300);
for(const tab of ["Catalog","Inventory","Orders","Customers","Reports","Financial summary","Marketing","Customer support","Point of Sale","My security"])await check(tab,async()=>{
 const btn=p.locator("nav").getByRole("button",{name:tab,exact:true});await btn.click();await p.waitForTimeout(250);assert.equal(await btn.getAttribute("aria-pressed"),"true");await widths();
 const refresh=p.getByRole("button",{name:"Refresh",exact:true}).first();
 if(!empty&&await refresh.isVisible()){for(const n of [1,409,429,500,503,403,401]){bad=n;let start=hits;await refresh.click();await p.waitForTimeout(180);assert.ok(hits>start)}bad=0;await refresh.click();await p.waitForTimeout(230)}
});
for(const path of ["/",root,root+"/products/1","/store/qa02-beta","/store/unknown"])await check(path,async()=>{await p.goto(origin+path);await p.waitForTimeout(700);let body=await p.locator("body").innerText();console.log("PAGE",path,body.slice(0,126).replaceAll("\n"," "),await p.locator("button:visible").evaluateAll(bs=>bs.map(x=>x.title||x.getAttribute("aria-label")||x.textContent).slice(0,18).join("/")));assert.ok(body.trim().length);await widths()});
if(!empty){
const btn=name=>p.getByRole("button",{name}).first();
await check("Search filters",async()=>{await p.goto(origin+root);const search=p.getByRole("searchbox").first();await search.fill("absent-xyz");await p.waitForTimeout(500);assert.equal(await btn(/Add Tea/).count(),0);await search.fill("tea");await btn(/Add Tea/).waitFor();await search.clear()});
await check("Bag and checkout",async()=>{await p.goto(origin+root+"/products/1");await btn(/Add to bag/).click();await p.waitForTimeout(500);console.log("BAG", (await p.locator("body").innerText()).slice(-425).replaceAll("\n"," "));if(!await btn(/Increase quantity/).isVisible())await btn(/Bag \(1\)/).click();await btn(/Increase quantity/).click();await btn(/Decrease quantity/).click();await widths();await btn(/checkout/i).click();await p.waitForTimeout(500);console.log("CHECKOUT",(await p.locator("body").innerText()).slice(-410).replaceAll("\n"," "));await widths()});
for(const n of [1,401,403,404,409,429,500,503])await check("recover "+n,async()=>{bad=n;let start=hits;await p.goto(origin+root);await p.waitForTimeout(400);assert.ok(hits>start);bad=0;await p.reload();await btn(/Add Tea/).waitFor()})
}
await p.close()}
await browser.close();process.exitCode=failures?1:0;