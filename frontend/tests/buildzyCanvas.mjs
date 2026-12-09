import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const entry=String.raw`
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {Admin} from "./src/Management.jsx";
import {api} from "./src/ui.jsx";
import "./src/style.css";
function Fixture(){
  const [settings,setSettings]=useState({brand:{slug:"canvas-test",name:"Canvas Test",theme:"royal",homepage:{}},config:{},version:1});
  return <Admin settings={settings} refresh={async()=>setSettings(await api("/admin/settings"))} logout={()=>{}}/>;
}
createRoot(document.querySelector("#root")).render(<Fixture/>);
`;
const bundle=await build({
  stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},
  bundle:true,write:false,outfile:"canvas.js",
  loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},
  define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"},
});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text;
const css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try{
  for(const width of [1360,390]){
    const page=await browser.newPage({viewport:{width,height:900}});
    page.setDefaultTimeout(6500);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("dialog",dialog=>dialog.type()==="prompt"?dialog.accept("Canvas test section"):dialog.accept());
    const brand={slug:"canvas-test",name:"Canvas Test",theme:"royal",homepage:{}};
    let recovery={revision:0,draft:null,library:[],versions:[]};
    let throwSave=true,publishes=0;
    await page.route("https://canvas.example/**",async route=>{
      const {pathname}=new URL(route.request().url());
      const method=route.request().method();
      if(pathname==="/admin")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>'});
      if(pathname==="/store-template.html")return route.fulfill({contentType:"text/html",body:'<!doctype html><html><head></head><body><script type="application/json" id="catalog-data">{}</script><p>Canvas fixture storefront</p></body></html>'});
      if(pathname==="/api/stores/canvas-test")return route.fulfill({json:{brand,shipping:{},payments:[],products:[]}});
      if(pathname==="/api/admin/design-recovery"){
        if(method==="PUT"){
          if(throwSave){throwSave=false;return route.fulfill({status:503,json:{message:"Simulated save failure"}});}
          const req=route.request().postDataJSON();
          assert.equal(req.revision,recovery.revision);
          recovery={...recovery,draft:req.draft,library:req.library,revision:1+recovery.revision};
        }
        return route.fulfill({json:recovery});
      }
      if(pathname==="/api/admin/brand"&&method==="PUT"){
        const req=route.request().postDataJSON();
        assert.equal(req.version,1);
        assert.ok(Object.values(JSON.parse(req.homepage.layout).blocks).some(b=>b.title==="Canvas test section"));
        brand.homepage=req.homepage;
        publishes++;
        return route.fulfill({json:{}});
      }
      if(pathname==="/api/admin/settings")return route.fulfill({json:{brand,config:{},version:2}});
      if(pathname==="/api/admin/launch-studio")return route.fulfill({status:503,json:{message:"The guided wizard is intentionally unavailable in this fixture."}});
      return route.fulfill({json:[]});
    });
    await page.goto("https://canvas.example/admin#launchStudio");
    await page.addStyleTag({content:css});
    await page.addScriptTag({content:js});
    const shell=page.locator(".merchantShell");
    const launcher=page.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true});
    const canvas=page.getByRole("main",{name:"Buildzy Canvas"});
    const exit=canvas.getByRole("button",{name:"Exit Studio",exact:true});
    await launcher.click();
    await exit.waitFor();
    await page.frameLocator(".bzCanvasWorkspace iframe").getByText("Canvas fixture storefront").waitFor();
    assert.ok(await shell.isHidden());
    assert.ok(await page.locator("#merchant-navigation").isHidden());
    assert.equal(await exit.evaluate(el=>document.activeElement===el),true);
    assert.ok(await canvas.evaluate(el=>el.getBoundingClientRect().width>=document.documentElement.clientWidth-1));
    await canvas.getByRole("button",{name:"Checkout",exact:true}).click();
    await canvas.locator("label").filter({hasText:/^Checkout mode/}).locator("select").waitFor();
    await canvas.getByRole("button",{name:"Storefront",exact:true}).click();
    await exit.click();
    await launcher.waitFor();
    await page.waitForFunction(()=>document.activeElement===document.querySelector(".bzCanvasLaunchCard button"));
    assert.ok(await shell.isVisible());
    assert.match(page.url(),/#launchStudio$/);
    await launcher.click();
    const add=async()=>{
      await canvas.getByRole("button",{name:"Add custom section",exact:true}).click();
      await canvas.getByText("Unsaved edits",{exact:true}).waitFor();
    };
    await add();
    await exit.click();
    const prompt=page.getByRole("dialog",{name:"Exit with unsaved edits?"});
    await prompt.getByRole("button",{name:"Stay in Studio"}).click();
    assert.ok(await canvas.isVisible());
    await exit.click();
    const save=prompt.getByRole("button",{name:"Save draft and exit"});
    await save.click();
    await prompt.getByRole("alert").waitFor();
    assert.ok(await prompt.isVisible());
    assert.equal(recovery.draft,null);
    await save.click();
    await launcher.waitFor();
    assert.equal(recovery.revision,1);
    assert.equal(publishes,0);
    await launcher.click();
    await canvas.getByRole("button",{name:"Resume saved draft"}).click();
    await canvas.getByText("Draft saved",{exact:true}).waitFor();
    await canvas.getByRole("button",{name:"Publish design"}).click();
    await canvas.getByText("Store design published.",{exact:true}).waitFor();
    assert.equal(publishes,1);
    await exit.click();
    await launcher.waitFor();
    await launcher.click();
    await add();
    await exit.click();
    await prompt.getByRole("button",{name:"Discard edits"}).click();
    await launcher.waitFor();
    assert.ok(await shell.isVisible());
    assert.equal(recovery.revision,1);
    assert.equal(publishes,1);
    assert.deepEqual(errors,[]);
    console.log("Buildzy Canvas launch, checkout, save failure, resume, publish and exit verified at "+width+"px");
    await page.close();
  }
}finally{await browser.close();}
