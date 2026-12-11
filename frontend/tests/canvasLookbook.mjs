import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {cleanBuildzyCanvas} from "../../checkout-service/buildzyCanvas.mjs";

const entry=`
import React from "react";
import {createRoot} from "react-dom/client";
import {Admin} from "./src/Management.jsx";
import Store from "./src/Store.jsx";
import "./src/style.css";
createRoot(document.querySelector("#root")).render(location.pathname.startsWith("/store/")?<Store slug="lookbook-test"/>:<Admin settings={window.fixtureSettings} refresh={async()=>{}} logout={()=>{}}/>);
`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"canvas.js",
 loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>';
const origin="https://lookbook.example",path="/store/lookbook-test",photo=origin+"/look.svg";
const products=[{id:1,name:"Berry Lip Balm",category:"Beauty",price:900,salePrice:900,stock:10,imageUrl:photo},{id:2,name:"Rose Blush",category:"Beauty",price:1500,salePrice:1400,stock:10,imageUrl:photo}];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try{
 for(const width of [1360,390]){
  const ctx=await browser.newContext({viewport:{width,height:850},hasTouch:width<650});
  const brand={slug:"lookbook-test",name:"Lookbook Test",theme:"royal",homepage:{}},errors=[];
  let published;
  await ctx.route(origin+"/**",async route=>{
   const p=new URL(route.request().url()).pathname;
   if(p==="/admin"||p===path)return route.fulfill({contentType:"text/html",body:html});
   if(p==="/look.svg")return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="560" height="420"><rect width="560" height="420" fill="#efbfc5"/></svg>'});
   if(p==="/api/admin/brand"&&route.request().method()==="PUT"){
    const req=route.request().postDataJSON(),layout=JSON.parse(req.homepage.layout);
    published=cleanBuildzyCanvas(layout.canvas);
    brand.homepage={...req.homepage,layout:JSON.stringify({...layout,canvas:published})};return route.fulfill({json:{}});
   }
   if(p==="/api/admin/design-recovery")return route.fulfill({json:{revision:0,draft:null,library:[],versions:[]}});
   if(p==="/api/stores/lookbook-test")return route.fulfill({json:{brand,products,shipping:{},payments:[]}});
   if(p==="/api/admin/settings")return route.fulfill({json:{brand,config:{},version:1}});
   return route.fulfill({json:[]});
  });
  async function load(page,url){
    page.on("pageerror",err=>errors.push(err.message));page.on("dialog",d=>d.accept());
    page.setDefaultTimeout(8500);
    await page.goto(origin+url);await page.addStyleTag({content:css});await page.addScriptTag({content:js});
  }
  const editor=await ctx.newPage();
  await editor.addInitScript(data=>{window.fixtureSettings={brand:data,config:{},version:1};},brand);
  await load(editor,"/admin#launchStudio");
  await editor.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true}).click();
  const studio=editor.getByRole("main",{name:"Buildzy Canvas"}),toolbox=studio.getByRole("complementary",{name:"Toolbox"}),props=studio.getByRole("complementary",{name:"Properties"});
  if(width<650)await studio.getByRole("button",{name:"Mobile",exact:true}).click();
  await toolbox.getByRole("button",{name:"Shoppable lookbook",exact:true}).click();
  const source=props.getByLabel("Lookbook photo",{exact:true});
  await source.fill(photo);await source.blur();
  await props.getByLabel("Lookbook image description").fill("A lip and cheek set");
  await props.getByRole("button",{name:/Add shopping pin/}).click();
  await props.getByLabel("Pin product",{exact:true}).selectOption("1");
  await props.getByLabel("Pin horizontal position (%)",{exact:true}).fill("27");
  await props.getByRole("button",{name:/Add shopping pin/}).click();
  await props.getByLabel("Pin product",{exact:true}).selectOption("2");
  await props.getByLabel("Pin label",{exact:true}).fill("Rosy cheeks");
  await props.getByLabel("Pin description",{exact:true}).fill("The second item in this look.");
  const map=props.locator(".bzCanvasLookbookPlace");
  await map.locator("img").evaluate(img=>img.decode());
  const bb=await map.boundingBox();await map.click({position:{x:Math.round(bb.width*.7),y:Math.round(bb.height*.35)}});
  if(width<650&&await studio.getByRole("button",{name:"Close Properties",exact:true}).count())await studio.getByRole("button",{name:"Close Properties",exact:true}).click();
  await studio.getByRole("button",{name:"Preview",exact:true}).click();
  await studio.getByRole("button",{name:"Spot 2: Rosy cheeks"}).click();
  await studio.getByRole("heading",{name:"Rosy cheeks",exact:true}).waitFor();
  await studio.getByRole("button",{name:"Back to editing",exact:true}).click();
  await studio.getByRole("button",{name:"Publish design",exact:true}).click();
  await editor.waitForFunction(()=>document.body.textContent.includes("Store design published."));
  const pins=published.pages.home.blocks.find(b=>b.type==="lookbook").lookbook.pins;
  assert.deepEqual(pins.map(p=>p.product),[1,2]);
  assert.equal(pins[0].x,27);
  assert.ok(Math.abs(pins[1].x-70)<=2&&Math.abs(pins[1].y-35)<=2);
  const shop=await ctx.newPage();await load(shop,path);
  const lookbook=shop.locator(".bzCanvasLookbook");
  await lookbook.getByRole("button",{name:"Spot 2: Rosy cheeks"}).click();
  await lookbook.getByText("The second item in this look.").waitFor();
  assert.equal(await lookbook.getByRole("link",{name:"Shop this item"}).getAttribute("href"),path+"/products/2");
  await lookbook.getByRole("button",{name:"Berry Lip Balm",exact:true}).click();
  assert.equal(await lookbook.getByRole("link",{name:"Shop this item"}).getAttribute("href"),path+"/products/1");
  assert.equal(await lookbook.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),width>650?2:1);
  assert.deepEqual(errors,[]);
  console.log("Shoppable lookbook verified in Studio and storefront at "+width+"px");
  await ctx.close();
 }
}finally{await browser.close();}
