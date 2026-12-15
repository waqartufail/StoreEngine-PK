import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import Store from "./src/Store.jsx";import "./src/style.css";import {direction,translator,visibleLanguages} from "./src/storeLocale";window.langTest=()=>[direction("ur"),direction("en"),translator("en",visibleLanguages())("missing","Original")];createRoot(document.getElementById("root")).render(<Store slug="qa02-alpha"/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;

 const admin=(path,body,m="PUT")=>x.api("/admin/"+path,m,body,a);
 for(let i=0;i<15;i++){const r=await admin("products",{name:"Tea "+i,stock:i===2?0:10,sku:"S"+i,category:i%2?"Green":"Black",price:500,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,published:i!==14,imageUrl:"",details:"**Fresh**",disclosures:"Return policy"},"POST");assert.equal(r.code,200)}
 const s=(await x.api("/admin/settings","GET",undefined,a)).data;
 const design={productLayout:"grid",catalogLazyLoading:"on",catalogInitialCount:"n5",stockFilter:"on",priceFilter:"on",cardTemplate:"compact",searchPosition:"catalog",featuredLayout:"horizontal"};
 const advancedStore={header:{layout:"two-row",sticky:true,mega:true},categories:{enabled:true,items:[{category:"Green",title:"Green category"},{category:"Empty",title:"No items"}]},collections:[{title:"Tea set",ids:[1,2],enabled:true}],wishlist:{enabled:true,page:true},discovery:{quick:true,recent:true,together:true,recentLimit:4,togetherRules:[{productId:1,ids:[2]}]},typography:{body:"serif",size:18},notFound:{title:"Custom missing"},animations:{rules:[{target:"hero",effect:"fade",duration:400}]},footer:{enabled:true,heading:"Company",links:[{label:"Help",url:"https://example.com/help"}],background:"#224466"}};
 const homepage={...s.brand.homepage,layout:JSON.stringify(design),heroTitle:"Harvest",storyTitle:"About Tea",storyText:"Fresh leaves",catalogTitle:"Selections",featuredIds:"1,2",featuredVisible:"on",collectionsVisible:"on",advancedStore};
 const result=await admin("brand",{...s.brand,version:s.version,homepage,languages:{default:"en",packs:{ur:{},en:{}}},socialLinks:[{label:"Facebook",url:"https://example.com/social"}]});assert.ok([200,204].includes(result.code));
 const tabs=["catalog","wishlist","language","public","categories","discovery","missing","mobile"];
async function run(tab){
const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(5000);
const errors=[],calls=[];p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>window.initial=s,initial);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path.startsWith("/store/"))return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.emulateMedia({reducedMotion:"reduce"});await p.goto("https://exec-qa02.example/store/qa02-alpha"+(tab==="missing"?"?page=missing":""));await p.waitForTimeout(1100);

 const body=p.locator("body"),catalog=p.locator("#catalog"),cards=catalog.locator("article.product"),get=()=>body.innerText();
 console.log("VIEW",tab,(await get()).replaceAll("\n"," ").slice(0,100),await cards.count());
 if(tab==="catalog"){assert.equal(await cards.count(),5);await p.locator("#catalog .bzProgressiveMore button").first().evaluate(e=>e.click());await p.waitForTimeout(500);assert.ok(await cards.count()>=10);assert.ok(!(await get()).includes("Tea 14"))}
 if(tab==="wishlist"){const k=catalog.locator(".bzWishButton").first();await k.tap();await p.waitForTimeout(400);await p.reload();await k.waitFor();await p.waitForTimeout(500);assert.match(await k.getAttribute("aria-label"),/Remove/);await k.tap();await p.waitForTimeout(200);assert.match(await k.getAttribute("aria-label"),/Add/)}
 if(tab==="language"){assert.deepEqual(await p.evaluate(()=>window.langTest()),["rtl","ltr","Original"]);await p.locator(".storeLang select").last().selectOption("ur");await p.waitForTimeout(400);await p.reload();await p.waitForTimeout(900);assert.equal(await p.locator("html").getAttribute("dir"),"rtl");assert.equal(await p.locator(".storeLang select").last().inputValue(),"ur")}
 if(tab==="mobile"){for(let width of [320,375,390,768,1280,1920]){await p.setViewportSize({width,height:810});await p.waitForTimeout(240);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width)}}
 if(tab==="public"){console.log("TEXT",(await get()).replaceAll("\n"," ").slice(-490));for(const str of ["Fresh leaves","Harvest","Tea set","Selections","Company"])assert.ok((await get()).includes(str),str);assert.ok(await p.locator('a[href="https://example.com/help"]').count());assert.equal(await p.locator('[data-section="story"] script').count(),0)}
 if(tab==="categories"){const a=p.locator(".bzAdvancedCategories a");assert.equal(await a.count(),2);await a.first().tap();await p.waitForTimeout(350);assert.ok(await cards.count()>0)}
 if(tab==="discovery"){const search=p.locator(".bzCatalogSearch input").first();await search.fill("Tea 10");await search.press("Enter");await p.waitForTimeout(400);assert.equal(await cards.count(),1);assert.ok((await catalog.innerText()).includes("Tea 10"))}
 if(tab==="missing")assert.ok((await get()).includes("Custom missing"));
 assert.equal(errors.length,0);console.log("PUBLIC",tab);
 }catch(e){console.log("FAIL",tab,e.message.split("\n")[0].slice(0,90),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i+=3)await Promise.all(tabs.slice(i,i+3).map(run));
await browser.close();process.exitCode=failures?1:0;