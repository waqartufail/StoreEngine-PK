import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Designer from "./src/CustomerAuthDesigner";createRoot(document.getElementById("root")).render(<Designer settings={{brand:{}}}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();
try{
const p=await browser.newPage();p.setDefaultTimeout(5000);p.on("pageerror",e=>console.error(e.message));
await p.route("**/*",r=>r.request().resourceType()==="document"?r.fulfill({contentType:"text/html",body:'<div id="root"></div>'}):r.abort());
await p.goto("https://fixture.example/");
await p.addScriptTag({content:b.outputFiles.find(f=>f.path.endsWith(".js")).text});
for(const name of ['Sign In','Sign Up']){
await p.getByRole("tab",{name,exact:true}).click();
const upload=p.getByLabel("Upload artwork or banner",{exact:true});
const url=p.getByLabel("Artwork / banner HTTPS URL",{exact:true});
assert.equal(await url.getAttribute("type"),"url");
assert.equal(await upload.getAttribute("type"),"file");
assert.equal(await upload.getAttribute("accept"),"image/png,image/jpeg,image/webp");
await url.focus();await p.keyboard.press("Tab");
assert.ok(await upload.evaluate(el=>el===document.activeElement));
await p.getByText("Artwork / banner HTTPS URL",{exact:true}).click();
assert.ok(await url.evaluate(el=>el===document.activeElement));
console.log("PASS independent artwork labels and focus",name)
}
}finally{await browser.close()}
