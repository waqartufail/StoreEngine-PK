import {setup} from "../cloudflare/qa1113Fixture.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import StoreSupport from "./src/StoreSupport";import {Admin} from "./src/Management.jsx";import {themes} from "./src/themes";import "./src/style.css";import "./src/adminTables.css";import {useMerchantTracking,merchantEvent} from "./src/merchantTracking";function Analytics(){const seo=location.hash==="#ga"?{analyticsId:"G-TEST"}:{gtmId:"GTM-TEST",gtmMode:"analytics"};const allowed=()=>!!window.consent;useMerchantTracking({slug:"a",seo,allowed});window.buy=()=>merchantEvent(seo,allowed,"a",false,"purchase",{transaction_id:"qa13",value:500});return <div className="merchantMain"/>}function Test(){if(["#ga","#gtm"].includes(location.hash))return <Analytics/>;const [s,S]=React.useState(window.initial);window.themeCount=themes.length;window.flip=i=>S({...s,brand:{...s.brand,theme:themes[i].id}});if(location.hash==="#guest")return <StoreSupport path="/stores/qa02-alpha" policy={{title:"Customer support",enabled:true}}/>;return <Admin settings={s} refresh={async()=>S(await (await fetch("/api/admin/settings")).json())} logout={()=>{}}/>}createRoot(document.getElementById("root")).render(<Test/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {paymentNames,adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const tabs=["healthSeo","performanceSeo"];
async function run(tab){
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
if(tab==="campaignReport"){
 const s=(await x.api("/admin/settings","GET",undefined,a)).data;
 const result=await x.api("/admin/marketing","PUT",{version:s.version,coupons:[{code:"SAVE10",enabled:true,kind:"Percent",value:10,minimum:100,expires:""}],popup:{enabled:true,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"SAVE10",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"}},a);assert.equal(result.code,200);}
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;
const prod=(await x.api("/admin/products","POST",{name:"Tea "+"Long name ".repeat(10),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""},a)).data;
if(tab==="bulkSeo")await x.api("/admin/products","POST",{name:"Second",stock:2,price:200,sku:"TT2",category:"Tea",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""},a);
const o=await x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:prod.id,quantity:1}]});
if(tab==="pos"){const cfg=(await x.api("/admin/pos","GET",undefined,a)).data.settings,id=crypto.randomUUID();let c=await x.api("/admin/pos","PUT",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},a);assert.equal(c.code,200);const opened=await x.api("/admin/pos","POST",{operation:"open",registerId:id,opening:1000,requestId:crypto.randomUUID()},a);assert.equal(opened.code,200)}
 if(tab==="support"){const cfg=(await x.api("/admin/support","GET",undefined,a)).data.policy;assert.equal((await x.api("/admin/support","PUT",{...cfg,enabled:true},a)).code,200)}
await x.api("/admin/orders/"+o.data.id+"/status","PATCH",{status:"Delivered"},a);
let bad=0,hits=0,done=0,armed=false;
const ctx=await browser.newContext({viewport:{width:1280,height:900},hasTouch:true});const p=await ctx.newPage();p.setDefaultTimeout(5000);
p.on("dialog",d=>d.accept());const errors=[],calls=[];p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>window.initial=s,initial);
 await p.context().route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.hostname==="www.googleapis.com"){hits++;await new Promise(r=>setTimeout(r,160));if(bad===1)return route.abort();return route.fulfill({status:bad||200,json:bad?{error:{message:bad===429?"quota":"temporary"}}:{lighthouseResult:{categories:{performance:{score:!armed?.91:armed===1?0:1}}}}})}
 if(tab==="healthSeo"&&!path.startsWith("/api/")&&!(["/admin","/bundle.css","/bundle.js"].includes(path))){
 if(path==='/sitemap.xml')return route.fulfill({contentType:"application/xml",body:'<urlset>'+Array.from({length:201},(_,i)=>'<url><loc>https://exec-qa02.example/store/qa02-alpha?product='+i+'</loc></url>').join('')+'</urlset>'});
 if(bad){await new Promise(r=>setTimeout(r,40));if(bad===1)return route.abort()}
 return route.fulfill({contentType:"text/html",status:bad||200,body:"<title>Tea</title>"})}
if(tab==="bulkSeo"&&path.endsWith("/seo/2"))return route.fulfill({status:409,json:{message:"Out of date"}});
if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 const target=armed&&path.startsWith("/api/admin/");
 if(!armed&&!calls.includes(path))calls.push(path);if(target&&bad){hits++;await new Promise(res=>setTimeout(res,180));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"QA retry"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(target&&out.code<300)done++;if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path==="/admin")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.goto("https://exec-qa02.example/admin#"+tab);await p.locator(".merchantMain").waitFor();await p.waitForTimeout(420);
const second=await p.context().newPage();await second.addInitScript(s=>window.initial=s,initial);await second.goto(p.url());await second.locator(".merchantMain").waitFor();await second.waitForTimeout(600);
const main=p.locator(".merchantMain"),title=async()=>(await main.innerText()).slice(0,68).replaceAll("\n"," ");
const click=name=>main.getByRole("button",{name,exact:true}).first().click(),wait=()=>p.waitForTimeout(530);
if(["ga","gtm"].includes(tab)){
 assert.equal(await p.evaluate(()=>{buy();return window.dataLayer?.length||0}),0);
 await p.evaluate(()=>{window.consent=true;dispatchEvent(new Event('buildzy-consent'));buy()});
 assert.equal(await p.evaluate(()=>JSON.stringify(dataLayer).includes("qa13")),true);
 assert.equal(await p.locator('script[data-buildzy-'+tab+']').count(),1);
 assert.equal(await p.evaluate(()=>{window.consent=false;dispatchEvent(new Event("buildzy-consent"));const n=dataLayer.length;buy();return n===dataLayer.length}),true)
}
if(tab==="campaignReport"){
 await p.getByLabel("Campaign code").fill("SAVE10");armed=true;for(const f of [1,409,429,503,0]){bad=f;await click("Load campaign report");await wait();assert.equal(await main.getByText("Export CSV").count(),f?0:1)}
 assert.equal(done,1);const [dl]=await Promise.all([p.waitForEvent("download"),click("Export CSV")]);const csv=await (await import("node:fs/promises")).readFile(await dl.path(),"utf8");assert.match(csv,/SAVE10/);assert.match(csv,/Redemptions/);await p.getByLabel("Campaign code").fill("EMPTY");await click("Load campaign report");await main.getByText("No matching campaigns.").waitFor()
}
if(tab==="performanceSeo"){
 const input=page=>page.locator("input[type=password]").first().fill("synthetic");
 const runNow=page=>page.getByRole("button",{name:"Force refresh",exact:true}).click();
 await input(p);await input(second);await runNow(p);await wait();assert.match(await main.innerText(),/91/);
 armed=2;await runNow(second);await wait();assert.match(await second.locator(".merchantMain").innerText(),/100/);
 for(let page of [p,second,p]){await runNow(page);await wait();await p.reload();await wait();await input(p);assert.match(await main.innerText(),/100/)}
}
if(tab==="healthSeo"){
 const runNow=async(page,f)=>{bad=f;await page.getByLabel('Maximum URLs').selectOption('25');await page.getByRole("button",{name:"Run audit",exact:true}).click();await page.getByText(/Scanned 25 URLs/).first().waitFor({timeout:22000});assert.match(await page.locator(".merchantMain").innerText(),new RegExp(String(f||200)))};
 await runNow(p,404);await runNow(second,0);await runNow(p,0);assert.doesNotMatch(await main.innerText(),/404/);await runNow(p,0)
}
await second.close();
if(tab==="bulkSeo"){await click("Select all");await wait();await main.getByLabel("New value").fill("Winter");await main.getByText(/Preview changes/).click();await click("Apply to 2 products");await wait();assert.match(await main.innerText(),/1 of 2 products updated/);console.log("BULK",(await main.innerText()).slice(-420).replaceAll("\n"," "));}
if(tab==="giftCards"){await main.getByLabel(/Gift card value/).fill("700");await main.locator("input[type=date]").first().fill("2099-01-01");await click("Generate gift card");await wait();assert.match(await main.innerText(),/2099-01-01/)}assert.equal(errors.length,0);console.log("OK UI",tab,hits)
}catch(e){console.log("FAIL",tab,e.message.replaceAll("\n"," ").slice(0,180),errors);failures++}finally{await p.close()}}
for(let i=0;i<tabs.length;i+=3)await Promise.all(tabs.slice(i,i+3).map(run));await browser.close();process.exitCode=failures?1:0;