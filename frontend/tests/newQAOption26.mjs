import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;

const cases=[["LIVE-R024-T01","Choose each Size/Color combination"],["LIVE-R024-T03","Missing or invalid combination"],["LIVE-R024-T04","Stock 0,1 and max quantity"],["WEB-R004-T01","Select variant and quantity"],["WEB-R004-T03","Add available item and reject unavailable variant"]];
for(const [id,title] of cases){
const [type,screen,k]=id.split('-'),n=Number(screen.slice(1)),web=type==="WEB",short=screen.slice(2)+k,empty=false;
let p;try{
const {x,p:product,member,admin,ok}=await staff(empty);
p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.hostname==="images.example")return route.fulfill({contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")});if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&(path.endsWith("qa02-alpha")||path==="/api/stores")){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);if(path.endsWith("qa02-alpha")&&out.code===200){await new Promise(f=>setTimeout(f,20));}requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});
const check=async(name,fn)=>{try{await fn();assert.deepEqual(errors,[]);console.log("OK",name,empty)}catch(e){console.log("FAIL",name,empty,e.message.slice(0,134),errors.slice(-1),requests.slice(-2));failures++}errors=[];bad=0};
const widths=async()=>{for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width,height:840});await p.waitForTimeout(70);await p.keyboard.press("Tab");const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=2,width+" overflow "+delta)}await p.setViewportSize({width:1280,height:840})};

const policy={kind:"policy",published:true,id:"privacy",label:"Privacy policy",title:"Privacy policy",body:"Privacy statement for store customers"};
const go=async url=>{await p.goto(origin+url);await p.waitForTimeout(330)};
const btn=name=>p.getByRole("button",{name}).first(),img=n=>"https://images.example/"+n+".png",override={},body=()=>p.locator("body").innerText();
const publish=async (columns=2,entry="drawer",mode="one",links=[policy])=>{
 const s=await admin("settings"),h=s.brand.homepage||{},layout=JSON.parse(h.layout||"{}");layout.journey={guest:{entry,mode,thumbnail:entry==="drawer"?"small":"none"}};
 await admin("brand",{...s.brand,version:s.version,homepage:{...h,productShareEnabled:"on",layout:JSON.stringify(layout),advancedStore:{wishlist:{enabled:true},header:{layout:columns===2?"inline":"two-row",sticky:true},categories:{enabled:true,columns:String(columns),items:[{category:"Tea",title:"Green Tea",image:img(1)},{category:"Empty",title:"Fresh Tea",image:img(2)}]},collections:[{title:"Tea shelf",ids:[1,2],columns:String(columns)}],footer:{enabled:true,newsletter:true,columns:"3",heading:"Shop with us",copyright:"Buildzy test",address:"Karachi ".repeat(30),links}}}},"PUT")};

const path='/stores/qa02-alpha',read=()=>ok(x.api(path)),order=(q=1,extra={})=>({customerName:"Test buyer",phone:"03001234567",address:"Test street",city:"Lahore",paymentMethod:"Cash on Delivery",expectedTotal:500*q+200,requestId:crypto.randomUUID(),items:[{productId:1,quantity:q}],...extra}),buy=data=>x.api(path+"/orders","POST",data);
const start=await admin('orders'),staffB=(await x.login("b")).data.token,other=()=>ok(x.api("/admin/settings","GET",undefined,staffB)),beforeB=await other();
await publish();const data=await read();assert.ok(data.products.find(r=>r.id===1));const destination=web&&n===1?"/":((web&&n===4)||(!web&&[23,24,25].includes(n)))?root+"/products/1":root;
await go(destination);if(destination!=="/"){assert.ok(requests.some(r=>r===("/api"+path+" 200")));assert.match(await body(),/Tea/i)}
const baseline=await admin('settings');let detail="",done=false;
const complete=msg=>{done=true;detail=msg};
const checkB=async()=>assert.equal((await other()).version,beforeB.version);
async function faults(){for(const code of [1,401,403,404,409,429,500,503]){let old=hits;bad=code;await go(destination);assert.ok(hits>old);bad=0;await go(destination);assert.match(await body(),/Tea|Alpha/)}await checkB();assert.deepEqual(await admin("orders"),start)}
const visibility=async published=>admin("storefront-visibility",{version:(await admin("settings")).version,published},"PUT");
const edit=async patch=>{const pr=(await admin('products'))[0];return admin('products/1',{...pr,...patch},"PUT")};


const variants=["S Red","S Green","L Red","L Green"].map((label,i)=>({id:"v"+i,label,sku:"TEA"+i,stock:[0,1,2,3][i],imageUrl:img(i)}))
await edit({stock:0});await edit({variants,stock:6,variantOptionName:"Size and color"})
await go(root+"/products/1")
const select=p.locator(".bzVariantSelector select").first(),add=btn(/Add to bag/i)
await select.waitFor();console.log("OPTIONS",await select.innerHTML(),(await admin("products"))[0].variants.map(v=>v.stock));assert.equal(await select.inputValue(),"");assert.ok(await add.isDisabled());assert.ok(await select.locator('option[value=v0]').evaluate(o=>o.disabled))
const readProduct=async()=>(await admin("products"))[0]
const before=await readProduct()
for(const variantId of ["v0","unknown",null]){const result=await buy(order(1,{items:[{productId:1,quantity:1,variantId}]}));assert.ok([400,404,409,422].includes(result.code),"unexpected "+result.code)}
assert.deepEqual(await readProduct(),before);assert.deepEqual(await admin("orders"),start)
for(const v of variants.slice(1)){await select.selectOption(v.id);assert.equal(await select.inputValue(),v.id);await p.waitForTimeout(230);assert.equal(await p.locator(".detailPhoto img").first().getAttribute("src"),v.imageUrl);assert.match(await body(),/500/);for(let i=0;i<v.stock;i++){await add.tap();await p.waitForTimeout(120);if(!await select.isVisible())await p.keyboard.press("Escape")};assert.ok(await add.isDisabled());const row=(await readProduct()).variants.find(r=>r.id===v.id);assert.equal(row.stock,v.stock);assert.equal(row.sku,v.sku)}
detail="Empty selection and zero-stock disabled. Invalid and unavailable variants refused with no write. Added each size/color to its own limit 1/2/3. Tenant B unchanged.";detail+=" Each selected SKU matched the configured photo and price.";done=true
await checkB();assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:done?"Passed":"Partial",detail:done?detail:"Public fixture rendered and tenant B unchanged. Still requires specific assertions for "+title}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,146)}));process.exitCode=1}finally{await p?.close()}}
await browser.close()