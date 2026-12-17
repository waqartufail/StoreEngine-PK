// Run from frontend with Chromium installed: node tests/customerSessionExpiry.mjs
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const bundle=await build({
  stdin:{loader:"jsx",resolveDir:process.cwd(),contents:`
    import React from "react";
    import {createRoot} from "react-dom/client";
    import Customer from "./src/CustomerAccount";
    function Buyer(){
      const [account,setAccount]=React.useState({email:"buyer@example.com",token:"fixture"});
      return <Customer slug="shop" mode={location.pathname.slice(1)}
        account={account} setAccount={setAccount} close={()=>{}} brand={{name:"Shop"}}/>;
    }
    createRoot(document.getElementById("root")).render(<Buyer/>);
  `},
  bundle:true,write:false,outfile:"buyer.js",
  loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},
  define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}
});
const browser=await chromium.launch();
try {
  for(const mode of ["orders","addresses"]){
    const page=await browser.newPage();
    page.setDefaultTimeout(5500);
    const button=name=>page.getByRole("button",{name,exact:true}).first();
    let expired=false;
    await page.route("**/*",route=>{
      const url=new URL(route.request().url());
      if(url.origin!=="https://fixture.example")return route.abort();
      if(url.pathname==="/buyer.js")return route.fulfill({
        contentType:"application/javascript",body:bundle.outputFiles.find(f=>f.path.endsWith(".js")).text
      });
      if(url.pathname==="/"+mode)return route.fulfill({
        contentType:"text/html",body:'<div id="root"></div><script src="/buyer.js"></script>'
      });
      if(!url.pathname.startsWith("/api/stores/shop/customer/"))return route.abort();
      if(expired)return route.fulfill({status:401,json:{message:"Expired"}});
      const order={id:25,orderNumber:"QA25",total:150,items:[{productName:"Tea",quantity:1,unitPrice:150}],status:"Confirmed",createdAt:new Date().toISOString()};
      const address={id:1,label:"Home",customerName:"Buyer",city:"Karachi",address:"Private street",phone:"03001234567"};
      return route.fulfill({json:[mode==="orders"?order:address]});
    });
    await page.goto("https://fixture.example/"+mode);
    const orders=mode==="orders";
    await button(orders?"View order details":"Edit").click();
    if(orders)await button("Download invoice").waitFor();
    else await page.locator("form input").last().fill("Changed street");
    expired=true;
    const rejected=page.waitForResponse(r=>r.status()===401);
    await button(orders?"Refresh tracking status":"Save address").click();
    await rejected;
    await page.locator("input[type=password]").waitFor();
    assert.doesNotMatch(await page.locator("body").innerText(),/Private street|QA25|Download invoice|Save address/);
    await page.close();
    console.log("OK expired session",mode);
  }
} finally {
  await browser.close();
}
