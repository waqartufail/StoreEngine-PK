import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {canvasProductsSettings,cleanBuildzyCanvas,cleanCanvasBlock} from "../../checkout-service/buildzyCanvas.mjs";

const productsBlock={id:"control-products",type:"products",label:"All blends"};
assert.equal(cleanCanvasBlock(productsBlock).productsPaging,undefined);
assert.deepEqual(canvasProductsSettings(productsBlock,{catalogLazyLoading:"on",catalogInitialCount:"n20"}),{lazy:true,batch:20});
assert.deepEqual(cleanCanvasBlock({...productsBlock,productsPaging:{lazy:true,batch:999}}).productsPaging,{lazy:true,batch:100});
assert.deepEqual(cleanCanvasBlock({...productsBlock,productsPaging:{lazy:1,batch:"4"}}).productsPaging,{lazy:false,batch:12});
assert.deepEqual(canvasProductsSettings({...productsBlock,productsPaging:{lazy:false,batch:5}},{catalogLazyLoading:"on",catalogInitialCount:"n20"}),{lazy:false,batch:5});
assert.equal(cleanCanvasBlock({type:"shelf",productsPaging:{lazy:true,batch:5}}).productsPaging,undefined);

const bundle=await build({stdin:{contents:`
import React from "react";
import {createRoot} from "react-dom/client";
import BuildzyVisualCanvas from "./src/BuildzyVisualCanvas.jsx";
import Store from "./src/Store.jsx";
import "./src/style.css";
import "./src/buildzyCanvas.css";
const root=createRoot(document.querySelector("#root"));
if(location.pathname.startsWith("/store/"))root.render(<Store slug="product-lazy-test"/>);
else {
 const brand=awaitBrand();
 root.render(<BuildzyVisualCanvas brand={brand} savedLayout={brand.homepage.layout} save={async layout=>{await fetch("/mock-publish",{method:"PUT",body:JSON.stringify(layout)});}} canvasExit={()=>{}}/>);
}
function awaitBrand(){return window.__productsLazyBrand;}
`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const products=Array.from({length:1000},(_,i)=>({id:i+1,name:"Blend "+(i+1)+" Large catalog product ".repeat(4),category:"Tea",salePrice:500,price:650,weightKg:.2,stock:9,variants:[],gallery:[]}));
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>';
const waitCount=(p,selector,n)=>p.waitForFunction(([selector,n])=>document.querySelectorAll(selector).length===n,[selector,n]);

try{
 for(const width of [1360,390]){
  const ctx=await browser.newContext({hasTouch:true,viewport:{width,height:760}});
  const page=await ctx.newPage(),errors=[];
  page.on("pageerror",err=>errors.push(err.message));page.on("dialog",d=>d.accept());
  const brand={slug:"product-lazy-test",name:"Lazy test",browserTitle:"Lazy test",theme:"royal",socialLinks:[],homepage:{layout:JSON.stringify({catalogLazyLoading:"off",canvas:{version:1,pages:{home:{blocks:[
   {id:"control-hero",type:"hero",label:"Tea",height:760},
   productsBlock
  ]}}}})}};
  let recovery={revision:0,draft:null,library:[],versions:[]};
  let lastPublish;
  const canonical=layout=>({...layout,canvas:cleanBuildzyCanvas(layout.canvas)});
  await ctx.route("https://canvas-lazy.example/**",async route=>{
   const {pathname}=new URL(route.request().url());
   if(pathname==="/admin"||pathname.startsWith("/store/"))return route.fulfill({contentType:"text/html",body:html});
   if(pathname==="/mock-publish"){
    lastPublish=canonical(JSON.parse(route.request().postData()));
    brand.homepage.layout=JSON.stringify(lastPublish);
    return route.fulfill({json:{}});
   }
   if(pathname==="/api/admin/design-recovery"){
    if(route.request().method()==="PUT"){
     const req=route.request().postDataJSON();
     recovery={...recovery,revision:recovery.revision+1,draft:{layout:canonical(req.draft.layout)}};
    }
    return route.fulfill({json:recovery});
   }
   if(pathname==="/api/stores/product-lazy-test")return route.fulfill({json:{brand,products,shipping:{includedWeight:5,baseCharge:150,extraPerKg:50},payments:[{name:"Cash on Delivery",kind:"cod",enabled:true}]}});
   return route.fulfill({json:[]});
  });
  async function load(p,path){
   await p.goto("https://canvas-lazy.example"+path);
   if(path==="/admin")await p.evaluate(brand=>{window.__productsLazyBrand=brand;},brand);
   await p.addStyleTag({content:css});await p.addScriptTag({content:js});
  }
  await load(page,"/admin");
  const inspector=page.getByRole("complementary",{name:"Properties"});
  await page.getByRole("navigation",{name:"Controls on this page"}).getByRole("button",{name:"Products · All blends",exact:true}).click();
  const checkbox=inspector.getByRole("checkbox",{name:"Lazy loading"});
  const batch=inspector.getByRole("spinbutton",{name:"Products per load"});
  assert.equal(await checkbox.isChecked(),false);
  assert.equal(await batch.count(),0);
  await checkbox.check();
  await batch.fill("28");
  await waitCount(page,".bzVisualGridCard",28);
  await batch.fill("5");
  await waitCount(page,".bzVisualGridCard",5);
  if(width<600)await page.getByRole("button",{name:"Close Properties",exact:true}).click();
  await page.getByRole("button",{name:"Load more products"}).click();
  await waitCount(page,".bzVisualGridCard",10);
  await page.getByRole("button",{name:/^Save draft$/i}).click();
  await page.getByText("Draft saved. Your live store is unchanged.",{exact:true}).first().waitFor();
  assert.deepEqual(recovery.draft.layout.canvas.pages.home.blocks[1].productsPaging,{lazy:true,batch:5});
  const publish=()=>page.getByRole("button",{name:/^Publish design$/i}).click();
  const enabledPublish=page.waitForResponse(r=>r.url().endsWith("/mock-publish")&&r.ok());
  await publish();
  await enabledPublish;
  assert.deepEqual(lastPublish.canvas.pages.home.blocks[1].productsPaging,{lazy:true,batch:5});
  const viewer=await ctx.newPage();viewer.on("pageerror",err=>errors.push(err.message));
  await load(viewer,"/store/product-lazy-test");
  const liveCards="#catalog article.product";
  await waitCount(viewer,liveCards,5);
  await viewer.locator("#catalog .bzProgressiveMore").scrollIntoViewIfNeeded();
  await viewer.waitForFunction(selector=>document.querySelectorAll(selector).length>=10,liveCards);
  await viewer.evaluate(()=>window.scrollTo(0,0));
  await viewer.close();
  // A separate shopper session with no IntersectionObserver keeps the accessible fallback.
  const manualViewer=await ctx.newPage();manualViewer.on("pageerror",err=>errors.push(err.message));
  await manualViewer.addInitScript(()=>{delete globalThis.IntersectionObserver;});
  await load(manualViewer,"/store/product-lazy-test");
  await waitCount(manualViewer,liveCards,5);
  await manualViewer.getByRole("button",{name:"Load more products"}).press("Enter");
  await waitCount(manualViewer,liveCards,10);
  await manualViewer.close();

  if(width<600)await page.getByRole("group",{name:"Editing panels"}).getByRole("button",{name:"Properties",exact:true}).click();
  await checkbox.uncheck();
  assert.equal(await batch.count(),0);
  if(width<600)await page.getByRole("button",{name:"Close Properties",exact:true}).click();
  const disabledPublish=page.waitForResponse(r=>r.url().endsWith("/mock-publish")&&r.ok());
  await publish();
  await disabledPublish;
  assert.deepEqual(lastPublish.canvas.pages.home.blocks[1].productsPaging,{lazy:false,batch:5});
  const allViewer=await ctx.newPage();allViewer.on("pageerror",err=>errors.push(err.message));
  await load(allViewer,"/store/product-lazy-test");
  await waitCount(allViewer,liveCards,1000);
const zoom=await ctx.newCDPSession(allViewer);for(const w of [320,360,390,768,1280,1920]){
 await allViewer.setViewportSize({width:w,height:820});
 for(const colorScheme of ["dark","light"]){
 await allViewer.emulateMedia({colorScheme});
 await allViewer.keyboard.press("Tab");
 await allViewer.touchscreen.tap(2,2);
 await zoom.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});
 assert.ok(await allViewer.evaluate(()=>document.activeElement!=null&&document.documentElement.scrollWidth<=innerWidth+2),String(w));
 await zoom.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});
 }}console.log("OK E2E-R022-C01 X06",width);
  assert.equal(await allViewer.getByRole("button",{name:"Load more products"}).count(),0);
  assert.deepEqual(errors,[]);
  console.log("Canvas Products batch, scroll, manual accessibility, save, publish, and off state verified at "+width+"px");
  await ctx.close();
 }
}finally{await browser.close();}
