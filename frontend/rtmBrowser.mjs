import {setup} from "../cloudflare/qa1113Fixture.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {optimizeDesignImage} from "./src/designImage.js";window.optimize=optimizeDesignImage;import Store from "./src/Store.jsx";import "./src/style.css";import {direction,translator,visibleLanguages} from "./src/storeLocale";window.langTest=()=>[direction("ur"),direction("en"),translator("en",visibleLanguages())("missing","Original")];createRoot(document.getElementById("root")).render(<Store slug="qa02-alpha" productId={location.hash==="#item"?1:null}/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;

 const admin=(path,body,m="PUT")=>x.api("/admin/"+path,m,body,a);
 for(let i=0;i<15;i++){const r=await admin("products",{name:"Tea "+i,stock:i===2?0:10,sku:"S"+i,category:i%2?"Green":"Black",price:500,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,published:i!==14,imageUrl:"",details:"**Fresh**",disclosures:"Return policy"},"POST");assert.equal(r.code,200)}
 const s=(await x.api("/admin/settings","GET",undefined,a)).data;
 const design={journey:{guest:{entry:"checkout",mode:"one",confirmation:{heading:"Thank you"}}},productLayout:"grid",catalogLazyLoading:"on",catalogInitialCount:"n5",stockFilter:"on",priceFilter:"on",cardTemplate:"compact",searchPosition:"catalog",featuredLayout:"horizontal"};
 const advancedStore={banners:{mobile:["https://exec-qa02.example/c.gif"]},header:{layout:"two-row",sticky:true,mega:true},categories:{enabled:true,items:[{category:"Green",title:"Green category"},{category:"Empty",title:"No items"}]},collections:[{title:"Tea set",ids:[1,2],enabled:true}],wishlist:{enabled:true,page:true},discovery:{quick:true,recent:true,together:true,recentLimit:4,togetherRules:[{productId:1,ids:[2]}]},typography:{body:"serif",size:18},notFound:{title:"Custom missing"},animations:{rules:[{target:"hero",effect:"fade",duration:400}]},footer:{enabled:true,heading:"Company",links:[{label:"Help",url:"https://example.com/help"}],background:"#224466"}};
 const homepage={slideSeconds:2,menu:JSON.stringify({enabled:true,placement:"top",style:"pills",appearance:{mode:"gradient",start:"#445566",end:"#775566"},items:[{kind:"catalog",value:"",label:"Browse"},{kind:"group",value:"",label:"Choices",children:[{kind:"category",value:"Green",label:"Green tea"}]}]}),...s.brand.homepage,layout:JSON.stringify(design),heroTitle:"Harvest",storyTitle:"About Tea",storyText:"Fresh leaves",catalogTitle:"Selections",featuredIds:"1,2",featuredVisible:"on",collectionsVisible:"on",advancedStore};
 const result=await admin("brand",{...s.brand,banner:"https://exec-qa02.example/a.gif",bannerSlides:["https://exec-qa02.example/b.gif"],version:s.version,homepage,languages:{default:"en",packs:{ur:{},en:{}}},socialLinks:[{label:"Facebook",url:"https://example.com/social"}]});assert.ok([200,204].includes(result.code));
 const tabs=["retry","sequential","required"];
async function run(tab){
 let orderProof=null,fault=0,seen=0;
 const last=(await x.api("/admin/settings","GET",undefined,a)).data;
 design.journey.guest.mode=tab==="sequential"?"sequential":"one";
 const r=await admin("brand",{...last.brand,version:last.version,homepage:{...last.brand.homepage,layout:JSON.stringify(design),customerAuth:{allowGuest:tab!=="required",enabled:true}}});assert.ok([204,200].includes(r.code));
const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(5000);
const errors=[],calls=[];p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>window.initial=s,initial);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path.endsWith(".gif"))return route.fulfill({contentType:"image/gif",body:Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64")});if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 if(fault&&path.endsWith("/orders")&&r.method()==="POST"){seen++;await new Promise(r=>setTimeout(r,150));return fault===1?route.abort():route.fulfill({status:fault,json:{message:"QA interruption"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(path.endsWith('/orders')&&r.method()==='POST'&&out.code===200)orderProof=out.data;if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path.startsWith("/store/"))return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.emulateMedia({reducedMotion:tab==="animation"?"no-preference":"reduce"});await p.goto("https://exec-qa02.example/store/qa02-alpha"+"#item");await p.waitForTimeout(1100);


 const q=s=>p.locator(s).first(),body=()=>q("body").innerText();
 {
 await p.getByRole("button",{name:"Add to bag",exact:true}).first().tap();await p.waitForTimeout(470);

 if(!await p.locator(".drawer:visible").count())await p.getByRole("button",{name:/Bag.*1/i}).first().tap();
 await p.waitForTimeout(430);
 if(tab==="required"){console.log("AUTHSTATE",(await body()).slice(-155).replaceAll("\n"," "));for(const [k,v] of Object.entries({customerName:"QA Buyer",phone:"03001234567",city:"Lahore",address:"Fixture address"}))await q("input[name="+k+"]:visible").fill(v);
 await p.getByRole("button",{name:"Place order",exact:true}).first().tap();await p.waitForTimeout(550);
 assert.match(await body(),/sign in/i);const verify=await x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}]});assert.equal(verify.code,409);assert.match(verify.data.message,/Sign in before placing an order/);assert.equal((await x.api("/admin/orders","GET",undefined,a)).data.length,2);console.log("OK required");return}
 const place=p.getByRole("button",{name:"Place order",exact:true}).first();
 for(let step=0;step<8;step++){
 for(const [k,v] of Object.entries({customerName:"QA Buyer",phone:"03001234567",city:"Lahore",address:"Fixture address"})){const input=q("input[name="+k+"]:visible");if(await input.count())await input.fill(v)}
 if(await place.isVisible())break;
 console.log("STEP",step,(await body()).slice(-118).replaceAll("\n"," "));await p.locator(".drawer button.cta:visible").last().tap();await p.waitForTimeout(450)}
 if(tab==="retry"){for(fault of [1,409,429,503]){const old=seen;await place.tap();await p.waitForTimeout(780);assert.equal(seen,old+1);assert.equal((await x.api("/admin/orders","GET",undefined,a)).data.length,0)}fault=0}
 await place.tap();await p.waitForTimeout(1200);assert.match(await body(),/Order confirmation/);
 const orders=(await x.api("/admin/orders","GET",undefined,a)).data;assert.equal(orders.length,tab==="retry"?1:2);
 const api=(path,method="GET",v)=>x.api("/admin/"+path,method,v,a);
 const path="orders/"+Math.max(...orders.map(o=>o.id));for(const status of ["Confirmed","Processing","Shipped","Delivered"]){if(status==="Shipped")assert.equal((await api(path+"/tracking","PATCH",{tracking:"QA-101"})).code,204);assert.equal((await api(path+"/status","PATCH",{status})).code,204)}
 const id=crypto.randomUUID();assert.equal((await api(path+"/returns","POST",{requestId:id,line:0,quantity:1,reason:"Return"})).code,200);
 for(const status of ["Approved","Received"])assert.equal((await api(path+"/returns","PATCH",{returnId:id,status,restock:true})).code,200);
 assert.equal((await api(path+"/refunds","POST",{requestId:crypto.randomUUID(),reference:"QA-"+id,confirmed:true,amount:700,reason:"Refund"})).code,200);
 const saved=(await api(path)).data;assert.equal(saved.refunds[0].amount,saved.total);assert.equal(saved.tracking,"QA-101");const tracked=await x.api("/stores/qa02-alpha/tracking","POST",{orderId:orderProof.id,code:orderProof.trackingCode});assert.equal(tracked.code,200);assert.equal(tracked.data.status,"Delivered");assert.equal(tracked.data.address,undefined);assert.equal(tracked.data.id,saved.id);const report=(await api("overview")).data;assert.equal(report.totalOrders,orders.length);assert.equal(report.products.find(k=>k.id===1).stock,10);
 console.log("OK JOURNEY",tab,seen)}
 }catch(e){console.log("FAIL",tab,e.message.slice(0,150).replaceAll("\n"," "),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i++)await Promise.all(tabs.slice(i,i+1).map(run));
await browser.close();process.exitCode=failures?1:0;