import {chromium} from "playwright-core";
import {build} from "esbuild";
import assert from "node:assert/strict";
const b=await build({stdin:{contents:`import React from 'react';import {createRoot} from "react-dom/client";import Feed from "./src/ChannelFeed";createRoot(document.getElementById("root")).render(<Feed storeUrl="https://example.test/store/a"/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();
try{
const p=await browser.newPage();p.setDefaultTimeout(7500);
p.on("pageerror",e=>console.log("page error",e.message.slice(0,120)));
await p.route("**/*",r=>r.request().resourceType()==="document"?r.fulfill({contentType:"text/html",body:'<div id="root"></div>'}):r.abort());
await p.goto("https://fixture.example/");
await p.evaluate(()=>{window.calls=0;window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method)=>{
if(path==="/admin/products"){window.calls++;return new Promise((resolve,reject)=>{window.deliver=resolve;window.fail=()=>reject(new Error("503"))})}
throw new Error("Fixture unavailable")}}});
await p.addScriptTag({content:b.outputFiles.find(x=>x.path.endsWith(".js")).text});
const button=p.getByRole("button",{name:"Download product feed",exact:true});await button.waitFor();
assert.ok(await button.isDisabled(),"Export must wait for the catalog");await p.waitForFunction(()=>window.calls===1);
await p.evaluate(()=>window.fail());await p.getByText("Retry loading products",{exact:true}).click();
assert.ok(await button.isDisabled());await p.waitForFunction(()=>window.calls===2);
await p.evaluate(()=>window.deliver([{id:43,name:"Demo",salePrice:129.5,description:"fresh",stock:1,imageUrl:"https://example.test/tea.png"}]));
let files=0;
p.on("download",()=>files++);
await button.click();
await p.waitForFunction(()=>window.calls===3);
assert.ok(await button.isDisabled());
await p.evaluate(()=>window.fail());
await p.getByText(/Could not refresh products/).first().waitFor();
assert.equal(files,0);
const download=p.waitForEvent("download");
await button.evaluate(el=>{el.click();el.click()});
await p.waitForFunction(()=>window.calls===4);
await p.evaluate(()=>window.deliver([{id:43,name:"Updated",salePrice:139.5,description:"fresh",stock:1,imageUrl:"https://example.test/tea.png"}]));
const chunks=[];for await(const c of await (await download).createReadStream())chunks.push(c);
const lines=Buffer.concat(chunks).toString("utf8").trim().split("\n");assert.equal(lines.length,2);
const cols=lines[1].split("\t");assert.equal(cols[0],"43");assert.equal(cols[1],"Updated");assert.equal(cols[6],"139.50 PKR");assert.equal(await p.evaluate(()=>window.calls),4);assert.equal(files,1);
console.log("PASS delayed products, 503, manual retry, complete TSV");
}finally{await browser.close()}
