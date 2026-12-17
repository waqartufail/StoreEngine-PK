import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

// Provider contract test with a synthetic signing key. No Google account or live service is used.
const client = "12345-newsletter.apps.googleusercontent.com";
const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const jwk = {
  ...publicKey.export({ format: "jwk" }),
  kid: "test-key",
  kty: "RSA",
  alg: "RS256",
};
const tokenFor = (extra = {}) => {
  const encode = (obj) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
  const segments =
    encode({ alg: "RS256", kid: jwk.kid }) +
    "." +
    encode({
      aud: client,
      iss: "https://accounts.google.com",
      exp: Math.floor(Date.now() / 1000) + 3600,
      email: "verified@example.test",
      email_verified: true,
      ...extra,
    });
  return (
    segments +
    "." +
    sign("RSA-SHA256", Buffer.from(segments), privateKey).toString("base64url")
  );
};

import {build} from "esbuild";
import {publicRequest,seed,store} from "../checkout-service/engine.mjs";
const rule={enabled:true,percent:15,minimum:0,googleOnly:true,googleEnabled:true,googleClientId:""};
const shop=Object.assign(store(1,"Fixture","Admin","merchant@example.test",{},"qa02-alpha"),{status:"Active",plan:"Apex",expiresAt:"2099-01-01",sessionVersion:1});
shop.config.newsletter=rule;
const state={...seed(),stores:[shop],googleClientId:client};
const call=publicRequest((write,fn)=>fn(state)),path="/stores/qa02-alpha/newsletter";
globalThis.fetch=async url=>{assert.equal(url,"https://www.googleapis.com/oauth2/v3/certs");return Response.json({keys:[jwk]})};
for(const credential of [tokenFor({aud:"wrong"}),tokenFor({email_verified:false}),tokenFor({exp:1}),tokenFor().replace(/\.[^.]+$/,".AA")])await assert.rejects(call(path,"POST",{consent:true,credential}));
await assert.rejects(call(path,"POST",{consent:false,credential:tokenFor()}));
const get=()=>call("/stores/qa02-alpha");assert.equal((await get()).newsletter.googleClientId,client);
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {NewsletterSignup} from "./src/CustomerFeatures";createRoot(document.getElementById("root")).render(<NewsletterSignup rule={window.rule} slug="qa02-alpha" claim={c=>window.code=c} t={x=>x}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),p=await browser.newPage();p.setDefaultTimeout(4500);
let widgets=0;
try{
await p.route("**/*",async r=>{
 const url=r.request().url();if(url==="https://fixture.example/")return r.fulfill({contentType:"text/html",body:'<div id="root"></div>'});
 if(url==="https://accounts.google.com/gsi/client"){widgets++;return r.fulfill({contentType:"text/javascript",body:`window.google={accounts:{id:{initialize(o){this.opts=o},renderButton(el){const btn=document.createElement("button");btn.textContent="Sign in with Google";btn.onclick=()=>this.opts.callback({credential:${JSON.stringify(tokenFor())}});el.append(btn)}}}}`})}
 if(url==="https://fixture.example/api"+path)return r.fulfill({json:await call(path,"POST",r.request().postDataJSON())});
 return r.abort()
});
await p.goto("https://fixture.example/");await p.evaluate(rule=>window.rule=rule,(await get()).newsletter);await p.addScriptTag({content:b.outputFiles.find(x=>x.path.endsWith(".js")).text});
await p.getByRole("heading",{name:"Newsletter welcome offer"}).waitFor();assert.equal(widgets,0);await p.getByLabel(/I agree to receive/).check();await p.getByText("Sign in with Google").click();await p.getByText("Your welcome discount is ready.").waitFor();assert.equal(widgets,1);assert.ok(await p.evaluate(()=>window.code));assert.equal(shop.subscribers.length,1);shop.config.newsletter={...rule,googleOnly:false,googleEnabled:false};assert.equal((await get()).newsletter.googleClientId,"");console.log("OK WEB-R018 current NewsletterSignup consent, signed identity, invalid signature/audience/expiry, toggle");
}finally{await browser.close()}