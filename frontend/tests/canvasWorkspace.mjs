import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const buildResult=await build({stdin:{contents:`
 import React from "react";
 import {createRoot} from "react-dom/client";
 import BuildzyVisualCanvas from "./src/BuildzyVisualCanvas.jsx";
 import "./src/style.css";
 import "./src/buildzyCanvas.css";
 const brand={slug:"workspace-test",name:"Nature Wala",theme:"royal",homepage:{}};
 createRoot(document.querySelector("#root")).render(<BuildzyVisualCanvas brand={brand} save={()=>{}} canvasExit={()=>{}}/>);
 `,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"canvas.js",
 loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},
 define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=buildResult.outputFiles.find(x=>x.path.endsWith(".js")).text;
const css=buildResult.outputFiles.find(x=>x.path.endsWith(".css")).text;
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/canvas.css"><script src="/canvas.js"></script>';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try{
 for(const width of [1360,1024,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},hasTouch:width<600});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await ctx.route("https://workspace.example/**",route=>{
   const p=new URL(route.request().url()).pathname;
   if(p==="/admin")return route.fulfill({contentType:"text/html",body:html});
   if(p==="/canvas.css")return route.fulfill({contentType:"text/css",body:css});
   if(p==="/canvas.js")return route.fulfill({contentType:"application/javascript",body:js});
   if(p==="/api/admin/design-recovery")return route.fulfill({json:{revision:0,library:[],versions:[]}});
   return route.fulfill({json:{products:[]}});
  });
  await page.goto("https://workspace.example/admin");
  const studio=page.getByRole("main",{name:"Buildzy Canvas"}),toolbox=studio.getByRole("complementary",{name:"Toolbox",exact:true}),props=studio.getByRole("complementary",{name:"Properties",exact:true}),canvas=studio.getByRole("region",{name:"Page canvas"});
  await canvas.getByRole("button",{name:/Start with a blank page/}).waitFor();
  const tools=studio.getByRole("group",{name:"Studio tools",exact:true});
  const draftTools=studio.getByRole("group",{name:"Page and draft tools",exact:true});
  const firstControls=["Exit Studio","Desktop","Mobile","Undo","Redo","Business Templates"].map(name=>tools.getByRole("button",{name,exact:true}));
  const secondControls=[draftTools.getByRole("combobox",{name:"Page",exact:true}),...["Focus on Canvas","Preview","Save draft","Resume draft","Publish design"].map(name=>draftTools.getByRole("button",{name,exact:true}))];
  assert.equal(await tools.getByRole("button").count(),6);
  assert.equal(await draftTools.getByRole("button").count(),5);
  assert.equal(await draftTools.getByRole("button",{name:"Resume draft",exact:true}).isDisabled(),true);
  const controlsBoxes=await Promise.all([...firstControls,...secondControls].map(control=>control.boundingBox()));
  assert.ok(controlsBoxes.every(box=>box&&box.x>=0&&box.x+box.width<=width+1),"Every toolbar action fits the viewport");
  for(const controls of [controlsBoxes.slice(0,6),controlsBoxes.slice(6)]){
   if(width>900)assert.ok(controls.every((box,i)=>!i||box.x>controls[i-1].x)&&controls.every(box=>Math.abs(box.y+box.height/2-controls[0].y-controls[0].height/2)<4));
  }
  assert.ok(Math.max(...controlsBoxes.slice(0,6).map(b=>b.y+b.height))<Math.min(...controlsBoxes.slice(6).map(b=>b.y)),"Page and draft controls appear below the Studio controls");
  const first=await canvas.boundingBox();
  assert.ok(first.y<(width>900?230:340),"Editing chrome leaves room to see the storefront");
  if(width>900){
   assert.ok(first.width/width>.55,"The edit canvas uses most of the workspace");
   const panels=studio.getByRole("group",{name:"Workspace panels"});
   await panels.getByRole("button",{name:"Toolbox",exact:true}).click();
   assert.ok(await toolbox.isHidden());
   assert.ok((await canvas.boundingBox()).width>first.width+130);
   await panels.getByRole("button",{name:"Toolbox",exact:true}).click();
   await panels.getByRole("button",{name:"Properties",exact:true}).click();
   assert.ok(await props.isHidden());
   await panels.getByRole("button",{name:"Properties",exact:true}).click();
  }else{
   assert.ok(first.width/width>.90);
   assert.ok(first.y<(await toolbox.boundingBox()).y,"Mobile opens with the canvas before toolbox content");
  }
  await studio.getByRole("button",{name:"Focus on Canvas",exact:true}).click();
  assert.ok(await toolbox.isHidden()&&await props.isHidden());
  assert.ok((await canvas.boundingBox()).width>width*.94);
  await studio.getByRole("button",{name:"Back to workspace",exact:true}).click();
  if(width<600)await studio.getByRole("group",{name:"Editing panels"}).getByRole("button",{name:"Toolbox",exact:true}).click();
  const search=toolbox.getByRole("searchbox",{name:"Search controls"});
  await search.fill("gallery");
  assert.equal(await toolbox.locator(".bzVisualTools button").count(),1);
  await search.clear();
  await toolbox.getByRole("button",{name:"Media",exact:true}).click();
  await toolbox.getByRole("button",{name:"Image",exact:true}).waitFor({state:"visible"});
  assert.equal(await toolbox.locator('[data-canvas-block-type="button"]').count(),0);
  await toolbox.getByRole("button",{name:"All",exact:true}).click();
  await toolbox.locator('[data-canvas-block-type="button"]').click();
  await props.getByLabel("Button text",{exact:true}).fill("Explore Nature Wala");
  await canvas.getByText("Explore Nature Wala",{exact:true}).waitFor();
  await props.getByRole("button",{name:"Button icon",exact:true}).click();
  await props.getByRole("button",{name:"Colorful",exact:true}).click();
  await props.getByRole("searchbox",{name:"Search icons"}).fill("leaf");
  await props.getByRole("button",{name:"LeafColor",exact:true}).click();
  assert.equal(await canvas.locator('svg.lucide-leaf[data-icon-style=color]').count(),1);
  await toolbox.getByRole("button",{name:"Product card",exact:true}).click();
  await props.getByRole("group",{name:"Product card property sections"}).getByRole("button",{name:"Share",exact:true}).click();
  const share=props.getByRole("heading",{name:"Sharing",exact:true});
  assert.equal(await share.evaluate(el=>document.activeElement===el),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);
  assert.deepEqual(errors,[]);
  console.log("Canvas workspace layout, filters, focus and colorful icon at "+width+"px passed");
  await ctx.close();
 }
}finally{await browser.close();}
