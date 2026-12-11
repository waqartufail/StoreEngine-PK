import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const template=await readFile(process.env.PREVIEW_TEMPLATE||new URL("../public/store-template.html",import.meta.url),"utf8");
const bundle=await build({
  stdin:{contents:`
    import React from "react";
    import {createRoot} from "react-dom/client";
    import {Admin} from "./src/Management.jsx";
    import "./src/style.css";
    createRoot(document.getElementById("root")).render(
      <Admin settings={window.fixture} refresh={async()=>{}} logout={()=>{}}/>
    );
  `,loader:"jsx",resolveDir:process.cwd()},
  bundle:true,write:false,outfile:"test.js",
  loader:{".png":"dataurl",".webp":"dataurl",".svg":"dataurl",".jpg":"dataurl"},
  define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"},
});
const js=bundle.outputFiles.find(f=>f.path.endsWith(".js")).text;
const css=bundle.outputFiles.find(f=>f.path.endsWith(".css")).text;
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/test.css"><script src="/test.js"></script>';
const products=[
  {id:1,name:"Limited Tea",tags:["Limited Edition"],category:"Tea",price:400,salePrice:400,stock:5,variants:[],gallery:[]},
  {id:2,name:"Everyday Tea",tags:[],category:"Tea",price:250,salePrice:250,stock:7,variants:[],gallery:[]},
];
const card={shape:"circle",frontTitle:true,badgeOne:{enabled:true,label:"Studio Exclusive",shape:"wrapped",tag:"Limited Edition"}};
const pages={"page-about":{title:"About us",published:true}};
const menu={enabled:true,items:[{kind:"page",label:"About us",value:"page-about"}]};
const headerActions=[{id:"action-shop",label:"Shop",behavior:"dropdown",menu:{items:[{id:"item-all",label:"Shop all",target:"catalog"}]}}];
const home={blocks:[{id:"control-tagged-teas",type:"shelf",label:"Limited teas",shelf:{source:"tag",tag:"Limited Edition",limit:2}}]};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try {
  for (const [mode,width] of [["card",1360],["menu",1360],["combined",390],["legacy",390]]) {
    const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<500});
    const canvas=mode==="legacy"?undefined:{
      version:1,pages:mode==="menu"?{}:{home},card:mode==="menu"?undefined:card,
      ...(mode==="combined"?{menu,headerActions}:mode==="menu"?{menu}:{}),
    };
    const brand={slug:"preview-test",name:"Designer Preview QA",theme:"royal",homepage:{layout:JSON.stringify({pages,canvas})},socialLinks:[]};
    await context.addInitScript(settings=>{window.fixture=settings;},{brand,config:{},version:1});
    const errors=[],unexpected=[];
    await context.route("https://designer.test/**", async route=>{
      const path=new URL(route.request().url()).pathname;
      if(route.request().method()!=="GET"){
        unexpected.push(path);
        return route.fulfill({status:405,json:{message:"Test preview is read-only"}});
      }
      if(path==="/admin")return route.fulfill({contentType:"text/html",body:html});
      if(path==="/test.js")return route.fulfill({contentType:"application/javascript",body:js});
      if(path==="/test.css")return route.fulfill({contentType:"text/css",body:css});
      if(path==="/store-template.html")return route.fulfill({contentType:"text/html",body:template});
      if(path==="/api/stores/preview-test")return route.fulfill({json:{brand,shipping:{baseCharge:100,includedWeight:2,extraPerKg:50},payments:[{name:"Cash on Delivery",kind:"cod",enabled:true}],products}});
      if(path==="/api/admin/design-recovery")return route.fulfill({json:{revision:0,draft:null,library:[],versions:[]}});
      return route.fulfill({json:[]});
    });
    const admin=await context.newPage();
    admin.setDefaultTimeout(10000);
    admin.on("pageerror",e=>errors.push(e.message));
    await admin.goto("https://designer.test/admin#designer");
    await admin.getByRole("tab",{name:"Universal Design Editor"}).waitFor();
    async function checkPreview(container){
      const iframe=container.locator('iframe[title="Store layout preview"]');
      assert.equal(await iframe.getAttribute("sandbox"),"allow-scripts");
      const frame=iframe.contentFrame();
      const product=mode==="card"||mode==="combined"?frame.locator('.bzCanvasProduct[aria-label="Limited Tea"]'):frame.locator(".product").filter({hasText:"Limited Tea"});
      await product.first().or(frame.getByText(/^Preview rendering failed:/)).first().waitFor({state:"attached"});
      assert.deepEqual(errors,[],mode+" must render inside a sandboxed srcdoc");
      await product.first().waitFor();
      if(mode==="combined"){
        assert.equal(await frame.locator(".bzCanvasProduct").count(),1,"Tagged shelf should show only the product with the configured tag");
        await frame.getByText("Studio Exclusive",{exact:true}).waitFor();
        await frame.getByText("Shop",{exact:true}).waitFor();
      }
      if(mode==="menu"||mode==="combined")
        assert.match(await frame.locator('a.shopMenuLink').filter({hasText:"About us"}).getAttribute("href"),/\?page=page-about/);
    }
    await checkPreview(admin);
    if(width<500)await admin.getByRole("button",{name:"Mobile",exact:true}).click();
    await admin.getByRole("button",{name:"Open preview",exact:true}).click();
    await checkPreview(admin.getByRole("dialog",{name:"Store preview"}));
    assert.deepEqual(unexpected,[]);
    console.log(`Design Studio ${mode} preview at ${width}px: inline and expanded passed`);
    await context.close();
  }
} finally {
  await browser.close();
}
