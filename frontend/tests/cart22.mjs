import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;

const cases=[["LIVE-R005-T03","Add 1 then 2 products"],["LIVE-R019-T01","Publish active simple product"],["LIVE-R020-A01","Initial lazy load"],["LIVE-R020-A02","Final partial batch"],["LIVE-R020-A03","Rapid scroll while loading"],["LIVE-R020-T01","Set batch 5 and create 12 products"],["LIVE-R020-T02","Disable lazy load"],["LIVE-R020-T03","Use 0,1,max,max+1 batch configuration"],["LIVE-R020-T04","Fast scroll with slow API"],["LIVE-R020-T05","Change filter mid-load"],["LIVE-R020-T06","Reach end"],["LIVE-R021-T04","Combine category and price/stock filters"],["LIVE-R021-T05","Sort equal-price products and paginate"],["WEB-R003-T01","Filter/search/sort products and paginate"]];
for(const [id,title] of cases.slice(+process.argv[2],+process.argv[3])){
const [type,screen,k]=id.split('-'),n=Number(screen.slice(1)),web=type==="WEB",short=screen.slice(2)+k,empty=false;
let p;try{
const {x,p:product,member,admin,ok}=await staff(empty);
p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let slow=false;let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.hostname==="images.example")return route.fulfill({contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")});if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&(path.endsWith("qa02-alpha")||path==="/api/stores")){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);if(path.endsWith("qa02-alpha")&&out.code===200){await new Promise(f=>setTimeout(f,slow?850:20));}requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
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


await edit({name:"Leaf 01",imageUrl:img(1)})
if(n===19){await go(root);const card=p.locator("#catalog article.product").first();await card.scrollIntoViewIfNeeded();const picture=card.locator("img").first();await picture.waitFor();await p.waitForTimeout(320);assert.ok(await picture.evaluate(el=>el.naturalWidth>0&&el.src.includes('images.example')));const text=await card.innerText();assert.match(text,/Leaf 01/);assert.match(text,/PKR 500/);assert.match(text,/10 available/);assert.match(text,/\+ 1/);complete("Edited live simple product. Card name, loaded image, PKR 500, ten available and per-item quantity 1.")}
else{
for(let j=2;j<=12;j++)await admin("products",{name:"Leaf "+String(j).padStart(2,"0"),price:j<=6?500:900,category:j<=6?"Tea":"Herbs",stock:j===2?0:11,sku:"LEAF"+j,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:img(j),description:"Strong tea"})
const configure=async(batch="n5",enabled="on")=>{const settings=await admin('settings'),h=settings.brand.homepage,l=JSON.parse(h.layout||"{}");await admin("brand",{...settings.brand,version:settings.version,homepage:{...h,layout:JSON.stringify({...l,catalogLazyLoading:enabled,catalogInitialCount:batch})}},"PUT")}
const cards=p.locator('#catalog article.product'),more=btn(/Load more products/),names=async()=> (await cards.allInnerTexts()).map(t=>t.match(/Leaf \d+/)?.[0])
const count=async expected=>{await p.waitForTimeout(220);const seen=await names();console.log("COUNT",id,seen.length,seen[0]);assert.equal(seen.length,expected);assert.equal(new Set(seen).size,expected);assert.ok(seen.every(Boolean))}
await p.setViewportSize({width:390,height:580})
if(n===20&&k==="T03"){
for(const val of ["n0","n1","n50","n51"]){try{await configure(val)}catch(e){console.log("INVALID",val,e.message.slice(0,90));if(val==="n50")throw e;assert.match(e.message,/400|invalid|choose|unsupported/i);continue}
const d=JSON.parse((await read()).brand.homepage.layout);console.log("SAVED",val,d.catalogInitialCount);assert.equal(d.catalogInitialCount||"n12",val==="n50"?val:"n12");await go(root);await count(12)}
complete("Batch values 0, 1, max 50 and 51 checked against saved configuration and visible items.")}
else{
await configure('n5',n===20&&k==="T02"?"off":"on");slow=k==="T04"||k==="T05"||k==="A03";requests=[];await p.goto(origin+root);if(slow)for(let j=0;j<4;j++)await p.mouse.wheel(0,800)
await cards.first().waitFor()
if(n===5&&!web){await btn(/Add Leaf 01/).tap();await btn(/Bag .1/).waitFor();await btn(/Add Leaf 03/).tap();await btn(/Bag .2/).waitFor();complete("Header counter 1 then 2 on distinct product adds.")}
else if(n===20&&k==="T02"){await count(12);assert.equal(await more.count(),0);complete("All 12 records visible with lazy rendering off.")}
else if(n===20&&k==="T05"){await count(5);await more.evaluate(e=>e.click());await p.getByRole('searchbox').first().fill('Leaf 12');await count(1);assert.deepEqual(await names(),['Leaf 12']);complete("Search changed during list expansion, only latest result remained.")}
else if(n===21&&k==="T04"){await p.locator('#catalog').getByRole('button',{name:'Tea',exact:true}).click();await p.getByLabel('Maximum price',{exact:true}).fill('600');await p.getByLabel('In stock only').check();await count(5);assert.ok((await names()).every(x=>/^Leaf 0[13456]$/.test(x)));complete("Category Tea, max price 600 and in-stock filter intersect on the five expected records.")}
else{
if(n===21||web){const sort=p.getByLabel("Sort by",{exact:true});await sort.selectOption({label:"Price low to high"});if(web){await p.getByRole('searchbox').first().fill("Leaf");await p.getByLabel("Minimum price",{exact:true}).fill("400")}}
await count(5)
for(const target of [10,12]){if(['A03','T04'].includes(k)){for(let j=0;j<7;j++)await p.mouse.wheel(0,2500);await p.waitForTimeout(300);if(await cards.count()<target)await more.evaluate(e=>e.click());await p.waitForTimeout(190)}else await more.evaluate(e=>e.click())
if(['A03','T04'].includes(k)&&await cards.count()===12)break;await count(target)}
await count(12);assert.equal(await more.count(),0);await p.mouse.wheel(0,2000);await p.waitForTimeout(400);assert.equal(requests.filter(r=>r==='/api'+path+' 200').length,1)
if(n===21||web){const listed=await names();assert.ok(listed.slice(0,6).every(x=>Number(x.slice(-2))<=6));assert.ok(listed.slice(6).every(x=>Number(x.slice(-2))>6))}
complete("12 distinct product cards, initial 5 and final 12, no remaining loader or repeated fetch. "+(n===21||web?"Price groups and pagination checked.":slow?"Delayed read and rapid scroll.":"Manual 5 + 5 + 2."))
}
}
}
await checkB();assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:done?"Passed":"Partial",detail:done?detail:"Public fixture rendered and tenant B unchanged. Still requires specific assertions for "+title}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,146)}));process.exitCode=1}finally{await p?.close()}}
await browser.close()