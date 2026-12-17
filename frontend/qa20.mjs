import {staff} from "../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const empty of [false]){
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.hostname==="images.example")return route.fulfill({contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")});if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&path.endsWith("qa02-alpha")){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);if(path.endsWith("qa02-alpha")&&out.code===200){await new Promise(f=>setTimeout(f,150));Object.assign(out.data.products[0],{imageUrl:img(1),description:"چائے ".repeat(110),gallery:[img(2),img(3)]});Object.assign(out.data.brand,override);if(out.data.brand.homepage)out.data.brand.homepage.advancedStore={...out.data.brand.homepage.advancedStore,discovery:{recent:true,quick:true},wishlist:{enabled:true}};if(many)out.data.products=Array.from({length:22},(_,i)=>({...out.data.products[0],id:i+1,name:"Item "+(i+1)}));if(variants)out.data.products[0].variants=[{id:"a",label:"Variant "+"A".repeat(98),stock:2,sku:"A"},{id:"b",label:"Unavailable",stock:0,sku:"B"}];if(remove)out.data.products=out.data.products.slice(1);if(region){const pk=out.data.marketRules?.[0]||{country:"PK",enabled:true};out.data.marketRules=[pk,{...pk,enabled:true,country:"AE",currency:"AED",rate:0}]}}requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
const check=async(name,fn)=>{try{await fn();assert.deepEqual(errors,[]);console.log("OK",name,empty)}catch(e){console.log("FAIL",name,empty,e.message.slice(0,134),errors.slice(-1),requests.slice(-2));failures++}errors=[];bad=0};
const widths=async()=>{for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:840});await p.waitForTimeout(70);await p.keyboard.press("Tab");const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=2,width+" overflow "+delta)}await p.setViewportSize({width:1280,height:840})};

const policy={kind:"policy",published:true,id:"privacy",label:"Privacy policy",title:"Privacy policy",body:"Privacy statement for store customers"};
const go=async url=>{await p.goto(origin+url);await p.waitForTimeout(610)};
let many=false,variants=false,remove=false,region=false;const btn=name=>p.getByRole("button",{name}).first(),img=n=>"https://images.example/"+n+".png",override={},body=()=>p.locator("body").innerText();
const publish=async (columns=2,entry="drawer",mode="one",links=[policy])=>{
 const s=await admin("settings"),h=s.brand.homepage||{},layout=JSON.parse(h.layout||"{}");layout.journey={guest:{entry,mode,thumbnail:entry==="drawer"?"small":"none"}};
 await admin("brand",{...s.brand,version:s.version,homepage:{...h,productShareEnabled:"on",layout:JSON.stringify(layout),advancedStore:{wishlist:{enabled:true},header:{layout:columns===2?"inline":"two-row",sticky:true},categories:{enabled:true,columns:String(columns),items:[{category:"Tea",title:"Green Tea",image:img(1)},{category:"Empty",title:"Fresh Tea",image:img(2)}]},collections:[{title:"Tea shelf",ids:[1,2],columns:String(columns)}],footer:{enabled:true,newsletter:true,columns:"3",heading:"Shop with us",copyright:"Buildzy test",address:"Karachi ".repeat(30),links}}}},"PUT")};
await publish();
const clearBag=async()=>{await go(root);await p.evaluate(()=>localStorage.clear())};
await check("LIVE-R022 WEB-R004 R005 R006 R022 search variant availability transition",async()=>{
 variants=true;await go(root);await btn(/Add to wishlist/).first().click();const search=p.getByRole('searchbox').first();await search.fill("no-match");await p.waitForTimeout(400);assert.equal(await p.locator("#catalog article.product").count(),0);await search.fill("");await search.fill("Tea");await p.waitForTimeout(460);await btn(/Quick view/).click();const pick=p.locator('[role=dialog] select,dialog select').first();await pick.selectOption("a");assert.equal(await pick.inputValue(),"a");assert.equal(await pick.locator("option[value=b]").isDisabled(),true);
 await go(root+"/products/1");await go(root);await p.getByText(/Recently viewed products/).first().waitFor();remove=true;await go(root);await btn(/^Wishlist$/).click();assert.ok(!(await body()).includes("Tea Long"));await go("/store/qa02-beta");assert.ok(!(await body()).includes("Tea Long"));
});
variants=false;remove=false;
await check("LIVE-R026 R027 WEB-R007 R008 R009 rapid clicks 22 lines, stale cache",async()=>{
 await clearBag();many=true;await go(root+"/products/1");const add=btn(/Add to bag/);await add.click();await add.click();await btn(/Bag .2/).waitFor();await p.reload();await btn(/Bag .2/).waitFor();
 await p.evaluate(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith("nw.bag.")&&k.endsWith("qa02-alpha"));localStorage.setItem(k,JSON.stringify({requestId:crypto.randomUUID(),items:Object.fromEntries(Array.from({length:22},(_,i)=>[i+1,1]))}))});
 await p.setViewportSize({width:320,height:720});await go(root);await btn(/Bag .22/).click();await btn(/Checkout/i).scrollIntoViewIfNeeded();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await btn(/Checkout/i).click();assert.ok(await p.locator('[name="city"]').first().isVisible());
 remove=true;await go(root);console.log("REMOVED",(await body()).slice(0,93));assert.equal(await p.locator('#catalog article.product').first().innerText().then(t=>t.includes("Item 1\n")),false);
});
remove=false;many=false;await p.setViewportSize({width:1280,height:800});
await check("LIVE-R043 R031 WEB-R019 market and language",async()=>{
 region=true;await clearBag();await go(root+"/products/1");await btn(/Add to bag/).click();await go(root);
 const market=p.getByLabel("Delivery market");console.log("MARKET",await market.count(),(await body()).slice(0,98));await market.selectOption("AE");assert.equal(await market.inputValue(),"AE");await btn(/Bag .1/).waitFor();assert.ok(!/NaN|Infinity/.test(await body()));await market.selectOption("PK");
 const sel=p.locator("select").filter({has:p.locator("option[value=ar]")}).first();await sel.selectOption("ar");assert.equal(await sel.inputValue(),"ar");await go(root+"?lang=unknown");assert.notEqual(await sel.inputValue(),"unknown")
});
region=false;
await check("LIVE-R047 WEB-R007 R008 R009 R018 R019 faults",async()=>{
 await clearBag();for(const code of [1,409,429,503]){await go(root+"/products/1");await btn(/Add to bag/).click();await btn(/Bag .1/).click();await btn(/Checkout/i).click();
 for(const [k,v] of Object.entries({customerName:"QA Buyer",phone:"03001234567",address:"Test street 1",city:"Lahore"}))await p.locator('[name="'+k+'"]').first().fill(v);
 let hit=0;await p.route("**/api/stores/qa02-alpha/orders",r=>{hit++;return code===1?r.abort():r.fulfill({status:code,json:{message:"Try again"}})});await btn(/Place order/).click();await p.waitForTimeout(510);assert.ok(hit>0);assert.equal((await admin("financial-reports")).totals.orders,1);await p.unroute("**/api/stores/qa02-alpha/orders");await go(root);await btn(/Bag .1/).waitFor();await p.evaluate(()=>localStorage.clear())}
});
await p.close()}await browser.close();process.exitCode=failures?1:0;