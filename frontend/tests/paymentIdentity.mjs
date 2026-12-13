import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {readFile} from "node:fs/promises";
import {paymentCertificateLogos} from "../src/paymentCertificateLogos.mjs";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import PaymentIdentity from "./src/PaymentIdentity.jsx";import SubscriptionPaymentCard from "./src/SubscriptionPaymentCard.jsx";import "./src/style.css";import "./src/dashboard.css";const root=createRoot(document.querySelector("#root"));root.render(<main><div id="logos">{Object.entries(window.assets).map(([id,a])=><PaymentIdentity key={id} adapterId={id} label={a.name}/>)}</div><PaymentIdentity adapterId="stripe" label="My card gateway"/><PaymentIdentity adapterId="custom" label="Safepay"/><SubscriptionPaymentCard pending={{plan:"Monthly",status:"pending",environment:"sandbox",checkoutMode:"hosted",adapterId:"safepay",providerName:"Platform Safepay"}} clock={0} monitorUntil={600000} nextCheck={30000} amountLabel="PKR 15,000"/></main>);`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"logo.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"'}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:390,height:900}});
 await page.route("https://payment-logo.example/**",async route=>{const path=new URL(route.request().url()).pathname;if(path.startsWith("/certificate-logos/payments/")){const asset=Object.values(paymentCertificateLogos).find(a=>path==="/"+a.directory+"/"+a.file);if(!asset)return route.fulfill({status:404});return route.fulfill({body:await readFile("public/"+asset.directory+"/"+asset.file),contentType:asset.file.endsWith(".svg")?"image/svg+xml":"image/png"});}return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>'});});
 await page.goto("https://payment-logo.example/");await page.evaluate(a=>window.assets=a,paymentCertificateLogos);await page.addStyleTag({content:css});await page.addScriptTag({content:js});
 await page.waitForFunction(n=>{const images=[...document.querySelectorAll("#logos img")];return images.length===n&&images.every(i=>i.complete&&i.naturalWidth>0);},Object.keys(paymentCertificateLogos).length);
 assert.equal(await page.locator(".bzPaymentIdentity").filter({hasText:"My card gateway"}).locator("img").getAttribute("src"),"/certificate-logos/payments/stripe.svg");
 assert.equal(await page.locator(".bzPaymentIdentity").filter({hasText:/^Safepay$/}).last().locator("img").count(),0);
 assert.equal(await page.locator(".bzSubscriptionPayment .bzPaymentIdentity").locator("img").getAttribute("src"),"/certificate-logos/payments/Safepay.svg");
 console.log("All 13 provider assets, renamed gateway, custom fallback and subscription identity verified.");
}finally{await browser.close();}
