import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const empty of [false]){
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.hostname==="images.example")return route.fulfill({contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")});if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&path.endsWith("qa02-alpha")){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);if(path.endsWith("qa02-alpha")&&out.code===200){await new Promise(f=>setTimeout(f,150));Object.assign(out.data.products[0],{imageUrl:img(1),description:"چائے ".repeat(110),gallery:[img(2),img(3)]});Object.assign(out.data.brand,override)}requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
const check=async(name,fn)=>{try{await fn();assert.deepEqual(errors,[]);console.log("OK",name,empty)}catch(e){console.log("FAIL",name,empty,e.message.slice(0,134),errors.slice(-1),requests.slice(-2));failures++}errors=[];bad=0};
const widths=async()=>{for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:840});await p.waitForTimeout(70);await p.keyboard.press("Tab");const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=2,width+" overflow "+delta)}await p.setViewportSize({width:1280,height:840})};

const policy={kind:"policy",published:true,id:"privacy",label:"Privacy policy",title:"Privacy policy",body:"Privacy statement for store customers"};
const go=async url=>{await p.goto(origin+url);await p.waitForTimeout(610)};
const btn=name=>p.getByRole("button",{name}).first(),img=n=>"https://images.example/"+n+".png",override={},body=()=>p.locator("body").innerText();
const publish=async (columns=2,entry="drawer",mode="one",links=[policy])=>{
 const s=await admin("settings"),h=s.brand.homepage||{},layout=JSON.parse(h.layout||"{}");layout.journey={guest:{entry,mode,thumbnail:entry==="drawer"?"small":"none"}};
 await admin("brand",{...s.brand,version:s.version,homepage:{...h,productShareEnabled:"on",layout:JSON.stringify(layout),advancedStore:{wishlist:{enabled:true},header:{layout:columns===2?"inline":"two-row",sticky:true},categories:{enabled:true,columns:String(columns),items:[{category:"Tea",title:"Green Tea",image:img(1)},{category:"Empty",title:"Fresh Tea",image:img(2)}]},collections:[{title:"Tea shelf",ids:[1,2],columns:String(columns)}],footer:{enabled:true,newsletter:true,columns:"3",heading:"Shop with us",copyright:"Buildzy test",address:"Karachi ".repeat(30),links}}}},"PUT")};
await check("LIVE-R002 R003 R004 R008 R009 R012 WEB-R002",async()=>{
for(const [i,name] of ["X","Tea ".repeat(30),"Store"].entries()){
 Object.assign(override,{name,browserTitle:"QA title "+i,logo:i===2?"":img(1)});
 await publish([2,3,4][i]);await go(root);assert.equal(await p.title(),"QA title "+i);assert.ok((await body()).includes("Tea shelf"));if(i<2)assert.ok(await p.locator('img[src*="images.example"]').count());
 await p.emulateMedia({colorScheme:i===1?"dark":"light"});await widths();await p.setViewportSize({width:320,height:760});const menu=btn(/open menu|navigation|^menu$/i);if(await menu.isVisible())await menu.tap();await p.setViewportSize({width:780,height:320});await p.setViewportSize({width:1280,height:860});
}});
await check("LIVE-R022 R023 WEB-R003 R004 R006",async()=>{
 await go(root);await btn(/Add to wishlist/).tap();await p.reload();await btn(/Remove from wishlist/).waitFor();await btn(/Wishlist$/).tap();assert.match(await body(),/My wishlist/i);
 await go(root+"/products/1");await btn(/View photo 3/).tap();await btn(/View photo 1/).tap();await widths();await p.context().grantPermissions(["clipboard-write","clipboard-read"]);await btn(/Copy link/).click();assert.match(await p.evaluate(()=>navigator.clipboard.readText()),/products.1/);
});
await check("LIVE-R011 WEB-R020",async()=>{
 await go(root);await btn(/Privacy policy/).or(p.getByText("Privacy policy",{exact:true})).first().click();await p.getByText(/Privacy statement/).first().waitFor();await widths();
 await publish(2,"drawer","one",[]);for(const url of ["?page=unknown-page","?page=privacy","?page=%3Cscript%3E"]){await go(root+url);assert.ok(!(await body()).includes("Privacy statement"));assert.ok(!await p.locator("#catalog").count())}
 await publish();await go(root);assert.ok((await body()).includes("Privacy policy"));
});
await check("LIVE-R047 WEB-R020 faults",async()=>{
 for(const code of [1,409,429,503]){const n=hits;bad=code;await go(root+"?page=privacy");assert.ok(hits>n);bad=0;await go(root);await p.locator("#catalog").waitFor()}
});
await check("WEB-R018 invalid valid duplicate",async()=>{
 await go(root);const input=p.getByLabel("Newsletter email");await input.fill("bad");assert.equal(await input.evaluate(x=>x.validity.valid),false);await input.fill("qa@example.com");await p.locator(".bzFooterNewsletter input[type=checkbox]").check();await p.locator(".bzFooterNewsletter button").tap();await p.getByText(/Thank you for subscribing/).waitFor();
});
await check("LIVE-R026 R027 R028 R033",async()=>{
 for(const entry of ["drawer","bag"]){
 await publish(2,entry,entry==="bag"?"sequential":"one");await go(root+"/products/1");await btn(/Add to bag/).tap();await p.reload();await btn(/Bag .1/).tap();await widths();console.log("BAG",entry,(await body()).slice(-190));
 if(entry==="drawer"){await btn(/Remove/).tap();await p.waitForTimeout(450);continue}
 await btn(/Continue to Shipping/i).tap();await p.waitForTimeout(200);console.log("CHECKOUT",(await body()).slice(-312));
 for(const [k,v] of Object.entries({customerName:"QA Buyer",phone:"03001234567",address:"Test street 1",city:"Lahore"})){const f=p.locator('[name="'+k+'"]').first();if(!await f.isVisible())await p.locator(".bzStudioActions .cta:visible").click();await f.fill(v)}
 const next=p.locator(".bzStudioActions .cta:visible");await next.click();await btn(/^Back$/).click();assert.equal(await p.locator('[name="city"]').first().inputValue(),"Lahore");await next.click();await p.reload();await p.waitForTimeout(420);assert.equal((await admin("financial-reports")).totals.orders,1)
 }});
await p.close()}await browser.close();process.exitCode=failures?1:0;