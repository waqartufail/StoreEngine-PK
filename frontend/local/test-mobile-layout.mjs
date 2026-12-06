import {chromium} from "playwright-core";
import assert from "node:assert/strict";
const base=process.env.BUILDZY_TEST_URL||"https://storeengine-dev-web.pages.dev";
const slug=process.env.BUILDZY_TEST_STORE;
assert(slug&&/^[a-z0-9-]+$/.test(slug),"Set BUILDZY_TEST_STORE to an active DEV test store.");
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try{
 for(const width of [320,375,390,768,1280]){
  const page=await browser.newPage({viewport:{width,height:850},isMobile:width<768,deviceScaleFactor:1,hasTouch:width<768});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const url=new URL("/",base);url.searchParams.set("store",slug);
  await page.goto(url.href,{waitUntil:"domcontentloaded"});
  await page.locator(".bzUniversalStore .top").waitFor({timeout:30000});
  await page.evaluate(()=>document.fonts.ready);
  const overflow=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth,header:[...document.querySelectorAll(".top .nav button,.top .nav select,.top .brand")].filter(el=>el.getClientRects().length).map(el=>({label:el.getAttribute("aria-label")||el.textContent.trim().slice(0,30),left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right}))}));
  assert(overflow.document<=overflow.viewport+2,JSON.stringify({width,overflow}));
  for(const el of overflow.header)assert(el.left>=-2&&el.right<=width+2,JSON.stringify({width,el}));
  assert.equal(errors.length,0,errors.join("\n"));
  await page.close();console.log("PASS viewport "+width);
 }
 const missing=new URL("/",base);missing.searchParams.set("store",slug);missing.searchParams.set("page","page-missing-regression-test");
 const response=await fetch(missing,{redirect:"follow"});assert.equal(response.status,404,"Missing custom page must return HTTP 404");
}finally{await browser.close();}
