import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;

const cases=[["LIVE-R021-T01","Search exact/partial product names"],["LIVE-R021-T02","Search leading spaces, mixed case, Unicode"],["LIVE-R021-T03","Search unmatched term"],["LIVE-R021-T06","Rapid query changes and stale response"],["WEB-R005-T01","Search valid, empty and no-match query"],["WEB-R005-T02","Open correct result"],["LIVE-R022-T01","Add/remove wishlist item"],["LIVE-R022-T06","Dismiss overlay with Escape/backdrop"],["LIVE-R025-T04","Price changes between detail and checkout"],["LIVE-R025-T06","Malicious client price change"],["LIVE-R026-T03","Try 0,-1,fractional,stock+1 quantity"],["LIVE-R048-T03","Modify price, tax, shipping and discount in request"],["LIVE-R048-T06","Unpublish store while checkout open"],["LIVE-R019-T01","Publish active simple product"],["LIVE-R019-T05","Missing image"]];
for(const [id,title] of cases.slice(+process.argv[2],+process.argv[3])){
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

if(n===21||web&&n===5){
await edit({name:"Lemon Tea چائے"});await go(root)
let field=p.locator("input[type=search]:visible").first()
if(!await field.count())await btn(/Open search/).click()
const cat=p.locator("#catalog")
const seek=async(q,match)=>{await field.fill(q);await p.waitForTimeout(380);const txt=await cat.innerText();console.log("MATCH",id,q,txt.slice(0,100));if(match)assert.match(txt,/Lemon Tea/);else {assert.doesNotMatch(txt,/Lemon Tea/);assert.match(txt,/No products found/i)}}
if(web&&k==="T02"){await seek("Lemon",true);await cat.locator("a[href*='products/1']").first().click();await btn(/Add to bag/).waitFor();assert.ok(p.url().includes("products/1"));complete("Search result opened correct product detail.")}
else if(k==="T06"){for(const q of ["tea","absentxyz","tea","zzyyzz"])await field.fill(q);await p.waitForTimeout(620);assert.doesNotMatch(await cat.innerText(),/Lemon Tea/);await seek("Lemon",true);complete("Rapid alternation ends in correct empty result then one product.")}
else{for(const q of (k==="T02"?["  LeMoN  ","چائے"]:["Lemon Tea چائے","Tea"]))await seek(q,true)
await seek('zznoresultxxx',false);await seek('',true);complete('Exact and partial search or mixed case and Urdu verified, no match and clear reset on catalog.')}
}
if(n===22){await btn(/Add to wishlist/i).tap();await btn(/Wishlist$/).tap();const popup=p.getByText(/My wishlist/i).first();await popup.waitFor();if(k==="T06"){await p.keyboard.press("Escape");await popup.waitFor({state:"hidden"});await btn(/Wishlist$/).tap();await popup.waitFor();await p.mouse.click(2,2);await popup.waitFor({state:"hidden"});complete("Wishlist closed on Escape and backdrop.")}else{await btn(/Remove from wishlist/i).tap();await p.reload();await btn(/Add to wishlist/i).waitFor();complete("Wishlist add, visible in drawer, remove and reload.")}}
if(n===25||n===26||n===48){
await go(root+"/products/1");await btn(/Add to bag/).tap()
const inv=async()=> (await admin("products"))[0].stock;const stock=await inv()
const reject=async data=>{const result=await buy(data);console.log("REJECT",id,result.code,result.data?.message);assert.ok([400,403,404,409,422].includes(result.code));assert.deepEqual(await admin("orders"),start);assert.equal(await inv(),stock)}
if(n===26){for(const q of [0,-1,1.5,stock+1])await reject(order(q));complete("Four invalid quantities rejected without stock or order changes.")}
else if(n===48&&k==="T06"){await visibility(false);assert.equal((await x.api(path)).code,404);await reject(order());complete("Public access removed during checkout, order submission refused and stock unchanged.")}
else if(n===25&&k==="T04"){await edit({price:840});await reject(order());await go(root+"/products/1");assert.match(await body(),/840/);assert.equal((await read()).products[0].price,840);complete("Stale PKR 700 checkout refused, refreshed detail shows updated price 840.")}
else{const values={items:[{productId:1,quantity:1,price:1,salePrice:1}],discount:499,tax:-100,shipping:0,total:1}
await reject(order(1,{...values,expectedTotal:1}));const result=await buy(order(1,values));console.log("PRICE",result.code,result.data?.message);assert.equal(result.code,200)
const saved=(await admin("orders")).find(o=>o.id===result.data.id);assert.equal(saved.total,700);assert.equal(await inv(),stock-1);complete("Changed client amount refused. Server retained PKR 700 including shipping and reduced stock by one despite supplied price and discount fields.")}
}
if(n===19){const c=p.locator("#catalog");console.log("CARD",await c.innerText(),await c.locator("img").count());assert.match(await c.innerText(),/Tea/);assert.match(await c.innerText(),/500/);assert.ok(await btn(/Add Tea/).count());if(k==="T05"&&!data.products[0].imageUrl){await btn(/Add Tea/).tap();await btn(/Bag .1/).waitFor();complete("No product image. Card price, name and Add to bag remain usable.")}}
await checkB();assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:done?"Passed":"Partial",detail:done?detail:"Public fixture rendered and tenant B unchanged. Still requires specific assertions for "+title}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,146)}));process.exitCode=1}finally{await p?.close()}}
await browser.close()