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
    createRoot(document.getElementById("root")).render(<LoginPage role={window.qaRole}/>);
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

for(const id of ['E2E-R001-X06','E2E-R002-C01','E2E-R002-X06']){
const signup=id.startsWith("E2E-R001")
try{
async function open(page){

page.setDefaultTimeout(5500)
await page.route("**/*",async r=>{
      const url=new URL(r.request().url());
      if(url.origin!=="https://storeengine-qa-web.pages.dev")return r.abort();
      if(url.pathname==="/login.css")return r.fulfill({contentType:"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(".css")).text});if(url.pathname==="/login.js")return r.fulfill({contentType:"application/javascript",body:bundle.outputFiles.find(f=>f.path.endsWith(".js")).text});
      if(url.pathname==="/")return r.fulfill({contentType:"text/html",body:`<link rel="stylesheet" href="/login.css"><div id="root"></div><script>
        window.qaRole="${signup?"admin":"owner"}";window.NATUR_WALA_AUTH_MODE="firebase";
        window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method)=>{
          const res=await fetch("/api"+path,{method});
          if(!res.ok)throw Error("Temporary error");
          return res.json();
        }};
      </script><script src="/login.js"></script>`});
      

if(url.pathname==='/api/registration-markets')return r.fulfill({json:[{country:"PK",name:"Pakistan",currency:"PKR"}]})
return r.fulfill({json:{}})
});await page.goto(origin)}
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
const errors=[];p.on('pageerror',e=>errors.push(e.message));await open(p);
if(signup)await p.getByRole("button",{name:/New here/}).click()
else await p.getByRole("heading",{name:"Executive sign in"}).waitFor()
const input=p.locator("input[name=email]"),pw=p.locator("input[name=password]")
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
            const dpr=await p.evaluate(()=>devicePixelRatio);for(const z of [1,2]){assert.equal(await setZoom(z),z);await p.waitForFunction(v=>Math.abs(devicePixelRatio-v)<0.05,dpr*z);for(const width of [320,360,390,768,1280,1920]){await p.setViewportSize({width:width*z,height:900*z});assert.equal(await p.evaluate(()=>innerWidth),width);


for(const mode of ['light','dark']){
await p.emulateMedia({colorScheme:mode})
for(const el of [input,pw]){
await el.fill("");await el.tap();assert.ok(await el.evaluate(x=>x===document.activeElement&&(x.labels?.length||x.placeholder||x.getAttribute('aria-label'))))
await el.fill(el===input?'qa-'+'a'.repeat(55)+'@example.com':'A'.repeat(80))
await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>document.activeElement!==document.body))
}
assert.ok(await p.locator("form button.cta").isVisible())
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))
}
}}
assert.deepEqual(errors,[])
console.log('WB '+JSON.stringify({id,status:'Passed',detail:(signup?'Merchant registration':'Executive login')+" form, empty and long inputs, touch focus, labels and keyboard at 320/360/390/768/1280/1920, light/dark and native 100/200% zoom. Interaction only."}))
}finally{await ctx.close();await rm(root,{recursive:true,force:true})}
}catch(e){console.log('WB '+JSON.stringify({id,status:'Partial',detail:e.message.slice(0,145)}));process.exitCode=1}
}
await browser.close()