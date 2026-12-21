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

for(const id of ["E2E-R001-A05","E2E-R001-A07","E2E-R001-A08","E2E-R001-A09","E2E-R001-C01","E2E-R001-C02","E2E-R001-C03","E2E-R001-T01","E2E-R001-T02","E2E-R001-X01","E2E-R001-X02","E2E-R001-X03","E2E-R001-X04","E2E-R001-X05","E2E-R001-X06","E2E-R003-C01","E2E-R003-C02","E2E-R003-C03","E2E-R003-X04","E2E-R003-X06"]){const k=id.slice(-3),signup=id.startsWith("E2E-R001");let detail="";try{
 const x=await setup({},true);let complete=false;
 for(const status of (["A09","X05","C03"].includes(k)?[0,409,429,500,503]:[409])){
 const page=await browser.newPage({hasTouch:true});
    page.setDefaultTimeout(4000);
    let calls=0,writes=0;
    await page.route("**/*",async r=>{
      const url=new URL(r.request().url());
      if(url.origin!=="https://fixture.example")return r.abort();
      if(url.pathname==="/login.css")return r.fulfill({contentType:"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(".css")).text});if(url.pathname==="/login.js")return r.fulfill({contentType:"application/javascript",body:bundle.outputFiles.find(f=>f.path.endsWith(".js")).text});
      if(url.pathname==="/")return r.fulfill({contentType:"text/html",body:`<link rel="stylesheet" href="/login.css"><div id="root"></div><script>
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
    
if(signup){await page.getByRole("button",{name:/New here/}).click();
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
    }
else{await page.getByRole("button",{name:/Forgot password/}).click();await page.getByRole('textbox',{name:'Registered email'}).fill('qa@example.com')}
for(const width of [320,360,390,768,1280,1920]){await page.setViewportSize({width,height:900});await page.keyboard.press("Tab");assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"layout "+width)}
await page.close()}
if(k==="C01"){complete=true;detail="Real form, keyboard and viewport bounds including 360/768/1280/1920."}
if(signup){if(k==="X02")for(const patch of [{name:""},{businessCountry:"ZZ"},{email:"wrong"}])assert.ok((await x.signup(true,patch)).code>=400);
const z=await x.signup(false);assert.equal(z.code,200,z.data.message);assert.equal(z.data.planSelectionRequired,true);assert.equal(z.data.approvalRequired,false);const before=await x.rows();const match=before.filter(r=>r.slug===z.data.slug);assert.equal(match.length,1);assert.equal((await x.api("/stores/"+z.data.slug)).code,404);console.log("POLICY",id,z.data.verificationRequired,match[0].status);
if(["A05","X04"].includes(k)){for(let j=0;j<2;j++)assert.equal((await x.signup(false)).code,409);assert.equal((await x.rows()).length,before.length);detail="Rapid repeats denied, single tenant persisted.";complete=true}
if(["A09","C03","X05"].includes(k)){complete=true;detail="Failed country read, retry with email preserved and no duplicate write, isolated onboarding gate."}
if(k==="X02"){complete=true;detail="Empty, unsupported market and mismatched email refused before valid signup."}
if(k==="A07"){detail="QA unverified fixture, verificationRequired="+z.data.verificationRequired+" protected storefront closed, plan selection required.";complete=!z.data.verificationRequired}
if(k==="A08"||k==="T02"){detail="QA only. Production policy not exercised."}
if(["T01","X01","C02"].includes(k)){const login=await x.login("newuser");console.log("LOGIN",id,login.code);const enable=await x.api("/owner/stores/"+match[0].id,"PUT",{action:"Activate",plan:"Launch"},x.executive);console.log("ACTIVATE",enable.code,enable.data?.message);detail="QA signup and protected store gate tested. Activation and email verification require separate evidence."}}
else{const req=email=>x.api('/auth/password-reset','POST',{email});const a=await req('alpha@example.com'),b=await req('absent@example.com');assert.equal(a.code,200);assert.deepEqual(a.data,b.data);assert.equal((await x.api('/owner/access')).code,401);if(k==="C02"){complete=true;detail="No identity disclosed and no session granted for either address."}}
console.log("WB "+JSON.stringify({id,status:complete?"Passed":"Partial",detail:detail||"Form and Worker onboarding checks complete. Specific workbook assertions outstanding."}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,126)}));process.exitCode=1}}
await browser.close()