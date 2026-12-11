// CERT-12 browser regression uses synthetic issued records only. No merchant credentials,
// provider network access, or real issuance. It exercises the actual download button.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {issuedCertificateLocale,certificateLanguages} from "../../checkout-service/certificateLocales.mjs";
const cwd=fileURLToPath(new URL("../",import.meta.url));
const bundle=await build({stdin:{contents:`
 import React from "react";
 import {createRoot} from "react-dom/client";
 import CertificateDocumentPage from "./src/CertificateDocumentPage.jsx";
 import "./src/style.css";
 createRoot(document.getElementById("root")).render(<CertificateDocumentPage/>);
 `,loader:"jsx",resolveDir:cwd},bundle:true,write:false,outfile:"test.js",loader:{".png":"dataurl",".webp":"dataurl",".svg":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"'}});
const js=bundle.outputFiles.find(f=>f.path.endsWith(".js")).text,css=bundle.outputFiles.find(f=>f.path.endsWith(".css")).text;
const origin="https://certificate.test";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 const id="BZ-DEV-11111111-1111-4111-8111-111111111111";
 const record={id,policyKey:"payments:safepay",policyId:"payments",provider:"safepay",recipient:"QA Test Recipient",store:"QA Test Store",issuedAt:"2026-12-11T10:00:00Z",environment:"DEV",testOnly:true,issuer:"Buildzy",verificationUrl:"https://storeengine-dev-web.pages.dev/api/cert?id="+id};
 const productId="BZ-DEV-22222222-2222-4222-8222-222222222222";
 const product={...record,id:productId,policyKey:"products",policyId:"products",provider:"",verificationUrl:"https://storeengine-dev-web.pages.dev/api/cert?id="+productId};
 const productRow={id:productId,title:"Buildzy Product Master",policy_key:"products",provider:"",revoked_at:null};
 const paymentRow={id,title:"Buildzy Payment Integration Specialist",provider:"safepay",revoked_at:null};
 const errors=[];let revoked=false,requests=0,issued=false;
 await context.route(origin+"/**",async route=>{
  const u=new URL(route.request().url()),p=u.pathname;
  if(p==="/admin.html")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta charset="utf-8"><div id="root"></div><link rel="stylesheet" href="/test.css"><script src="/test.js"></script>'});
  if(p==="/test.js")return route.fulfill({contentType:"application/javascript",body:js});
  if(p==="/test.css")return route.fulfill({contentType:"text/css",body:css});
  if(p==="/api/admin/certification-status")return route.fulfill({json:{issued:issued?[productRow,paymentRow]:[]}});
  if(p==="/api/admin/certification-recheck"){assert.equal(route.request().method(),"POST");issued=true;return route.fulfill({json:{issued:[productRow,paymentRow],policies:[{key:"products",title:"Buildzy Product Master",completed:14,total:14,issued:productRow,testPilot:true,blockers:[]}]}});}
  if(p==="/api/admin/certificate-document"){
   requests++;
   if(revoked)return route.fulfill({status:404,json:{message:"Certificate unavailable."}});
   const language=u.searchParams.get("language"),locale=issuedCertificateLocale(language);
   const item=u.searchParams.get("id")===productId?product:record;
   return route.fulfill({json:{...item,language,dir:locale.dir,title:locale.titles[item.policyId]}});
  }
  if(/^\/certificate-(?:art|logos\/payments)\/[A-Za-z0-9_.-]+$/.test(p)){
   const ext=p.split(".").at(-1).toLowerCase();
   return route.fulfill({contentType:ext==="svg"?"image/svg+xml":ext==="png"?"image/png":"image/webp",body:await readFile(new URL("../public"+p,import.meta.url))});
  }
  return route.fulfill({status:404,body:"Not found"});
 });
 const page=await context.newPage();page.setDefaultTimeout(20000);page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+"/admin.html?certificateDocument=1");
 await page.getByRole("button",{name:"Recheck saved progress"}).click();
 await page.locator(".bzCertificate-products").waitFor();
 assert.equal(await page.getByLabel("Certificate",{exact:true}).inputValue(),productId);
 assert.ok(await page.getByRole("button",{name:"Download PDF",exact:true}).isEnabled());
 assert.ok(await page.getByRole("button",{name:"Print / Save as PDF",exact:true}).isEnabled());
 await page.getByRole("button",{name:"Recheck saved progress"}).click();
 await page.locator(".bzCertificate-products").waitFor();
 assert.equal(await page.getByLabel("Certificate",{exact:true}).inputValue(),productId);
 assert.ok(await page.getByRole("button",{name:"Download PDF",exact:true}).isEnabled());
 console.log("CERT-12 Product Master auto-selection and repeat recheck passed.");
 assert.deepEqual(await page.getByLabel("Certificate language").locator("option").evaluateAll(o=>o.map(v=>v.value)),Object.keys(certificateLanguages));
 for(const item of [product,record]){
  await page.getByLabel("Certificate",{exact:true}).selectOption(item.id);
  for(const language of Object.keys(certificateLanguages)){
  await page.getByLabel("Certificate language").selectOption(language);
  const article=page.locator(".bzCertificate-"+item.policyId+"[lang='"+language+"']");
  await article.waitFor();
  await article.locator("[data-artwork-status=ready]").waitFor();
  if(item.provider)await article.locator(".bzCertPaymentMark-heading[data-logo-status=loaded]").waitFor();
  assert.equal(await article.getAttribute("dir"),["ar","ur"].includes(language)?"rtl":"ltr");
  assert.ok((await article.innerText()).includes(item.id));
  assert.ok((await article.innerText()).includes(issuedCertificateLocale(language).testNotice));
  assert.equal(await article.locator(".bzCertVerificationQr").getAttribute("href"),item.verificationUrl);
  const before=requests;
  const download=page.waitForEvent("download",{timeout:30000});
  await page.getByRole("button",{name:"Download PDF",exact:true}).click();
  const file=await download;
  assert.equal(file.suggestedFilename(),item.id+"-"+language+".pdf");
  const pdf=await readFile(await file.path());
  assert.ok(pdf.length>10000);
  assert.equal(pdf.subarray(0,8).toString(),"%PDF-1.4");
  assert.ok(pdf.includes(Buffer.from("/Width 3500 /Height 2500")));
  assert.ok(pdf.includes(Buffer.from("/Count 1")));
  assert.ok(requests>=before+2,"export must validate before and after rendering");
  await page.getByRole("button",{name:"Download PDF",exact:true}).waitFor();
  console.log("CERT-12 Chromium download passed: "+item.policyId+" / "+language+" ("+pdf.length+" bytes)");
  }
 }
 revoked=true;
 await page.getByRole("button",{name:"Download PDF",exact:true}).click();
 await page.getByRole("alert").waitFor();
 assert.ok(await page.getByRole("button",{name:"Download PDF",exact:true}).isDisabled());
 assert.deepEqual(errors,[]);
 await context.close();
}finally{await browser.close();}
