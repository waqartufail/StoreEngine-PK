import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=String.raw`import React from "react";
import {createRoot} from "react-dom/client";
import ChannelOperations from "./src/ChannelOperations.jsx";
import {AnalyticsTable} from "./src/AnalyticsTable.jsx";
import "./src/growthMarketing.css";
import "./src/storefrontPolish.css";
import "./src/style.css";
import "./src/adminTables.css";
createRoot(document.getElementById("root")).render(<main className="merchantMain" style={{width:"100%",maxWidth:innerWidth>1000?innerWidth-280:innerWidth-24,margin:"0 auto",minWidth:0}}><section className="panel form"><ChannelOperations/></section><section className="panel bzAnalyticsWorkspace"><AnalyticsTable headers={["Date","Source","Campaign","Reference","Orders","Order value","CAC","ROAS"]} rows={[["2026-12-08","Paid","Very long campaign name with words","Long reference string",2,"PKR 1,000","PKR 50","2.0x"]]}/></section></main>);`;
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
  async function geometry(){
   const g=await page.locator(".bzBulkImportBody").evaluate(el=>{const rect=q=>el.querySelector(q).getBoundingClientRect(),editor=rect(".bzBulkImportEditor"),t=rect("textarea"),submit=rect(".bzBulkImportSubmit button"),clear=rect(".bzBulkImportUtilities button:last-child"),example=rect(".bzBulkImportUtilities button:first-child");return {width:editor.width,parent:el.getBoundingClientRect().width,editorTop:editor.top,editorBottom:editor.bottom,editorLeft:editor.left,editorRight:editor.right,textareaBottom:t.bottom,submitTop:submit.top,submitBottom:submit.bottom,submitLeft:submit.left,submitRight:submit.right,clearTop:clear.top,exampleTop:example.top,clearLeft:clear.left,exampleRight:example.right};});
   assert.ok(g.width>=g.parent-3,"Editor full width at "+width);
   assert.ok(g.editorRight-g.submitRight>=11&&g.editorRight-g.submitRight<=19,"Right inset at "+width);
   assert.ok(g.editorBottom-g.submitBottom>=11&&g.editorBottom-g.submitBottom<=19,"Bottom inset at "+width);
   assert.ok(g.submitTop-g.textareaBottom>=10,"No overlap with JSON at "+width);
   assert.ok(g.submitLeft>=g.editorLeft+10,"Button stays within editor at "+width);
   assert.ok(Math.min(g.clearTop,g.exampleTop)-g.editorBottom>=12,"Utilities separated from editor at "+width);
   if(Math.abs(g.clearTop-g.exampleTop)<2)assert.ok(g.clearLeft-g.exampleRight>=9,"Utility button gap at "+width);
   console.log("Bulk import editor geometry",width,JSON.stringify(g));
  }
  await geometry();
  await page.getByRole("textbox",{name:"JSON order records"}).evaluate(el=>{el.style.height="320px";});
  await geometry();
  await page.locator(".bzBulkImportUtilities").getByRole("button",{name:"Clear",exact:true}).click();assert.equal(await page.getByRole("textbox",{name:"JSON order records"}).inputValue(),"");assert.ok(await page.getByRole("button",{name:"Import records",exact:true}).isDisabled());
  async function aligned(selector){const result=await page.locator(selector).evaluate(table=>{const h=[...table.tHead.rows[0].cells],r=[...table.tBodies[0].rows[0].cells];return {count:h.length===r.length,columns:h.every((c,i)=>{const a=c.getBoundingClientRect(),b=r[i].getBoundingClientRect();return Math.abs(a.x-b.x)<1&&Math.abs(a.width-b.width)<1&&getComputedStyle(c).textAlign===getComputedStyle(r[i]).textAlign;}),scroll:table.parentElement.scrollWidth>=table.offsetWidth-1};});assert.ok(result.count&&result.columns&&result.scroll,"Header / values must align at "+width+" "+selector);}
  await aligned(".bzChannelOrdersTable");await page.getByRole("button",{name:"Analytics & profitability"}).click();await aligned(".bzChannelReportTable");
  await aligned(".bzAnalyticsTable");const analytics=await page.locator(".bzAnalyticsTable").evaluate(t=>({left:[...t.tBodies[0].rows[0].cells].slice(0,4).every(c=>getComputedStyle(c).textAlign==="left"),right:[...t.tBodies[0].rows[0].cells].slice(4).every(c=>getComputedStyle(c).textAlign==="right"),contained:t.parentElement.getBoundingClientRect().right<=t.closest(".merchantMain").getBoundingClientRect().right+1}));assert.ok(analytics.left&&analytics.right&&analytics.contained,"Analytics alignment and containment at "+width);
  await page.close();console.log("Admin import and table alignment verified at "+width+"px");
 }
}finally{await browser.close();}
