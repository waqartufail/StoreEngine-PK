import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=String.raw`import React from "react";
import {createRoot} from "react-dom/client";
import ChannelOperations from "./src/ChannelOperations.jsx";
import "./src/growthMarketing.css";
import "./src/storefrontPolish.css";
import "./src/style.css";
import "./src/adminTables.css";
createRoot(document.getElementById("root")).render(<main className="merchantMain" style={{width:"100%",maxWidth:innerWidth>1000?innerWidth-280:innerWidth-24,margin:"0 auto",minWidth:0}}><section className="panel form"><ChannelOperations/></section></main>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"layout.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"'}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const orders=[{id:"a",externalId:"EXT-001",channel:"amazon",date:"2026-12-08",status:"Shipped",currency:"PKR",sales:150000,fees:10000,shipping:5000,refunds:0,cost:90000,carrier:"DHL",tracking:"TRACK-123",revision:1}];
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 for(const width of [1280,768,360]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("https://layout.example/**",async route=>{const path=new URL(route.request().url()).pathname;if(path==="/api/admin/channel-orders")return route.fulfill({json:{orders,channels:[{id:"amazon",name:"Amazon"}],summary:[{channel:"amazon",currency:"PKR",orders:1,cancelled:0,sales:150000,fees:10000,shipping:5000,refunds:0,net:135000,profit:45000}],inventory:{mapped:1}}});if(path==="/api/admin/amazon-orders")return route.fulfill({json:{connected:false,rows:[]}});return route.fulfill({contentType:"text/html",body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div></body></html>'});});
  await page.goto("https://layout.example/");await page.addStyleTag({content:css});await page.addScriptTag({content:js});await page.locator(".bzChannelOrdersTable tbody tr").filter({hasText:"EXT-001"}).waitFor();
  await page.getByText("Bulk import JSON (maximum 100 rows)",{exact:true}).click();
  await page.getByRole("button",{name:"Show example format"}).click();
  assert.match(await page.getByRole("textbox",{name:"JSON order records"}).inputValue(),/EXAMPLE-001/);
  const geom=await page.locator(".bzBulkImportBody").evaluate(el=>{const rect=q=>el.querySelector(q).getBoundingClientRect(),t=rect("textarea"),a=rect(".bzBulkImportActions"),b=el.getBoundingClientRect(),clear=rect(".bzBulkImportUtilities button:last-child"),submit=rect(".bzBulkImportSubmit button"),example=rect(".bzBulkImportUtilities button:first-child");return {width:t.width,parent:b.width,bottom:t.bottom,actionTop:a.top,actionRight:a.right,actionLeft:a.left,submitTop:submit.top,submitLeft:submit.left,submitRight:submit.right,clearRight:clear.right,clearBottom:clear.bottom,clearTop:clear.top,exampleBottom:example.bottom};});
  assert.ok(geom.width>=geom.parent-3,"Textarea full width at "+width);
  assert.ok(geom.submitTop-geom.bottom>=20,"Import button must have at least 20px textarea clearance at "+width);
  assert.ok(Math.abs(geom.submitRight-geom.actionRight)<=2,"Import must be at far right of action row at "+width);
  if(width===1280){assert.ok(geom.submitLeft-geom.clearRight>=24,"Import separated from Clear on desktop");assert.ok(Math.abs(geom.submitTop-geom.clearTop)<=2,"Desktop buttons share a baseline");}else if(geom.submitTop>geom.clearTop+3){assert.ok(geom.submitTop-Math.max(geom.clearBottom,geom.exampleBottom)>=12,"Stacked submit must be separated from utility buttons");}else{assert.ok(geom.submitLeft-geom.clearRight>=24,"Import separated from Clear");}
  console.log("Bulk import geometry",width,JSON.stringify(geom));
  await page.getByRole("button",{name:"Clear",exact:true}).last().click();assert.equal(await page.getByRole("textbox",{name:"JSON order records"}).inputValue(),"");
  async function aligned(selector){const result=await page.locator(selector).evaluate(table=>{const h=[...table.tHead.rows[0].cells],r=[...table.tBodies[0].rows[0].cells];return {count:h.length===r.length,columns:h.every((c,i)=>{const a=c.getBoundingClientRect(),b=r[i].getBoundingClientRect();return Math.abs(a.x-b.x)<1&&Math.abs(a.width-b.width)<1&&getComputedStyle(c).textAlign===getComputedStyle(r[i]).textAlign;}),scroll:table.parentElement.scrollWidth>=table.offsetWidth-1};});assert.ok(result.count&&result.columns&&result.scroll,"Header / values must align at "+width+" "+selector);}
  await aligned(".bzChannelOrdersTable");await page.getByRole("button",{name:"Analytics & profitability"}).click();await aligned(".bzChannelReportTable");
  await page.close();console.log("Admin import and table alignment verified at "+width+"px");
 }
}finally{await browser.close();}
