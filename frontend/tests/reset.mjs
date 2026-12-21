import {setup} from '../../cloudflare/registration22.mjs';
// Run from frontend with Chromium installed. This uses the real registration form and synthetic transport.
import {build} from "esbuild";
import {chromium} from "playwright-core";
import assert from "node:assert/strict";

const bundle=await build({
  stdin:{loader:"jsx",resolveDir:process.cwd(),contents:`
    import React from "react";import "./src/style.css";import "./src/adminTables.css";
    import {createRoot} from "react-dom/client";
    import {LoginPage} from "./src/Accounts";
    createRoot(document.getElementById("root")).render(<LoginPage role="admin"/>);
  `},
  bundle:true,write:false,outfile:"login.js",
  loader:{".png":"dataurl",".svg":"dataurl",".jpg":"dataurl",".webp":"dataurl"},
  define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}
});
const browser=await chromium.launch();


import {themes} from "../src/themes.js"
import {mkdir,writeFile,mkdtemp,rm} from "node:fs/promises"
import {join} from "node:path"
import {tmpdir} from "node:os"
const origin='https://storeengine-qa-web.pages.dev'
for(const k of ['C03','X04']){
const id="E2E-R003-"+k;let detail=''
try{
const x=await setup({},true);let calls=0,emails=[]
async function open(page){
await page.clock.install()
page.setDefaultTimeout(5500)
await page.route("**/*",async r=>{
      const url=new URL(r.request().url());
      if(url.origin!=="https://storeengine-qa-web.pages.dev")return r.abort();
      if(url.pathname==="/login.css")return r.fulfill({contentType:"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(".css")).text});if(url.pathname==="/login.js")return r.fulfill({contentType:"application/javascript",body:bundle.outputFiles.find(f=>f.path.endsWith(".js")).text});
      if(url.pathname==="/")return r.fulfill({contentType:"text/html",body:`<link rel="stylesheet" href="/login.css"><div id="root"></div><script>
        window.NATUR_WALA_AUTH_MODE="firebase";
        window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method)=>{
          const res=await fetch("/api"+path,{method});
          if(!res.ok)throw Error("Temporary error");
          return res.json();
        }};
      </script><script src="/login.js"></script>`});
      
if(url.pathname!=='/api/auth/password-reset')return r.abort()
const email=r.request().postDataJSON().email;emails.push(email);calls++
if(k==='C03'&&calls===1)return r.fulfill({status:503,json:{message:"Temporary error"}})
const res=await x.api('/auth/password-reset','POST',{email});assert.equal(res.code,200);return r.fulfill({status:res.code,json:res.data})
})
await page.goto(origin)
}
const form=async page=>{await page.getByRole("button",{name:/Forgot password/}).click();return page.getByRole("textbox",{name:"Registered email"})}
const submit=page=>page.getByRole('button',{name:"Send reset link"})
if(k==='X06'){
const root = await mkdtemp(join(tmpdir(), "buildzy-qa07b-zoom-")),
            ext = join(root, "ext");
        let ctx;
        
        
            await mkdir(ext);
            await writeFile(join(ext, "manifest.json"), JSON.stringify({
                manifest_version: 3,
                name: "Buildzy Canvas local QA zoom",
                version: "1.0.0",
                permissions: ["tabs"],
                background: {
                    service_worker: "worker.js"
                }
            }));
            await writeFile(join(ext, "worker.js"), "chrome.runtime.onInstalled.addListener(()=>{});");
            ctx = await chromium.launchPersistentContext(join(root, "profile"), {
                channel: "chromium",
                headless: true,
                args: ["--no-sandbox", "--disable-extensions-except=" + ext, "--load-extension=" + ext],
                hasTouch:true,viewport: {
                    width: 1280,
                    height: 900
                }
            });
            const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", {
                    timeout: 9000
                }),
                p = ctx.pages()[0] || await ctx.newPage();


try{
const errors=[];p.on('pageerror',e=>errors.push(e.message));await open(p);const input=await form(p)
const setZoom = async value => sw.evaluate(async ({
                origin,
                value
            }) => {
                const tabs = await chrome.tabs.query({});
                const tab = tabs.find(t => t.url?.startsWith(origin));
                if (!tab) throw Error("QA tab unavailable");
                await chrome.tabs.setZoom(tab.id, value);
                return chrome.tabs.getZoom(tab.id);
            }, {
                origin,
                value
            });
            const dpr=await p.evaluate(()=>devicePixelRatio);for(const z of [1,2]){assert.equal(await setZoom(z),z);await p.waitForFunction(v=>Math.abs(devicePixelRatio-v)<0.05,dpr*z);for(const width of [320,390,768,1280,1920]){await p.setViewportSize({width:width*z,height:900*z});assert.equal(await p.evaluate(()=>innerWidth),width);

for(const email of ["","alpha@example.com"]){
await input.fill(email);await input.tap();await p.keyboard.press("Tab");assert.ok(await submit(p).evaluate(el=>el===document.activeElement))
assert.ok(await p.evaluate(themes=>themes.every(t=>{for(const [key,v] of Object.entries(t.vars))document.documentElement.style.setProperty("--"+key,v);return document.documentElement.scrollWidth<=innerWidth+2}),themes))
}}
}
assert.deepEqual(errors,[]);assert.equal(calls,0);detail='Empty and populated reset form, five effective widths 320–1920, native zoom 100/200%, keyboard, touch and theme bounds.'
}finally{await ctx.close();await rm(root,{recursive:true,force:true})}
}else{
const p=await browser.newPage();await open(p)
if(k==='C03'){
await form(p);await p.getByRole('button',{name:/Back to sign/}).click();await p.reload()
const box=await form(p);await submit(p).click();assert.equal(calls,0);await box.fill("alpha@example.com");await submit(p).click()
await p.getByText('Temporary error').waitFor();assert.equal(await p.getByText(/If you normally use Google/).count(),0)
await p.clock.fastForward(62000);await submit(p).click();await p.getByText(/If you normally use Google/).waitFor();assert.equal(calls,2);detail='Empty form prevented submission. Back, reload, 503 and cooldown retry confirmed with one successful request.'
}else{
const q=await browser.newPage();await open(q)
for(const page of [p,q])await (await form(page)).fill("alpha@example.com")
await submit(q).click();await q.getByText(/If you normally use Google/).waitFor()
await submit(p).evaluate(el=>{el.click();el.click();el.click()});await p.getByText(/If you normally use Google/).waitFor();assert.equal(calls,2)
const notice=await q.locator('.feedback').innerText();await p.reload();await (await form(p)).fill("unknown@example.com");await submit(p).click();await p.getByText(/If you normally use Google/).waitFor();assert.equal(calls,3);assert.equal(await p.locator('.feedback').innerText(),notice);await q.close();detail="Two reset sessions, stale submit after first request, rapid duplicate suppression and identical unknown-account UI. No mailbox delivery."
}
await p.close()}
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,170)}));process.exitCode=1}}
await browser.close()