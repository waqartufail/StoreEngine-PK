import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright-core";
import {mobileManifest} from "../../checkout-service/mobileApp.mjs";
import {mobilePng} from "../local/mobileAssets.mjs";
const sw=await readFile(new URL("../local/mobile-sw.js",import.meta.url),"utf8");
let writes=0,revision=1,networkUnavailable=false;
const server=createServer((req,res)=>{
 const u=new URL(req.url,"http://localhost");
 // Playwright offline emulation does not always reach the service-worker target.
 // Force a genuine transport failure at the server as well.
 if(networkUnavailable&&u.pathname==="/admin.html"){req.socket.destroy();return;}
 if(u.pathname==="/buildzy-mobile-sw.js"){res.writeHead(200,{"Content-Type":"application/javascript","Cache-Control":"no-cache"});return res.end(sw);}
 if(u.pathname==="/buildzy-mobile.webmanifest"){res.writeHead(200,{"Content-Type":"application/manifest+json"});return res.end(JSON.stringify(mobileManifest({role:"admin"})));}
 if(/^\/buildzy-mobile-.*\.png$/.test(u.pathname)){res.writeHead(200,{"Content-Type":"image/png"});return res.end(mobilePng(u.pathname.includes("192")?192:512));}
 if(u.pathname==="/api/test"){if(req.method==="POST")writes++;res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"});return res.end(JSON.stringify({revision,writes}));}
 res.writeHead(200,{"Content-Type":"text/html","Cache-Control":"no-store"});res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="manifest" href="/buildzy-mobile.webmanifest?role=admin"><h1>Current private revision '+revision+'</h1><script>navigator.serviceWorker.register("/buildzy-mobile-sw.js")</script>');
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const base="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,args:["--no-sandbox"],executablePath:process.env.CHROMIUM_PATH||undefined});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await ctx.newPage();
 await page.goto(base+"/admin.html");await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const manifest=await page.evaluate(async()=>await (await fetch(document.querySelector('link[rel="manifest"]').href)).json());assert.equal(manifest.start_url,"/admin.html");
 assert.equal(await page.evaluate(async()=>{const r=await fetch("/api/test",{method:"POST",body:"test"});return (await r.json()).writes;}),1);
 assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
 networkUnavailable=true;await ctx.setOffline(true);const offlineWrite=await page.evaluate(async()=>{try{await fetch("/api/test",{method:"POST",body:"offline"});return true;}catch{return false;}});assert.equal(offlineWrite,false);
 const r=await page.reload();assert.equal(r.status(),503);assert.match(await page.locator("h1").innerText(),/offline/i);assert.ok(!(await page.content()).includes("Current private revision"));assert.equal(writes,1);
 revision=2;networkUnavailable=false;await ctx.setOffline(false);await page.reload();assert.equal(await page.locator("h1").innerText(),"Current private revision 2");assert.equal(writes,1);assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
 await ctx.close();console.log("Mobile service worker browser regression passed");
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
