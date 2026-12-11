import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {cleanBuildzyCanvas} from "../../checkout-service/buildzyCanvas.mjs";

const entry=`
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {Admin} from "./src/Management.jsx";
import Store from "./src/Store.jsx";
import {api} from "./src/ui.jsx";
import "./src/style.css";
const product=location.pathname.endsWith("/products/1")?"1":undefined;
function Fixture(){
  const [settings,setSettings]=useState({brand:{slug:"routine-test",name:"Routine Test",theme:"royal",homepage:{}},config:{},version:1});
  return <Admin settings={settings} refresh={async()=>setSettings(await api("/admin/settings"))} logout={()=>{}}/>;
}
window.NATUR_WALA_FIREBASE_API_KEY="fixture-api-key";
createRoot(document.querySelector("#root")).render(location.pathname.startsWith("/store/")?<Store slug="routine-test" productId={product}/>:<Fixture/>);
`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"welcome.js",
  loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/test.css"><script src="/test.js"></script>';

try{
  for(const width of [1360,390]){
    const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce",hasTouch:width<600});
    const errors=[],watch=page=>{
      page.setDefaultTimeout(7000);page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());return page;
    };
    const studio=watch(await ctx.newPage());
    const brand={slug:"routine-test",name:"Routine Test",browserTitle:"Routine Test",theme:"royal",banner:"",homepage:{},socialLinks:[]};
    let recovery={revision:0,draft:null,library:[],versions:[]},pushed=0;
    const getBrand=()=>brand;
    await ctx.route("https://canvas.example/**",async route=>{
      const {pathname}=new URL(route.request().url()),method=route.request().method();
      if(pathname==="/admin"||pathname.startsWith("/store/"))return route.fulfill({contentType:"text/html",body:html});
      if(pathname==="/test.js")return route.fulfill({contentType:"application/javascript",body:js});
      if(pathname==="/test.css")return route.fulfill({contentType:"text/css",body:css});
      if(pathname==="/cover.svg")return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180"><rect width="240" height="180" fill="#7651c7"/></svg>'});
      if(pathname==="/api/stores/routine-test")return route.fulfill({json:{brand:getBrand(),shipping:{includedWeight:5,baseCharge:150,extraPerKg:50},payments:[{name:"Cash on Delivery",kind:"cod",enabled:true}],products:[{id:1,name:"Sample tea",category:"Tea",salePrice:100,price:100,description:"A sample",weightKg:.2,stock:10,imageUrl:"https://canvas.example/cover.svg",variants:[],gallery:[]}] }});
      if(pathname==="/api/admin/settings")return route.fulfill({json:{brand,config:{},version:1+pushed}});
      if(pathname==="/api/admin/design-recovery"&&method==="PUT"){
        const body=route.request().postDataJSON();recovery={...recovery,...body,revision:recovery.revision+1};
      }
      if(pathname==="/api/admin/design-recovery")return route.fulfill({json:recovery});
      if(pathname==="/api/admin/brand"&&method==="PUT"){
        const req=route.request().postDataJSON(),layout=JSON.parse(req.homepage.layout);
        layout.canvas=cleanBuildzyCanvas(layout.canvas);
        const routine=layout.canvas.pages.home.blocks.find(b=>b.type==="routine").routine;
        assert.deepEqual(routine.steps.map(s=>s.label),["Brew","Select tea"]);
        assert.equal(routine.steps[0].target,"product");assert.equal(routine.steps[1].target,"catalog");
        brand.homepage={...req.homepage,layout:JSON.stringify(layout)};pushed++;
        return route.fulfill({json:{}});
      }
      if(pathname==="/api/admin/launch-studio")return route.fulfill({status:503,json:{message:"Guide disabled in fixture."}});
      return route.fulfill({json:[]});
    });
    await studio.goto("https://canvas.example/admin#launchStudio");
    await studio.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true}).click();
    const canvas=studio.getByRole("main",{name:"Buildzy Canvas"}),props=canvas.getByRole("complementary",{name:"Properties"});

    await canvas.getByRole("button",{name:"Routine steps",exact:true}).click();
    await props.getByLabel("Routine layout",{exact:true}).selectOption("accordion");
    await props.getByRole("button",{name:"Add routine step",exact:true}).click();
    await props.locator("summary").getByText("Step 1: New step",{exact:true}).click();
    await props.getByLabel("Step 1 title",{exact:true}).fill("Select tea");
    await props.getByLabel("Step 1 button destination",{exact:true}).selectOption("catalog");
    await props.getByRole("button",{name:"Add routine step",exact:true}).click();
    await props.locator("summary").getByText("Step 2: New step",{exact:true}).click();
    await props.getByLabel("Step 2 title",{exact:true}).fill("Brew");
    await props.getByLabel("Step 2 description",{exact:true}).fill("Wait five minutes.");
    await props.getByLabel("Step 2 photo",{exact:true}).fill("https://canvas.example/cover.svg");
    await props.getByLabel("Step 2 photo",{exact:true}).press("Tab");
    await props.getByLabel("Step 2 image description",{exact:true}).fill("Tea preparation");
    await props.getByLabel("Step 2 button destination",{exact:true}).selectOption("product");
    await props.getByLabel("Step 2 product",{exact:true}).selectOption("1");
    await props.getByRole("button",{name:"Move Step 2 up",exact:true}).click();
    const editorRoutine=canvas.locator(".bzCanvasRoutine");
    await editorRoutine.getByText("Wait five minutes.").waitFor();
    assert.equal(pushed,0);
    await canvas.getByRole("button",{name:"Publish design",exact:true}).click();
    await canvas.getByText("Store design published.",{exact:true}).waitFor();assert.equal(pushed,1);
    const shop=watch(await ctx.newPage());await shop.goto("https://canvas.example/store/routine-test");
    const routine=shop.locator(".bzCanvasRoutine");
    await routine.getByRole("img",{name:"Tea preparation"}).waitFor();
    const productLink=routine.getByRole("link",{name:"Shop this step",exact:true});
    assert.equal(await productLink.getAttribute("href"),"/store/routine-test/products/1");
    await routine.getByRole("button",{name:/Step 2.*Select tea/}).click();
    await productLink.click();
    await shop.locator("#catalog").getByRole("heading",{name:"Products",exact:true}).waitFor();
    assert.equal(new URL(shop.url()).searchParams.get("catalog"),"1");
    assert.deepEqual(errors,[]);await ctx.close();
    console.log("Routine Steps edit, reorder, publish and shopping destinations verified at "+width+"px");
  }
}finally{await browser.close();}
