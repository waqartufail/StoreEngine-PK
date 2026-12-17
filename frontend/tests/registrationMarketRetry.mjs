// Run from frontend with Chromium installed. This uses the real registration form and synthetic transport.
import {build} from "esbuild";
import {chromium} from "playwright-core";
import assert from "node:assert/strict";

const bundle=await build({
  stdin:{loader:"jsx",resolveDir:process.cwd(),contents:`
    import React from "react";
    import {createRoot} from "react-dom/client";
    import {LoginPage} from "./src/Accounts";
    createRoot(document.getElementById("root")).render(<LoginPage role="admin"/>);
  `},
  bundle:true,write:false,outfile:"login.js",
  loader:{".png":"dataurl",".svg":"dataurl",".jpg":"dataurl",".webp":"dataurl"},
  define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}
});
const browser=await chromium.launch();
try {
  for(const status of [0,409,429,503]){
    const page=await browser.newPage();
    page.setDefaultTimeout(4000);
    let calls=0,writes=0;
    await page.route("**/*",async r=>{
      const url=new URL(r.request().url());
      if(url.origin!=="https://fixture.example")return r.abort();
      if(url.pathname==="/login.js")return r.fulfill({contentType:"application/javascript",body:bundle.outputFiles.find(f=>f.path.endsWith(".js")).text});
      if(url.pathname==="/")return r.fulfill({contentType:"text/html",body:`<div id="root"></div><script>
        window.NATUR_WALA_AUTH_MODE="firebase";
        window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method)=>{
          const res=await fetch("/api"+path,{method});
          if(!res.ok)throw Error("Temporary error");
          return res.json();
        }};
      </script><script src="/login.js"></script>`});
      if(r.request().method()!=="GET")writes++;
      if(url.pathname!=="/api/registration-markets")return r.fulfill({json:{}});
      if(++calls===1)return status?r.fulfill({status,json:{}}):r.abort();
      return r.fulfill({json:[{country:"PK",name:"Pakistan",currency:"PKR"}]});
    });
    await page.goto("https://fixture.example/");
    await page.getByRole("button",{name:/New here/}).click();
    const email=page.locator("input[name=email]");
    await email.fill("buyer@example.com");
    const submit=page.locator("form button.cta");
    await page.getByText(/Unable to load available/).waitFor();
    assert.ok(await submit.isDisabled());
    const retry=page.getByRole("button",{name:"Retry loading countries"});
    assert.equal(await retry.count(),1,"Retry must be available without reloading the registration form");
    await retry.press("Enter");
    await page.locator("select[name=businessCountry]:enabled").waitFor();
    assert.equal(await email.inputValue(),"buyer@example.com");
    assert.ok(await submit.isEnabled());
    assert.equal(calls,2);
    assert.equal(writes,0);
    console.log("OK registration recovery",status||"offline");
    await page.close();
  }
} finally {await browser.close()}
