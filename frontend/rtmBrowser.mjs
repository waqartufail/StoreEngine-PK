import {seed,checkout} from '../checkout-service/engine.mjs';
import {beginSandboxPayment,finishSandboxPayment,sandboxStatus} from "../cloudflare/sandboxPayments.mjs";
import {reserveRefund,completeRefund} from '../cloudflare/gatewayRefunds.mjs';
import {affiliateAdmin,reconcileGrowth} from '../cloudflare/growth.mjs';
const provider={id:'sp',name:"Safepay",adapterId:'safepay',environment:'sandbox',credentialVault:{},requestedEnabled:true};
import {setup} from "../cloudflare/qa1113Fixture.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Admin} from "../cloudflare/src/Management.jsx";import {themes} from "../cloudflare/src/themes";import "./src/style.css";import "./src/adminTables.css";function Test(){const [s,S]=React.useState(window.initial);window.flip=()=>S({...s,brand:{...s.brand,theme:themes.find(t=>t.id!==s.brand.theme).id}});return <Admin settings={s} refresh={async()=>{}} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const tabs=["orders"];
async function run(tab){
const {a:original}=await setup({plan:'Apex'}),state={...seed(),stores:[original],nextOrder:1};
 original.paymentProviders=[provider];original.products=[{id:1,name:'Tea',category:'Tea',price:500,salePrice:500,weightKg:1,shippingCharge:0,stock:10,version:1,published:true}];
 original.growth={config:{enabled:true,affiliateEnabled:true,startedAt:'2020-01-01'},ledger:[],referrals:{},affiliates:[{uid:'partner',code:'PARTNER',status:'Active',rate:5,kind:'percent'}]};
 const b={requestId:crypto.randomUUID(),expectedTotal:700,customerUid:'one',affiliateCode:'PARTNER',customerName:"Tester",phone:'03001234567',country:'PK',city:'Lahore',address:'Test address',items:[{productId:1,quantity:1}]};
 const access=crypto.randomUUID(),begin=()=>beginSandboxPayment(original,state,b,provider,access,checkout);
 const {session}=begin();assert.equal(session.amount,70000);assert.equal(begin().created,false);assert.equal(original.products[0].stock,10);session.transactionId="track_123";session.status="pending";
 const data={token:"track_123",environment:"sandbox",state:"TRACKER_ENDED",metadata:{order_id:{value:b.requestId}},purchase_totals:{quote_amount:{amount:70000,currency:"PKR"}},charge:{capture:{token:"cap_123",tracker:"track_123",kind:"CAPTURE",totals:{amount:70000,currency:"PKR"}}}};
 const paid=finishSandboxPayment(original,state,session,provider,data,checkout),shop=state.stores[0];assert.equal(paid.status,"paid");finishSandboxPayment(shop,state,paid,provider,data,checkout);const o=shop.orders[0];assert.equal(shop.orders.length,1);assert.equal(shop.products[0].stock,9);assert.equal(sandboxStatus(shop,paid).order.total,700);assert.equal(o.total,700);assert.equal(o.gatewayPayment.captureId,'cap_123');const x=await setup(shop),a=(await x.login("a")).data.token;const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
let bad=0,hits=0,done=0,armed=false;
const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(5000);
p.on("dialog",d=>d.accept());const errors=[],calls=[];p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>window.initial=s,initial);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 const target=armed&&(r.method()!=="GET"||path.endsWith(({orders:"orders",fraud:"fraud",pos:"pos",customers:"customers",support:"support",mobileTesting:"qa02-alpha",businessTemplates:"templates"})[tab]||"/none"));
 if(target&&bad){hits++;await new Promise(res=>setTimeout(res,180));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"QA retry"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(target&&out.code<300)done++;if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path==="/store-template.html")return route.fulfill({contentType:"text/html",path:"public/store-template.html"});if(path.startsWith("/admin"))return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.goto("https://exec-qa02.example/admin#"+tab);await p.locator(".merchantMain").waitFor();await p.waitForTimeout(420);
 const h=tab==="headerDesigner"?await p.locator(".merchantMain").innerText():await p.locator(".merchantMain h1").first().innerText();
 assert.ok(h.includes(adminTabLabels[tab])||tab==="headerDesigner"&&/Header/.test(h),"wrong panel "+h.slice(0,32));

 const button=name=>p.getByRole("button",{name,exact:true}).first(),fill=async(k,v)=>p.getByLabel(k,{exact:true}).first().fill(v);
 const names={products:"Save product",details:"Save product details",warehouses:"Add warehouse",manualOrders:"Save draft",fraud:"Refresh",customers:"Refresh customers",support:"Refresh",pos:"Load receipts",wholesale:"Save wholesale settings",menu:"Save menu",customerAuth:"Save Sign In & Sign Up designs",store:"Save branding",designSchedule:"Schedule publish",mobileTesting:"Run automated mobile tests",languages:"Save storefront languages"};
 if(tab==="products")for(let [k,v] of [["Product name","Tea new"],["Price (PKR)","50"],["Category","Tea"],["Stock quantity","2"]])await fill(k,v);
 if(tab==="warehouses")await fill("Warehouse name","South");
 if(tab==="designSchedule"){await fill("Publish date and time (local)",new Date(Date.now()+86400000).toISOString().slice(0,16));await fill("Banner HTTPS URL","https://example.com/hero.png")}
 if(tab==="manualOrders"){for(let [k,v] of [["Customer name","New customer"],["Phone","03001234567"],["City","Lahore"],["Delivery address","Test address"]])await fill(k,v);for(let name of ["Payment method","Product"])await p.locator('select').filter({has:p.locator('option',{hasText:name==="Product"?"Select product":"Select payment"})}).first().selectOption({index:1});await button("Add item").click()}
 if(tab==="businessTemplates"){for(let tier of ["Silver","Gold","Basic"]){const k=p.getByRole("button",{name:new RegExp("^"+tier)}).first();if(await k.count())await k.tap()}console.log("TIERS",await p.locator(".merchantMain button:visible").allTextContents().then(z=>z.filter(t=>/Basic|Silver|Gold|Load more/.test(t)).join("|")));const before=await p.getByRole("button",{name:"Preview",exact:true}).count();await button("Load more templates").evaluate(e=>e.click());await p.waitForTimeout(330);assert.ok(await p.getByRole("button",{name:"Preview",exact:true}).count()>before);console.log("LOADMORE",await p.getByRole("button",{name:"Preview",exact:true}).count());return}
 if(tab==="orders"){const input=p.getByLabel("Product",{exact:true}).first();await input.fill("absent");await p.waitForTimeout(350);assert.equal(await p.locator(".orderLink").count(),0);await input.fill("Tea");await p.locator(".orderLink").first().tap();await button("Download invoice PDF").waitFor();const [pdf]=await Promise.all([p.waitForEvent("download"),button("Download invoice PDF").tap()]);assert.ok(pdf.suggestedFilename().endsWith(".pdf"));await pdf.saveAs('/tmp/qa13invoice.pdf');console.log("ORDER DOCUMENTS OK",o.id,o.total);return}
 const name=names[tab]||(["hero","collections","featured","story","footer","catalog"].includes(tab)?"Save section":"Save design");
 const target=button(name);if(!await target.count()){console.log("BUTTONS",tab,(await p.locator(".merchantMain button:visible").allTextContents()).filter(Boolean).slice(-10).join("|"))}
 await target.waitFor({timeout:2200});
 for(let width of [320,390,768,1280,1920]){await p.setViewportSize({width,height:900});await target.focus();assert.ok(await target.evaluate(e=>e===document.activeElement),"focus "+width);await p.keyboard.press("Shift+Tab");if(!await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))console.log("OVER",tab,width,await p.evaluate(()=>[...document.querySelectorAll(".merchantMain *")].filter(e=>e.getBoundingClientRect().right>innerWidth+2).slice(0,8).map(e=>e.tagName+"."+e.className).join("|")))}
 await p.setViewportSize({width:390,height:930});armed=true;
 for(bad of [1,409,429,503]){const old=hits;await target.tap();await p.waitForTimeout(610);assert.equal(hits,old+1,"injection "+bad);assert.equal(done,0)}
 bad=0;await target.tap();await p.waitForTimeout(950);assert.equal(done,1,"retry "+done);assert.equal(errors.length,0);
 console.log("ACTION",tab,hits,done);if(tab==="mobileTesting"){await p.waitForFunction(()=>document.querySelectorAll(".bzMobileTestRows article").length===5&&[...document.querySelectorAll(".bzMobileTestRows article span")].every(s=>/PASS|FAIL/.test(s.innerText)),null,{timeout:45000});console.log("MOBILE",await p.locator(".bzMobileTestRows article").allInnerTexts());assert.equal(await p.locator(".bzMobileTestRows article").filter({hasText:"PASS"}).count(),5)}
 }catch(e){console.log("FAIL",tab,e.message.split("\n")[0].slice(0,90),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i+=2)await Promise.all(tabs.slice(i,i+2).map(run));
await browser.close();process.exitCode=failures?1:0;