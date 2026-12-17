import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import Payment from "./src/SafepayEmbedded";import "./src/style.css";
window.counts={start:0,status:0,finish:0,submit:0,cancel:0};
createRoot(document.getElementById("root")).render(<Payment session={{tracker:"track_test",authToken:"mock",amount:10000,currency:"PKR"}} label="Pay" onStart={async()=>{counts.start++;if(window.mode==="timeout")throw Error("timeout")}} onVerify={()=>counts.finish++} onCancelDraft={()=>counts.cancel++} onStatus={async()=>{counts.status++;return {status:window.mode==="success"?"paid":"pending"}}}/>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"plans.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{for(const mode of ["success","failure","cancel","decline","invalid","timeout","back"]){
const p=await browser.newPage();p.setDefaultTimeout(2900);const errors=[];p.on("pageerror",e=>errors.push(e.message));
await p.setContent('<div id="root"></div>');await p.evaluate(mode=>{
 window.mode=mode;
 customElements.define("safepay-card-atom",class extends HTMLElement{
 connectedCallback(){this.onReady()}fetchValidity(){return Promise.resolve(mode!=="invalid")}
 submit(){window.counts.submit++;if(mode==="decline")return this.onError({});this.onProceedToAuthentication({accessToken:"test",deviceDataCollectionURL:"https://example.test"})}
 });
 customElements.define("safepay-payer-auth-atom",class extends HTMLElement{connectedCallback(){this.onPayerAuthenticationRequired();setTimeout(()=>{if(mode==="success")this.onPayerAuthenticationSuccess();else if(mode==="cancel")this.onPayerAuthenticationUnavailable();else this.onPayerAuthenticationFailure()},75)}});
},mode);await p.addStyleTag({content:css});await p.addScriptTag({content:js});
await p.getByText(/Ready to pay. No payment/).waitFor();
for(const [i,v] of ["Test road","Lahore","Punjab","54000","PK"].entries())await p.locator("input").nth(i).fill(v);
if(mode==="back")await p.getByRole("button",{name:/Cancel unsubmitted/}).click();
else await p.getByRole("button",{name:"Pay",exact:true}).evaluate(b=>{b.click();b.click();b.click()});
await p.waitForTimeout(320);const c=await p.evaluate(()=>window.counts);
console.log(mode,c,(await p.locator('body').innerText()).slice(0,128));assert.deepEqual(errors,[]);
assert.equal(c.cancel,Number(mode==="back"));assert.equal(c.submit,Number(!["back","invalid","timeout"].includes(mode)));assert.equal(c.start,Number(!["back","invalid"].includes(mode)));assert.equal(c.finish,Number(mode==="success"));assert.equal(c.status,c.start);console.log("OK LIVE-R034 R035",mode);await p.close()
}}finally{await browser.close()}