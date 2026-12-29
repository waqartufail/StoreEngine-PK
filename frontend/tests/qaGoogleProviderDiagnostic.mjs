import assert from "node:assert/strict";
const base="https://storeengine-qa-web.pages.dev";
const discovery=await fetch(base+"/api/auth/owner/google",{cache:"no-store",signal:AbortSignal.timeout(20000)});assert.equal(discovery.status,200);const d=await discovery.json();assert.equal(d.authOrigin,base);assert.ok(d.firebaseApiKey);
const release=await fetch(base+"/buildzy-release.json",{cache:"no-store"});const build=release.ok?await release.json():{};
const init=await fetch("https://buildzy-qa.firebaseapp.com/__/firebase/init.json",{cache:"no-store",signal:AbortSignal.timeout(20000)});let config={};if(init.ok)config=await init.json().catch(()=>({}));
console.log("QA_AUTH_CONFIG "+JSON.stringify({deployedCommit:build.commit,discoveryClientId:d.clientId,projectId:config.projectId,projectNumber:config.messagingSenderId,initHttp:init.status}));
const result=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key="+encodeURIComponent(d.firebaseApiKey),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({providerId:"google.com",continueUri:"https://buildzy-qa.firebaseapp.com/__/auth/handler"}),signal:AbortSignal.timeout(20000)});
const a=await result.json();if(!result.ok){console.log("QA_AUTH_PROVIDER "+JSON.stringify({http:result.status,category:String(a.error?.message||"unclassified").split(" : ")[0].slice(0,120)}));throw Error("QA Google provider discovery failed");}
const url=new URL(a.authUri);assert.equal(url.hostname,"accounts.google.com");const id=url.searchParams.get("client_id");assert.match(id,/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/);console.log("QA_AUTH_PROVIDER "+JSON.stringify({http:result.status,providerClientId:id,discoveryMatches:id===d.clientId,projectNumberMatches:config.messagingSenderId?String(config.messagingSenderId)===id.split("-")[0]:null}));
// No actual consent, authorization code, identity creation, session or password changes.
