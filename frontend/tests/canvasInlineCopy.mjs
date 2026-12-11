import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {cleanBuildzyCanvas} from "../../checkout-service/buildzyCanvas.mjs";

const bundle=await build({stdin:{contents:`
 import React from "react";
 import {createRoot} from "react-dom/client";
 import BuildzyVisualCanvas from "./src/BuildzyVisualCanvas.jsx";
 import Store from "./src/Store.jsx";
 import "./src/style.css";
 import "./src/buildzyCanvas.css";
 const root=createRoot(document.querySelector("#root"));
 if(location.pathname.startsWith("/store/"))root.render(<Store slug="inline-copy-test"/>);
 else {
  const brand=window.__inlineBrand;
  root.render(<BuildzyVisualCanvas brand={brand} savedLayout={brand.homepage.layout} canvasExit={()=>{}} save={async layout=>{await fetch("/mock-publish",{method:"PUT",body:JSON.stringify(layout)});}}/>);
 }
 `,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",
 loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try{
 for(const width of [1360,390]){
  const ctx=await browser.newContext({viewport:{width,height:840},hasTouch:width<600});
  const page=await ctx.newPage(),errors=[];
  page.on("pageerror",err=>errors.push(err.message));page.on("dialog",d=>d.accept());
  const brand={slug:"inline-copy-test",name:"Tea Atelier",theme:"royal",socialLinks:[],homepage:{footerText:"Older footer wording",layout:JSON.stringify({canvas:{version:1,pages:{home:{blocks:[
   {id:"control-hero",type:"hero",label:"Original campaign",text:"<!--buildzy-rich-v1--><p><strong>Bold seasonal copy</strong></p>",action:"Shop tea",href:"#catalog",composition:"text"},
   {id:"control-button",type:"button",label:"Button",action:"Original button",href:"#catalog",button:{style:"filled"}},
   {id:"control-tiles",type:"tiles",label:"Categories",tiles:{view:"grid",items:[{id:"tile-tea",label:"Black tea",text:"Rich and bold",action:"Browse",href:"#catalog"}]}},
   {id:"control-footer",type:"footer",label:"Get in touch",text:"Questions welcome"},
  ]}}}})}};
  let recovery={revision:0,draft:null,library:[],versions:[]},lastPublish;
  const canonical=layout=>({...layout,canvas:cleanBuildzyCanvas(layout.canvas)});
  await ctx.route("https://inline-copy.example/**",async route=>{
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
   if(pathname==="/api/stores/inline-copy-test")return route.fulfill({json:{brand,products:[],shipping:{includedWeight:5,baseCharge:150,extraPerKg:50},payments:[{name:"Cash on Delivery",kind:"cod",enabled:true}]}});
   return route.fulfill({json:[]});
  });
  async function load(p,path){
   await p.goto("https://inline-copy.example"+path);
   if(path==="/admin")await p.evaluate(brand=>{window.__inlineBrand=brand;},brand);
   await p.addStyleTag({content:css});await p.addScriptTag({content:js});
  }
  await load(page,"/admin");
  const editor=page.getByRole("dialog",{name:"Edit text on canvas"});
  const stage=page.getByRole("region",{name:"Page canvas"});
  const hero=stage.locator('[data-control-id="control-hero"]'),button=stage.locator('[data-control-id="control-button"]');
  const tiles=stage.locator('[data-control-id="control-tiles"]'),footer=stage.locator('[data-control-id="control-footer"]');
  const firstTitle=hero.locator('[data-bz-inline-copy="label"]');
  await firstTitle.dblclick();
  await editor.getByRole("textbox",{name:"Title",exact:true}).fill("Fresh tea season");
  await editor.getByRole("combobox",{name:"Text to edit"}).selectOption("text");
  const rich=editor.getByRole("textbox",{name:"Section text"});
  assert.equal(await rich.locator("strong").textContent(),"Bold seasonal copy");
  await rich.locator("strong").evaluate(el=>{
   el.textContent="Bold text stays formatted";
   el.closest('[contenteditable="true"]').dispatchEvent(new InputEvent("input",{bubbles:true}));
  });
  await editor.getByRole("button",{name:"Apply text"}).click();
  await hero.getByRole("heading",{name:"Fresh tea season"}).waitFor();
  await hero.getByText("Bold text stays formatted",{exact:true}).waitFor();
  await editor.waitFor({state:"hidden"});
  const studioTools=page.getByRole("group",{name:"Studio tools"});
  await studioTools.getByRole("button",{name:"Undo",exact:true}).click();
  await hero.getByRole("heading",{name:"Original campaign"}).waitFor();
  await studioTools.getByRole("button",{name:"Redo",exact:true}).click();
  await hero.getByRole("heading",{name:"Fresh tea season"}).waitFor();
  await button.getByText("Original button",{exact:true}).click();
  await button.getByRole("button",{name:"Edit text",exact:true}).click();
  await editor.getByRole("textbox",{name:"Button text",exact:true}).fill("Shop new arrivals");
  await editor.getByRole("button",{name:"Apply text"}).click();
  await button.getByText("Shop new arrivals",{exact:true}).waitFor();
  await tiles.locator('[data-bz-inline-copy="tiles.items.tile-tea.label"]').dblclick();
  await editor.getByRole("textbox",{name:"Tile heading 1",exact:true}).fill("Explore black tea");
  await editor.getByRole("button",{name:"Apply text"}).click();
  await tiles.getByRole("heading",{name:"Explore black tea"}).waitFor();
  await footer.locator('[data-bz-inline-copy="label"]').dblclick();
  await editor.getByRole("textbox",{name:"Title",exact:true}).fill("Discard this");
  await page.keyboard.press("Escape");
  await editor.waitFor({state:"hidden"});
  await footer.getByRole("heading",{name:"Get in touch"}).waitFor();
  const storeFooter=stage.locator(".bzVisualStoreFooter");
  await storeFooter.locator('[data-bz-inline-copy="message"]').dblclick();
  await editor.getByRole("textbox",{name:"Footer message",exact:true}).fill("Tea packed with care");
  await editor.getByRole("button",{name:"Apply text"}).click();
  await storeFooter.getByText("Tea packed with care",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Preview",exact:true}).click();
  assert.equal(await stage.locator("[data-bz-inline-copy]").count(),0);
  await page.getByRole("button",{name:"Back to editing",exact:true}).click();
  await page.getByRole("combobox",{name:"Page",exact:true}).selectOption("bag");
  const cart=stage.getByRole("region",{name:"Cart preview"});
  await cart.getByRole("button",{name:"Edit cart text",exact:true}).click();
  await editor.getByRole("textbox",{name:"Cart heading",exact:true}).fill("Your tea basket");
  await editor.getByRole("button",{name:"Apply text"}).click();
  await cart.getByRole("heading",{name:"Your tea basket (1)"}).waitFor();

  await page.getByRole("button",{name:/^Save draft$/i}).click();
  await page.getByText("Draft saved. Your live store is unchanged.",{exact:true}).first().waitFor();
  const saved=recovery.draft.layout.canvas.pages.home.blocks;
  assert.equal(saved[0].label,"Fresh tea season");
  assert.match(saved[0].text,/<strong>Bold text stays formatted<\/strong>/);
  assert.equal(saved[1].action,"Shop new arrivals");
  assert.equal(saved[2].tiles.items[0].label,"Explore black tea");
  assert.equal(saved[3].label,"Get in touch");
  assert.equal(recovery.draft.layout.canvas.cart.title,"Your tea basket");
  assert.equal(recovery.draft.layout.canvas.footerCopy.message,"Tea packed with care");
  const published=page.waitForResponse(r=>r.url().endsWith("/mock-publish")&&r.ok());
  await page.getByRole("button",{name:/^Publish design$/i}).click();await published;
  assert.equal(lastPublish.canvas.cart.title,"Your tea basket");
  const shopper=await ctx.newPage();shopper.on("pageerror",err=>errors.push(err.message));
  await load(shopper,"/store/inline-copy-test");
  await shopper.getByRole("heading",{name:"Fresh tea season",exact:true}).waitFor();
  await shopper.getByRole("heading",{name:"Explore black tea",exact:true}).waitFor();
  await shopper.getByRole("link",{name:"Shop new arrivals",exact:true}).waitFor();
  await shopper.getByText("Tea packed with care",{exact:true}).waitFor();
  assert.equal(await shopper.locator("[data-bz-inline-copy]").count(),0);
  assert.deepEqual(errors,[]);
  console.log("Canvas inline copy, formatting, cancel/undo, draft and published storefront verified at "+width+"px");
  await ctx.close();
 }
}finally{await browser.close();}
