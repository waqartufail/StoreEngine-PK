import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright-core";
const html=await readFile(new URL("../public/password-reset.html",import.meta.url),"utf8");
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{const p=await browser.newPage({viewport:{width:390,height:844}});let writes=0;await p.route("https://reset-fixture.example/**",async route=>{const req=route.request();if(req.method()==="POST"){const b=req.postDataJSON();if(b.action==="verify")return route.fulfill({json:{valid:true}});writes++;assert.equal(b.password,b.confirmation);return route.fulfill({json:{complete:true}});}return route.fulfill({contentType:"text/html",body:html});});await p.goto("https://reset-fixture.example/password-reset.html?mode=resetPassword&oobCode=fixture-only");const pwd=p.getByLabel("New password",{exact:true}),confirm=p.getByLabel("Confirm password",{exact:true});await pwd.waitFor();await pwd.fill("FixturePassword!123");await confirm.fill("DifferentPassword!123");await p.getByRole("button",{name:"Reset password"}).click();await p.getByText("Passwords do not match.",{exact:true}).waitFor();assert.equal(writes,0);await confirm.fill("FixturePassword!123");await p.getByRole("button",{name:"Reset password"}).click();await p.getByText("Password changed. Sign in with your new password.",{exact:true}).waitFor();assert.equal(writes,1);assert.equal(await pwd.isVisible(),false);assert.equal(new URL(p.url()).search,"");console.log("QA01C_A07_UI PASS: real custom reset form requires matching confirmation before network submission; URL code removed; valid matching submission reaches fixture completion.");
 for(const env of ["dev","qa"]){
  const source="https://storeengine-"+env+"-web.pages.dev",target="https://buildzy-"+env+".firebaseapp.com";
  const p=await browser.newPage();let resetPosts=0;await p.route(source+"/**",route=>{if(route.request().method()==="POST")resetPosts++;return route.fulfill({contentType:"text/html",body:html});});await p.route(target+"/**",route=>route.fulfill({contentType:"text/html",body:"<html><h1>Provider action fixture</h1></html>"}));
  for(const mode of ["verifyEmail","recoverEmail","verifyAndChangeEmail","revertSecondFactorAddition"]){
   const action=source+"/password-reset.html?"+new URLSearchParams({mode,oobCode:"fixture-code",apiKey:"fixture-public-key",lang:"en",continueUrl:"https://untrusted.example/"});
   await p.goto(action);await p.getByRole("heading",{name:"Provider action fixture"}).waitFor();const u=new URL(p.url());assert.equal(u.origin,target);assert.equal(u.pathname,"/__/auth/action");assert.equal(u.searchParams.get("mode"),mode);assert.equal(u.searchParams.get("oobCode"),"fixture-code");assert.equal(u.searchParams.get("apiKey"),"fixture-public-key");assert.equal(u.searchParams.has("continueUrl"),false);
  }
  await p.goto(source+"/password-reset.html?mode=unknown&oobCode=fixture-code&apiKey=fixture-public-key");await p.getByText("Invalid or unsupported account action link.").waitFor();assert.equal(resetPosts,0);await p.close();
  console.log("QA01C_ACTION_ROUTING "+env+" PASS: four non-reset actions delegated to pinned project handler; arbitrary continue URL dropped; unsupported action rejected; no provider mutation.");
 }
}finally{await browser.close();}
