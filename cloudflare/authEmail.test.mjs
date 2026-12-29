import {brandLogoPng,brandLogoContentId} from "../checkout-service/authEmailLogo.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {generateKeyPairSync} from "node:crypto";
import {defaultResetTemplate,validateTemplate,renderResetTemplate,upgradeDefaultLogo} from "../checkout-service/authEmailTemplate.mjs";
import {authEmailSettings,deliverResetEmail,generateResetLink,genericResetMessage,firebaseTemplate} from "./authEmail.mjs";
const db=new DatabaseSync(":memory:"),DB={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})}},run:async()=>db.prepare(sql).run()};}};
const private_key=generateKeyPairSync("rsa",{modulusLength:2048,privateKeyEncoding:{type:"pkcs8",format:"pem"},publicKeyEncoding:{type:"spki",format:"pem"}}).privateKey;
const env=name=>({DB,FIREBASE_PROJECT_ID:"buildzy-"+name,PAGES_ORIGIN:"https://storeengine-"+name+"-web.pages.dev",BUILDZY_AUTH_FIREBASE_SERVICE_ACCOUNT:JSON.stringify({project_id:"buildzy-"+name,client_email:"service@example.com",private_key}),BUILDZY_AUTH_EMAIL_API_KEY:"fixture-secret"});
test("saved Executive template, placeholder escaping, rejected unsafe markup",async()=>{
 const original=await authEmailSettings(env("dev"),"GET");assert.equal(original.enabled,false);
 const custom={...original,subject:"%APP_NAME% reset for %EMAIL%",senderEmail:"security@example.com",html:'<img src="%LOGO%" alt="Buildzy"><h1>%APP_NAME%</h1><p>%EMAIL% %ENVIRONMENT%</p><a href="%LINK%">Reset</a>'};
 const saved=await authEmailSettings(env("dev"),"PUT",custom);assert.equal(saved.revision,1);
 assert.equal((await authEmailSettings(env("qa"),"GET")).revision,0);
 const result=renderResetTemplate(saved,{email:"<fixture>&@example.com",link:"https://example.com/?a=1&b=2",environment:"dev"});assert.match(result.html,/&lt;fixture&gt;&amp;/);assert.match(result.html,/a=1&amp;b=2/);assert.match(result.html,/DEV/);
 for(const html of ['<script>alert(1)</script><a href="%LINK%">x</a>','<a href="https://evil.example">x</a>','<a href="%LINK%" onclick="evil()">x</a>','<img src="https://evil.example/%LINK%"><a href="%LINK%">x</a>','<a href="%LINK%">%UNKNOWN%</a>'])assert.throws(()=>validateTemplate({...custom,html}));
 await assert.rejects(()=>authEmailSettings(env("dev"),"PUT",custom),/changed/);
 await assert.rejects(()=>authEmailSettings(env("production"),"GET"),/unavailable/);
});
test("delivery OFF makes no calls; enabled sends saved template only to requester; provider failure stays generic",async()=>{
 const e=env("dev"),email="requester@example.com";let calls=0;
 const generate=async()=>{calls++;return e.PAGES_ORIGIN+"/password-reset?mode=resetPassword&oobCode=synthetic-code";};
 const fetcher=async(url,options)=>{calls++;assert.equal(url,"https://api.resend.com/emails");const body=JSON.parse(options.body);assert.deepEqual(body.to,[email]);assert.equal(body.subject,"Buildzy reset for "+email);assert.match(body.html,/synthetic-code/);assert.doesNotMatch(body.html,/%EMAIL%|%LINK%|%APP_NAME%|%ENVIRONMENT%|%LOGO%/);assert.match(body.html,/src="cid:buildzy-brand-logo"/);assert.deepEqual(body.attachments,[{filename:"buildzy-logo.png",content:brandLogoPng,content_type:"image/png",content_id:brandLogoContentId}]);return Response.json({id:"fixture"});};
 assert.deepEqual(await deliverResetEmail(e,email,{generate,fetcher}),{message:genericResetMessage});assert.equal(calls,0);
 const current=await authEmailSettings(e,"GET");await authEmailSettings(e,"PUT",{...current,enabled:true,resendEnabled:true});
 assert.deepEqual(await deliverResetEmail(e,email,{generate,fetcher}),{message:genericResetMessage});assert.equal(calls,2);
 assert.deepEqual(await deliverResetEmail(e,"unknown@example.com",{generate:async()=>{throw Error("unknown");},fetcher:async()=>{assert.fail("no send");}}),{message:genericResetMessage});
 const q=env("qa");delete q.BUILDZY_AUTH_EMAIL_API_KEY;await assert.rejects(()=>authEmailSettings(q,"PUT",{...defaultResetTemplate,senderEmail:"sender@example.com",enabled:true,revision:0}),/secrets/);
});
test("Firebase REST obtains OOB link only, canonical project URL, no default Firebase email",async()=>{
 const e=env("qa"),calls=[];const f=async(url,options)=>{calls.push(url);if(url==="https://oauth2.googleapis.com/token"){assert.ok(options.body.get("assertion").split(".").length===3);return Response.json({access_token:"fixture"});}assert.equal(url,"https://identitytoolkit.googleapis.com/v1/projects/buildzy-qa/accounts:sendOobCode");assert.equal(options.headers.Authorization,"Bearer fixture");assert.deepEqual(JSON.parse(options.body),{requestType:"PASSWORD_RESET",email:"requester@example.com",returnOobLink:true});return Response.json({email:"requester@example.com",oobLink:"https://buildzy-qa.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=fixture-code"});};
 assert.equal(await generateResetLink(e,"requester@example.com",f),e.PAGES_ORIGIN+"/password-reset?mode=resetPassword&oobCode=fixture-code");assert.equal(calls.length,2);
});

test("original Buildzy logo is valid PNG, default header and safe inline image only",()=>{const bytes=Buffer.from(brandLogoPng,"base64");assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(bytes.readUInt32BE(16),104);assert.equal(bytes.readUInt32BE(20),104);assert.ok(validateTemplate(defaultResetTemplate));const rendered=renderResetTemplate(defaultResetTemplate,{email:"sample@example.com",link:"https://example.invalid/reset",environment:"qa"});assert.match(rendered.html,/src="cid:buildzy-brand-logo"/);assert.doesNotMatch(rendered.html,/%LOGO%/);assert.throws(()=>validateTemplate({...defaultResetTemplate,html:'<img src="https://external.example/logo.png"><a href="%LINK%">Reset</a>'}));assert.throws(()=>validateTemplate({...defaultResetTemplate,subject:"%LOGO%"}));const custom={...defaultResetTemplate,html:'<h1>Custom</h1><a href="%LINK%">Reset</a>'};assert.equal(upgradeDefaultLogo(custom),custom);});

test("Firebase master adaptation preserves reset link and removes inline attachment",()=>{const t=firebaseTemplate(defaultResetTemplate,"dev");assert.equal(t.bodyFormat,"HTML");assert.match(t.body,/href="%LINK%"/);assert.doesNotMatch(t.body,/%LOGO%|<img|%APP_NAME%/);assert.match(t.subject,/Buildzy/);});
