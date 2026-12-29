import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {route,seed,store} from "../../checkout-service/engine.mjs";
const state=seed(),a=store(1,"Alpha","Admin","alpha@example.invalid",{},"alpha"),b=store(2,"Beta","Admin","beta@example.invalid",{},"beta");state.stores=[a,b];const now=Date.now();a.orders=[{id:1},{id:2}];a.products=[{id:1,name:"Alpha only",stock:0,privateCost:123}];a.traffic={sessions:{fresh:now,expired:now-120000},days:{"2026-01-01":{date:"2026-01-01",peak:7,visits:9}}};b.orders=[{id:3}];b.products=[{id:2,name:"Beta only",stock:12}];const overview=s=>route(state,["admin","overview"],new URLSearchParams(),"GET",{},s);assert.deepEqual(overview(a),{totalOrders:2,products:[{id:1,name:"Alpha only",stock:0}],current:1,maximum:7});assert.deepEqual(overview(b),{totalOrders:1,products:[{id:2,name:"Beta only",stock:12}],current:0,maximum:0});a.orders=[];a.products=[];a.traffic=undefined;assert.deepEqual(overview(a),{totalOrders:0,products:[],current:0,maximum:0});assert.equal(overview(b).totalOrders,1);console.log("QA06_DASHBOARD engine totals, empty state, expired traffic and authorized tenant projection verified");
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {Overview} from "./src/MerchantDashboard";import "./src/style.css";const settings={brand:{slug:"qa06-fixture"},plan:"Momentum",expiresAt:"2099-01-01",config:{couriers:[{name:"Fixture Courier",enabled:true},{name:"Disabled Courier",enabled:false}],payments:[{name:"Fixture Pay",enabled:true},{name:"Disabled Pay",enabled:false}]}};function Test(){const [access,A]=React.useState({});window.setGrants=A;return <Overview settings={settings} packageAccess={access} go={p=>window.destination=p}/>;}createRoot(document.getElementById("root")).render(<Test/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"dashboard.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:"reduce"});
let reads=0;
await page.route("https://dashboard.example/**",async route=>{const p=new URL(route.request().url()).pathname;if(p==="/api/admin/overview"){reads++;return route.fulfill({json:{totalOrders:17,products:[{id:1,name:"Fixture Alpha",stock:23},{id:2,name:"Fixture Beta",stock:0}],current:4,maximum:19}});}if(p.startsWith("/api/"))return route.fulfill({json:[]});return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>'});});
await page.goto("https://dashboard.example/");
await page.addStyleTag({content:bundle.outputFiles.find(x=>x.path.endsWith(".css")).text});
await page.addScriptTag({content:bundle.outputFiles.find(x=>x.path.endsWith(".js")).text});
const tile=label=>page.locator(".metricTile").filter({has:page.locator(".metricLabel").getByText(label,{exact:true})});
await tile("Total orders").getByText("17",{exact:true}).waitFor();
assert.ok(reads>0);
for(const [label,value,destination] of [["Total orders","17","orders"],["Products","Fixture Alpha","products"],["Traffic","4","traffic"],["Courier","Fixture Courier","shipping"],["Payment","Fixture Pay","payments"],["Plans","Momentum","plans"]]){
await tile(label).getByText(value,{exact:true}).waitFor();
await tile(label).locator(".metricBody").click();
assert.equal(await page.evaluate(()=>window.destination),destination);
console.log("QA06_DASHBOARD verified metric and navigation callback:",label);
}
assert.equal(await page.getByText("Disabled Courier",{exact:true}).count(),0);
assert.equal(await page.getByText("Disabled Pay",{exact:true}).count(),0);
await page.getByRole("button",{name:"Next Products slide"}).click();
await tile("Products").getByText("Fixture Beta",{exact:true}).waitFor();
await tile("Products").getByText("Available stock · 0",{exact:true}).waitFor();
await page.getByRole("button",{name:"Next Traffic slide"}).click();
await tile("Traffic").getByText("19",{exact:true}).waitFor();
await page.evaluate(()=>window.setGrants({"navigation.orders":false,"navigation.products":false,"navigation.traffic":false,"navigation.shipping":false,"navigation.payments":false}));
await page.waitForFunction(()=>document.querySelectorAll(".metricTile").length===1);
assert.ok(await tile("Plans").isVisible());
console.log("QA06_DASHBOARD carousel, zero stock, peak traffic and permission visibility verified");
}finally{await browser.close();}
