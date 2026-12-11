import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {canvasProductsSettings,cleanBuildzyCanvas} from "../../checkout-service/buildzyCanvas.mjs";

const productsBlock={id:"control-products",type:"products",label:"All blends"};
const shelfBlock={id:"control-shelf",type:"shelf",label:"Featured blends",shelf:{view:"rail",source:"manual",products:[1,2,3,4],desktop:3,mobile:1}};
const emptyShelf={id:"control-empty-shelf",type:"shelf",label:"Empty shelf",shelf:{source:"tag",tag:"never matches"}};

const bundle=await build({stdin:{contents:`
import React from "react";
import {createRoot} from "react-dom/client";
import BuildzyVisualCanvas from "./src/BuildzyVisualCanvas.jsx";
import Store from "./src/Store.jsx";
import "./src/style.css";
import "./src/buildzyCanvas.css";
const root=createRoot(document.querySelector("#root"));
if(location.pathname.startsWith("/store/"))root.render(<Store slug="card-selection-test"/>);
else {
 const brand=awaitBrand();
 root.render(<BuildzyVisualCanvas brand={brand} savedLayout={brand.homepage.layout} save={async layout=>{await fetch("/mock-publish",{method:"PUT",body:JSON.stringify(layout)});}} canvasExit={()=>{}}/>);
}
function awaitBrand(){return window.__cardSelectionBrand;}
`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const products=Array.from({length:8},(_,i)=>({id:i+1,name:"Blend "+(i+1),category:"Tea",salePrice:500,price:650,weightKg:.2,stock:9,variants:[],gallery:[]}));
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>';
try{
 for(const width of [1360,390]){
  const ctx=await browser.newContext({viewport:{width,height:760},hasTouch:width<900});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(8000);
  page.on("pageerror",err=>errors.push(err.message));page.on("dialog",d=>d.accept());
  const brand={slug:"card-selection-test",name:"Card selection test",browserTitle:"Card selection test",theme:"royal",socialLinks:[],homepage:{layout:JSON.stringify({catalogLazyLoading:"off",canvas:{version:1,pages:{home:{blocks:[
   {id:"control-hero",type:"hero",label:"Tea",height:760},
   productsBlock,shelfBlock,emptyShelf
  ]}}}})}};
  let recovery={revision:0,draft:null,library:[],versions:[]};
  let lastPublish;
  const canonical=layout=>({...layout,canvas:cleanBuildzyCanvas(layout.canvas)});
  await ctx.route("https://canvas-cards.example/**",async route=>{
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
   if(pathname==="/api/stores/card-selection-test")return route.fulfill({json:{brand,products,shipping:{includedWeight:5,baseCharge:150,extraPerKg:50},payments:[{name:"Cash on Delivery",kind:"cod",enabled:true}]}});
   return route.fulfill({json:[]});
  });
  async function load(p,path){
   await p.goto("https://canvas-cards.example"+path);
   if(path==="/admin")await p.evaluate(brand=>{window.__cardSelectionBrand=brand;},brand);
   await p.addStyleTag({content:css});await p.addScriptTag({content:js});
  }
  await load(page,"/admin");
  const inspector=page.getByRole("complementary",{name:"Properties"});
  const shelf=page.locator('[data-control-id="control-shelf"]');
  const productsGrid=page.locator('[data-control-id="control-products"]');
  const editShelfCard=shelf.getByRole("button",{name:"Edit product card style: Blend 3 in Featured blends",exact:true});
  const shape=inspector.getByLabel("Shape",{exact:true});
  const scope=inspector.getByLabel("Style applies to",{exact:true});
  const styleCard=(scope,product)=>scope.locator(".bzVisualGridCard").filter({has:page.getByRole("button",{name:new RegExp("Edit product card style: "+product+" in ")})}).locator("article.bzCanvasProduct");
  const assertShape=async(card,shape)=>card.waitFor({state:"attached"}).then(async()=>assert.equal(await card.getAttribute("data-shape"),shape));

  await editShelfCard.waitFor();
  if(width>900)await page.getByRole("button",{name:"Focus on Canvas",exact:true}).click();
  // Keyboard selection on desktop and touch-sized explicit control on mobile.
  if(width>900)await editShelfCard.press("Enter");else await editShelfCard.tap();
  await inspector.getByRole("heading",{name:"Product card",exact:true}).waitFor();
  assert.equal(await inspector.getByText("Blend 3 · Row "+(width>900?"1, column 3":"3, column 1"),{exact:true}).count(),1);
  assert.equal(await inspector.getByText(/styles are shared across the store/).count(),1);
  assert.equal(await inspector.getByLabel("Cards per row · Desktop",{exact:true}).count(),0);
  assert.equal(await editShelfCard.getAttribute("aria-pressed"),"true");
  const defaultShape=await shape.inputValue();
  await shape.selectOption("circle");
  await assertShape(styleCard(shelf,"Blend 3"),"circle");
  await assertShape(styleCard(productsGrid,"Blend 3"),"circle");

  await scope.selectOption("row");
  assert.equal(await inspector.getByRole("spinbutton",{name:"Row number"}).inputValue(),width>900?"1":"3");
  await shape.selectOption("square");
  await assertShape(styleCard(shelf,"Blend 3"),"square");
  await scope.selectOption("column");
  assert.equal(await inspector.getByLabel("Column number",{exact:true}).inputValue(),width>900?"3":"1");

  if(width<900)await page.getByRole("button",{name:"Close Properties",exact:true}).click();
  await page.getByRole("button",{name:"Undo",exact:true}).click();
  await assertShape(styleCard(shelf,"Blend 3"),"circle");
  await page.getByRole("button",{name:"Redo",exact:true}).click();
  await assertShape(styleCard(shelf,"Blend 3"),"square");

  await productsGrid.getByRole("button",{name:"Edit product card style: Blend 3 in All blends",exact:true}).click();
  assert.equal(await inspector.getByText("All blends",{exact:true}).count(),1);
  await inspector.getByLabel("Cards per row · Desktop",{exact:true}).waitFor();
  if(width<900)await page.getByRole("button",{name:"Close Properties",exact:true}).click();
  await page.getByRole("navigation",{name:"Controls on this page"}).getByRole("button",{name:"Product shelf · Empty shelf",exact:true}).click();
  await inspector.getByRole("button",{name:"Edit product card style",exact:true}).click();
  await inspector.getByRole("heading",{name:"Product card",exact:true}).waitFor();
  await inspector.getByRole("button",{name:"Edit this shelf’s layout",exact:true}).click();
  await inspector.getByRole("heading",{name:"Product shelf",exact:true}).waitFor();
  if(width<900)await page.getByRole("button",{name:"Close Properties",exact:true}).click();

  await page.getByRole("button",{name:"Preview",exact:true}).click();
  assert.equal(await page.getByRole("button",{name:/Edit product card style:/}).count(),0);
  await shelf.locator(".bzCanvasProduct[data-shape='square']").first().waitFor();
  await page.getByRole("button",{name:"Back to editing",exact:true}).click();

  await page.getByRole("button",{name:"Save draft",exact:true}).click();
  await page.getByText("Draft saved. Your live store is unchanged.",{exact:true}).first().waitFor();
  assert.equal(recovery.draft.layout.canvas.card.shape,"circle");
  assert.equal(recovery.draft.layout.canvas.card.rules[width>900?"row:1":"row:3"].shape,"square");
  assert.equal(JSON.parse(brand.homepage.layout).canvas.card?.shape,undefined);
  const published=page.waitForResponse(r=>r.url().endsWith("/mock-publish")&&r.ok());
  await page.getByRole("button",{name:"Publish design",exact:true}).click();
  await published;
  assert.notEqual(lastPublish.canvas.card.shape,defaultShape);
  const viewer=await ctx.newPage();viewer.on("pageerror",err=>errors.push(err.message));
  await load(viewer,"/store/card-selection-test");
  await viewer.locator(".bzCanvasRetail .bzCanvasShelfItem").nth(2).locator("article[data-shape='square']").waitFor();
  assert.equal(await viewer.getByRole("button",{name:/Edit product card style:/}).count(),0);
  assert.deepEqual(errors,[]);
  console.log("Canvas card selection, responsive scope, undo/redo, preview + draft + published shelf verified at "+width+"px");
  await ctx.close();
 }
}finally{await browser.close();}
