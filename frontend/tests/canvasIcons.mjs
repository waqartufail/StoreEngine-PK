import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {canvasIconCatalog,canvasIconCategories,validCanvasIcon} from "../../checkout-service/canvasIconCatalog.mjs";
import {cleanCanvasButton,cleanCanvasHeader,cleanCanvasHeaderActions,cleanCanvasHeaderMenu,cleanCanvasShelfPromo,cleanCanvasTiles,cleanCanvasCard} from "../../checkout-service/buildzyCanvas.mjs";

const ids=canvasIconCatalog.map(icon=>icon.id);
assert.ok(ids.length>=100);
assert.equal(new Set(ids).size,ids.length);
assert.ok(canvasIconCategories.length>5);
assert.ok(ids.every(id=>validCanvasIcon(id)&&validCanvasIcon(id+"Color")));
assert.ok(!validCanvasIcon("UnknownColor")&&!validCanvasIcon("TruckColorFilled")&&!validCanvasIcon("__proto__"));
assert.equal(cleanCanvasHeader({icons:{bag:"GiftColor"}}).icons.bag,"GiftColor");
assert.equal(cleanCanvasHeader({icons:{bag:"ShoppingBagFilled"}}).icons.bag,"ShoppingBagFilled");
assert.equal(cleanCanvasHeader({icons:{bag:"bad icon"}}).icons.bag,"ShoppingBag");
assert.equal(cleanCanvasButton({icon:"TicketPercentColor"}).icon,"TicketPercentColor");
assert.equal(cleanCanvasHeaderActions([{id:"action-menu",label:"Gift",icon:"GiftColor"}])[0].icon,"GiftColor");
assert.equal(cleanCanvasHeaderMenu({items:[{id:"item-gift",label:"Gift",icon:"GiftColor"}]}).items[0].icon,"GiftColor");
assert.equal(cleanCanvasShelfPromo({icon:"StarColor"}).icon,"StarColor");
assert.equal(cleanCanvasTiles({items:[{id:"tile-tea",label:"Tea",icon:"CoffeeColor"}]}).items[0].icon,"CoffeeColor");
assert.equal(cleanCanvasCard({shareIcon:"ForwardColor"}).shareIcon,"ForwardColor");
assert.equal(cleanCanvasCard({shareIcon:"constructor"}).shareIcon,"Share2");

const entry=`
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import CanvasIconPicker from "./src/CanvasIconPicker.jsx";
import {CanvasIcon} from "./src/CanvasIcon.jsx";
import {cleanCanvasButton} from "../checkout-service/buildzyCanvas.mjs";
function Fixture(){
 const [value,setValue]=useState("");
 return <div style={{width:"min(100%,375px)"}}><CanvasIconPicker label="Tile icon" value={value} edit={id=>setValue(cleanCanvasButton({icon:id}).icon)}/>
 <output>{value}<CanvasIcon name={value}/></output></div>;
}
createRoot(document.querySelector("#root")).render(<Fixture/>);`;
const result=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"icons.js"});
const js=result.outputFiles.find(file=>file.path.endsWith(".js")).text,css=result.outputFiles.find(file=>file.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try{
 for(const width of [1360,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>');
  await page.addStyleTag({content:css});await page.addScriptTag({content:js});
  const open=page.getByRole("button",{name:"Tile icon",exact:true});
  await open.click();
  assert.equal(await page.getByRole("status").first().textContent(),ids.length+" icons");
  await page.getByRole("combobox",{name:"Icon category"}).selectOption("Shopping");
  assert.ok(await page.getByRole("button",{name:"ShoppingCart",exact:true}).isVisible());
  assert.equal(await page.getByRole("button",{name:"Coffee",exact:true}).count(),0);
  await page.getByRole("combobox",{name:"Icon category"}).selectOption("Media & lifestyle");
  await page.getByRole("searchbox",{name:"Search icons"}).fill("coffee");
  await page.getByRole("button",{name:"Colorful",exact:true}).click();
  await page.getByRole("button",{name:"CoffeeColor",exact:true}).click();
  assert.equal(await page.locator("output").textContent(),"CoffeeColor");
  assert.equal(await page.locator("output svg").getAttribute("data-icon-style"),"color");
  assert.notEqual(await page.locator("output svg").evaluate(n=>getComputedStyle(n).backgroundColor),"rgba(0, 0, 0, 0)");
  assert.equal(await open.evaluate(n=>n===document.activeElement),true);
  await open.click();
  assert.equal(await page.getByRole("button",{name:"CoffeeColor",exact:true}).getAttribute("aria-pressed"),"true");
  await page.getByRole("searchbox",{name:"Search icons"}).press("Escape");
  assert.equal(await open.getAttribute("aria-expanded"),"false");
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log(`Canvas icon catalog: ${ids.length} icons, filtering, persistence, rendering and keyboard behavior passed on desktop and mobile.`);
}finally{await browser.close();}
