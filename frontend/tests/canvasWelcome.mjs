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
  const [settings,setSettings]=useState({brand:{slug:"welcome-test",name:"Welcome Test",theme:"royal",homepage:{}},config:{},version:1});
  return <Admin settings={settings} refresh={async()=>setSettings(await api("/admin/settings"))} logout={()=>{}}/>;
}
window.NATUR_WALA_FIREBASE_API_KEY="fixture-api-key";
createRoot(document.querySelector("#root")).render(location.pathname.startsWith("/store/")?<Store slug="welcome-test" productId={product}/>:<Fixture/>);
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
    const brand={slug:"welcome-test",name:"Welcome Test",browserTitle:"Welcome Test",theme:"royal",banner:"",homepage:{},socialLinks:[]};
    let recovery={revision:0,draft:null,library:[],versions:[]},pushed=0;
    const getBrand=()=>({...brand,homepage:{...brand.homepage,marketingPopup:{title:"Existing promo",enabled:true,frequency:"session",version:1,pages:["home"],button:"Shop now"}}});
    await ctx.route("https://canvas.example/**",async route=>{
      const {pathname}=new URL(route.request().url()),method=route.request().method();
      if(pathname==="/admin"||pathname.startsWith("/store/"))return route.fulfill({contentType:"text/html",body:html});
      if(pathname==="/test.js")return route.fulfill({contentType:"application/javascript",body:js});
      if(pathname==="/test.css")return route.fulfill({contentType:"text/css",body:css});
      if(pathname==="/cover.svg")return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180"><rect width="240" height="180" fill="#7651c7"/></svg>'});
      if(pathname==="/api/stores/welcome-test")return route.fulfill({json:{brand:getBrand(),shipping:{includedWeight:5,baseCharge:150,extraPerKg:50},payments:[{name:"Cash on Delivery",kind:"cod",enabled:true}],products:[{id:1,name:"Sample tea",category:"Tea",salePrice:100,price:100,description:"A sample",weightKg:.2,stock:10,imageUrl:"https://canvas.example/cover.svg",variants:[],gallery:[]}] }});
      if(pathname==="/api/admin/settings")return route.fulfill({json:{brand,config:{},version:1+pushed}});
      if(pathname==="/api/admin/design-recovery"&&method==="PUT"){
        const body=route.request().postDataJSON();recovery={...recovery,...body,revision:recovery.revision+1};
      }
      if(pathname==="/api/admin/design-recovery")return route.fulfill({json:recovery});
      if(pathname==="/api/admin/brand"&&method==="PUT"){
        const req=route.request().postDataJSON(),layout=JSON.parse(req.homepage.layout);
        layout.canvas=cleanBuildzyCanvas(layout.canvas);
        assert.equal(layout.canvas.welcome.title,"Spring studio");
        assert.deepEqual(layout.canvas.welcome.pages,["home"]);
        brand.homepage={...req.homepage,layout:JSON.stringify(layout)};pushed++;
        return route.fulfill({json:{}});
      }
      if(pathname==="/api/admin/launch-studio")return route.fulfill({status:503,json:{message:"Guide disabled in fixture."}});
      return route.fulfill({json:[]});
    });
    await studio.goto("https://canvas.example/admin#launchStudio");
    await studio.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true}).click();
    const canvas=studio.getByRole("main",{name:"Buildzy Canvas"}),props=canvas.getByRole("complementary",{name:"Properties"});
    await canvas.getByRole("button",{name:"Welcome Popup",exact:true}).click();
    await props.getByLabel("Enable welcome popup").check();
    await props.getByLabel("Welcome heading").fill("Spring studio");
    await props.getByLabel("Welcome message").fill("Explore our spring collection.");
    await props.getByLabel("Welcome layout").selectOption("left");
    await props.getByLabel("Welcome photo",{exact:true}).fill("https://canvas.example/cover.svg");
    await props.getByLabel("Welcome photo",{exact:true}).press("Tab");
    await props.getByLabel("Welcome image description").fill("Spring artwork");
    await props.getByLabel("Welcome button text").fill("Shop the collection");
    await props.getByLabel("Welcome button link").fill("#catalog");
    await props.getByLabel("Welcome button link").press("Tab");
    await props.getByLabel("Welcome delay (seconds)").fill("1");
    await props.getByRole("button",{name:"Preview welcome popup",exact:true}).click();
    const preview=studio.getByRole("dialog",{name:"Spring studio",exact:true});
    await preview.getByRole("img",{name:"Spring artwork",exact:true}).waitFor();
    await preview.getByRole("button",{name:"Close welcome popup",exact:true}).click();
    assert.equal(pushed,0);
    await canvas.getByRole("button",{name:"Publish design",exact:true}).click();
    await canvas.getByText("Store design published.",{exact:true}).waitFor();assert.equal(pushed,1);
    const shop=watch(await ctx.newPage());await shop.goto("https://canvas.example/store/welcome-test");
    // Opening account during the welcome delay must not stack auto-open dialogs.
    await shop.getByRole("button",{name:"Sign In",exact:true}).click();
    const account=shop.getByRole("dialog",{name:"Sign in",exact:true});await account.waitFor();
    await shop.waitForTimeout(1200);
    assert.equal(await shop.locator("dialog[open]").count(),1);
    await shop.keyboard.press("Escape");await account.waitFor({state:"hidden"});
    const welcome=shop.getByRole("dialog",{name:"Spring studio",exact:true});await welcome.waitFor();
    assert.equal(await shop.locator("dialog[open]").count(),1);
    assert.equal(await welcome.getByRole("link",{name:"Shop the collection",exact:true}).getAttribute("href"),"#catalog");
    const columns=await welcome.locator(".bzWelcomePopupFrame").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length);
    assert.equal(columns,width>600?2:1);
    await welcome.getByRole("button",{name:"Continue shopping",exact:true}).click();
    const promo=shop.getByRole("dialog",{name:"Existing promo",exact:true});await promo.waitFor();
    assert.equal(await shop.locator("dialog[open]").count(),1);
    await promo.getByRole("button",{name:"Close promotion"}).click();
    await shop.reload();await shop.getByRole("button",{name:"Sign In",exact:true}).waitFor();
    await shop.waitForTimeout(1200);assert.equal(await shop.locator("dialog[open]").count(),0);
    const product=watch(await ctx.newPage());await product.goto("https://canvas.example/store/welcome-test/products/1");
    await product.getByRole("heading",{name:/Sample tea/}).first().waitFor();await product.waitForTimeout(1200);
    assert.equal(await product.locator("dialog[open]").count(),0);
    assert.deepEqual(errors,[]);await ctx.close();
    console.log("Merchant welcome controls, preview and published modal tested at "+width+"px");
  }
}finally{await browser.close();}
