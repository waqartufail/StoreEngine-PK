import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry='import React from "react";import {createRoot} from "react-dom/client";import DeveloperCenter from "./src/DeveloperCenter.jsx";createRoot(document.getElementById("root")).render(<DeveloperCenter/>);';
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"consent.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const origin="https://buildzy.example",callback="https://receiver.example.com/oauth/callback",app={id:"c2c50c54-60cc-4be0-8376-a00c2250ddaa",name:"ERP Test",description:"Private ERP",redirectUri:callback,enabled:true,revision:1,scopes:["products.read"]},state="s".repeat(32),challenge="a".repeat(43);
const base={developer_auth:"1",client_id:app.id,redirect_uri:callback,state,response_type:"code",code_challenge_method:"S256",code_challenge:challenge,scope:"products.read"};
try{
 const ctx=await browser.newContext(),page=await ctx.newPage();let actions=[];
 await ctx.route(origin+"/**",async route=>{const u=new URL(route.request().url());if(u.pathname==="/admin.html")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta charset="utf-8"><div id="root"></div><script src="/consent.js"></script>'});if(u.pathname==="/consent.js")return route.fulfill({contentType:"application/javascript",body:js});if(u.pathname==="/api/admin/developer-center"){if(route.request().method()==="GET")return route.fulfill({json:{apps:[app],apiEnabled:true,scopes:app.scopes}});const body=route.request().postDataJSON();actions.push(body);assert.equal(body.confirm,true);assert.equal(body.redirectUri,callback);assert.equal(body.state,state);assert.equal(body.challenge,challenge);const target=new URL(callback);target.searchParams.set("state",state);if(body.operation==="browserAuthorize")target.searchParams.set("code","fixture-code");else target.searchParams.set("error","access_denied");return route.fulfill({json:{redirect:target.href}});}return route.fulfill({status:404,body:"not found"});});
 await ctx.route("https://receiver.example.com/**",r=>r.fulfill({contentType:"text/html",body:"<h1>Receiver</h1>"}));
 const open=changes=>page.goto(origin+"/admin.html?"+new URLSearchParams({...base,...changes}));
 await open({redirect_uri:"https://evil.example.com/callback"});await page.getByText("Invalid authorization request",{exact:false}).waitFor();assert.equal(await page.getByRole("button",{name:"Approve access"}).count(),0);assert.equal(actions.length,0);
 await open({scope:"orders.write"});await page.getByText("Invalid authorization request",{exact:false}).waitFor();assert.equal(actions.length,0);
 await open({});await page.getByRole("heading",{name:"ERP Test"}).waitFor();assert.equal(actions.length,0);await page.getByRole("button",{name:"Deny access"}).click();await page.waitForURL("https://receiver.example.com/**");assert.equal(new URL(page.url()).searchParams.get("error"),"access_denied");
 await open({});await page.getByRole("button",{name:"Approve access"}).click();await page.waitForURL("https://receiver.example.com/**");assert.equal(new URL(page.url()).searchParams.get("code"),"fixture-code");assert.equal(new URL(page.url()).searchParams.get("state"),state);assert.deepEqual(actions.map(a=>a.operation),["browserDeny","browserAuthorize"]);await ctx.close();console.log("Developer consent Chromium regression passed");
}finally{await browser.close();}
