import {loginProviderMock} from "../frontend/local/loginProviderMock.mjs";
const protectedLoginMock=loginProviderMock();
import assert from "node:assert/strict";
import { serviceClient, serviceOrigin, firebaseSettings, requiresEmailVerification, firebaseGoogle, sendPasswordReset } from "../frontend/local/checkoutClient.js";

globalThis.location = new URL("https://waqartufail.github.io/StoreEngine-PK/admin.html");
globalThis.NATUR_WALA_CHECKOUT_ORIGIN = "https://storeengine-api.samar4250.workers.dev";
const legacyLocation = globalThis.location;
for (const host of ["storeengine-dev-web.pages.dev","preview.storeengine-dev-web.pages.dev"]) {
  globalThis.location = new URL("https://" + host + "/admin.html");
  assert.equal(serviceOrigin(), "https://storeengine-api-dev.samar4250.workers.dev");
}
globalThis.location = new URL("https://storeengine-qa-web.pages.dev/admin.html");
assert.equal(serviceOrigin(),"https://storeengine-api-qa.samar4250.workers.dev");
assert.equal(requiresEmailVerification(),false);
const qaKey=firebaseSettings().apiKey;
globalThis.location = new URL("https://storeengine-dev-web.pages.dev/admin.html");
assert.equal(requiresEmailVerification(),false);
assert.notEqual(firebaseSettings().apiKey,qaKey);
globalThis.location = legacyLocation;
assert.equal(requiresEmailVerification(),true);
assert.equal(serviceOrigin(), "https://storeengine-api.samar4250.workers.dev");
const sessions = new Map();
globalThis.sessionStorage = {
  getItem: (key) => sessions.get(key) || null,
  setItem: (key, value) => sessions.set(key, value),
  removeItem: (key) => sessions.delete(key),
};
globalThis.NATUR_WALA_AUTH_MODE = "firebase";
globalThis.NATUR_WALA_FIREBASE_API_KEY = "public-api-key";
const observed = [];
globalThis.fetch = async (input, options) => {
  const url = String(input);
  const body = JSON.parse(options?.body || "{}");
  observed.push({ url, body, headers: options?.headers });
  if (url.includes("/api/auth/login-"))return protectedLoginMock(url,options,credentials=>{
    assert.equal(credentials.email,"test@example.com");
    assert.equal(credentials.password,"my-strong-password");
    return Response.json({idToken:"temporary-firebase-token"});
  });
  if (url.includes("identitytoolkit.googleapis.com")) {
    if (url.includes("sendOobCode")) return Response.json({ email: "test@example.com" });
    return Response.json({ idToken: "temporary-firebase-token" });
  }
  if (url.endsWith("/api/auth/owner/login")) {
    if (globalThis.NATUR_WALA_AUTH_MODE === "firebase")
      assert.deepEqual(body, { firebaseIdToken: "temporary-firebase-token" });
    return Response.json({ token: "storeengine-owner-session" });
  }
  if(url.endsWith("/api/auth/admin/login")) {assert.deepEqual(body,{firebaseIdToken:"temporary-firebase-token",inviteCode:"staff-invite-code"});return Response.json({token:"storeengine-admin-session"});}
  if (url.endsWith("/api/auth/signup")) {
    assert.equal(body.email, "new@example.com");
    assert.equal(body.slug,"new-boutique");
    assert.equal(body.firebaseIdToken, "temporary-firebase-token");
    assert.equal("password" in body, false);
    return Response.json({ slug: "new-store-1" });
  }
  if (url.endsWith("/api/owner/executives")) {
    assert.deepEqual(body, { email: "another@example.com", firebaseIdToken: "temporary-firebase-token" });
    return Response.json(["another@example.com"]);
  }
  return Response.json({ status: "ok" });
};
const client = serviceClient("https://storeengine-api.test", true);
assert.equal((await client("/auth/owner/login", "POST", {
  email: "test@example.com", password: "my-strong-password",
})).token, "storeengine-owner-session");
assert.equal(observed.length,3);
assert.ok(!JSON.stringify(observed).includes("my-strong-password"));
assert.ok(observed[1].body.ciphertext);
assert.equal(observed[2].body.firebaseIdToken, "temporary-firebase-token");
assert.equal((await client("/auth/signup", "POST", {
  name: "New Store", adminName: "Manager", email: "new@example.com", slug:"new-boutique", password: "my-strong-password",
})).slug, "new-store-1");
assert.equal(observed.filter((x) => x.url.includes("sendOobCode")).length, 1);
await client("/owner/executives", "POST", {
  email: "another@example.com", password: "another-strong-password",
});
assert.equal(observed.filter((x) => x.url.includes("sendOobCode")).length, 2);
assert.match((await client("/auth/password-reset", "POST", { email: "test@example.com" })).message, /password reset link/);
assert.deepEqual(observed.at(-1).body, { requestType: "PASSWORD_RESET", email: "test@example.com" });
assert.equal(observed.filter((x) => x.url.endsWith("/api/auth/password-reset")).length, 0);
// Google credential exchange must never ask for a password or bypass role login.
const googleToken=await firebaseGoogle("mock-google-access-token");
assert.equal(googleToken,"temporary-firebase-token");
assert.match(observed.at(-1).url,/accounts:signInWithIdp/);
assert.match(observed.at(-1).body.postBody,/providerId=google.com/);
const startGoogle=observed.length;
assert.equal((await client("/auth/admin/login","POST",{firebaseIdToken:googleToken,inviteCode:"staff-invite-code"})).token,"storeengine-admin-session");
assert.equal((await client("/auth/owner/login","POST",{firebaseIdToken:googleToken})).token,"storeengine-owner-session");
assert.equal(observed.length,startGoogle+2,"Google login must forward the Firebase token directly");
assert.ok(observed.slice(startGoogle).every(x=>!x.url.includes("identitytoolkit.googleapis.com")&&!Object.hasOwn(x.body,"password")));
const resetFetch=globalThis.fetch;
try{
 globalThis.fetch=async()=>Response.json({error:{message:"EMAIL_NOT_FOUND"}},{status:400});
 assert.match((await sendPasswordReset("missing@example.com")).message,/If this email/);
 globalThis.fetch=async()=>Response.json({error:{message:"INTERNAL_ERROR"}},{status:500});
 await assert.rejects(sendPasswordReset("test@example.com"),/could not be requested/);
}finally{globalThis.fetch=resetFetch;}
globalThis.NATUR_WALA_AUTH_MODE = "";
const countBefore=observed.length;
await assert.rejects(client("/auth/owner/login","POST",{email:"test@example.com",password:"legacy-password"}),/protected login/i);
assert.equal(observed.length,countBefore);
console.log("StoreEngine Firebase browser client: login, signup, verification, password reset and plaintext rejection passed.");

// Custom domains must use hostname identity without a tenant query parameter.
globalThis.window={NW_LOCAL:{fixedDomain:true,multiStore:true,published:true}};
const {link}=await import("../frontend/src/navigation.js");
assert.equal(link("/store/chai-shai"),"/");
assert.equal(link("/store/chai-shai/products/42"),"/?product=42");
window.NW_LOCAL.fixedDomain=false;
assert.equal(link("/store/chai-shai"),"index.html?store=chai-shai");
assert.equal(link("/store/chai-shai/products/42"),"index.html?store=chai-shai&product=42");

const {seoHead}=await import("../checkout-service/seoPublic.mjs");
const loadingHead=logo=>seoHead({origin:"https://shop.example.com",slug:"my-shop",brand:{name:"My Shop",logo},custom:true});
assert.ok(loadingHead("https://example.com/logo.png?a=1&b=2").includes('name="buildzy-loading-logo" content="https://example.com/logo.png?a=1&amp;b=2"'));
assert.ok(loadingHead("data:image/png;base64,AAAA").includes('name="buildzy-loading-store" content="my-shop"'));
assert.ok(!loadingHead("javascript:alert(1)").includes("buildzy-loading-logo"));

// DEV and QA browser requests are same-origin; legacy clients stay unchanged.
const {requestOrigin}=await import("../frontend/local/checkoutClient.js");
for(const environment of ["dev","qa"]){
 globalThis.location=new URL("https://preview.storeengine-"+environment+"-web.pages.dev/admin.html");
 assert.equal(requestOrigin(serviceOrigin()),location.origin);
 let requests=0;
 globalThis.fetch=async(input,options)=>{requests++;assert.equal(String(input),location.origin+"/api/directory");return Response.json([]);};
 assert.deepEqual(await serviceClient(serviceOrigin())("/directory"),[]);assert.equal(requests,1);
 globalThis.fetch=async()=>{requests++;throw Error("network unavailable");};
 await assert.rejects(serviceClient(serviceOrigin())("/stores/test/orders","POST",{}),/connection-health/);
 assert.equal(requests,2,"Mutations must never be automatically replayed");
}
globalThis.location=legacyLocation;
assert.equal(requestOrigin(serviceOrigin()),serviceOrigin());

const {createOfflineSync,offlineEdit}=await import("../frontend/local/offlineSync.js");
assert.equal(offlineEdit("/admin/brand","PUT",{version:1}),true);
assert.equal(offlineEdit("/admin/orders","POST",{version:1}),false);
assert.equal(offlineEdit("/auth/admin/login","POST",{version:1}),false);
{
 const rows=new Map();const store={get:async k=>rows.get(k),add:async r=>{assert(!rows.has(r.scope));rows.set(r.scope,r);},put:async r=>rows.set(r.scope,r),remove:async k=>rows.delete(k)};
 let token="session-one",online=false,conflict=false,attempts=[];
 const opts={endpoint:"dev",getToken:()=>token,scope:async(e,t)=>e+t,store,id:()=>"stable-id",send:async(path,method,body,id,t)=>{attempts.push({id,t,body});if(!online)throw Object.assign(Error("offline"),{network:true});if(conflict)throw Object.assign(Error("version conflict"),{status:409});return {version:2};}};
 const sync=createOfflineSync(opts);
 await assert.rejects(sync.save("/admin/brand","PUT",{version:1,name:"Test"}),/Saved on this device/);
 assert.equal((await sync.status()).id,"stable-id");
 token="other-session";await sync.flush();assert.equal(attempts.length,1);
 token="session-one";online=true;await createOfflineSync(opts).flush();
 assert.equal(attempts.length,2);assert.deepEqual(attempts[0],attempts[1]);assert.equal(await sync.status(),undefined);
 online=false;await assert.rejects(sync.save("/admin/seo/store","PUT",{version:2,seo:{title:"Test"}}),/Saved on this device/);
 online=true;conflict=true;await sync.flush();assert.match((await sync.status()).blocked,/version conflict/);
 const count=attempts.length;await sync.flush();assert.equal(attempts.length,count);
 await sync.discard();assert.equal(await sync.status(),undefined);
}

 // Exercise the actual client used by custom-domain storefronts, including paid receipt retrieval.
{
 const {connectedStoreClient}=await import("../frontend/local/connectedStore.mjs");
 const requests=[];
 const body={id:"existing-payment",access:"existing-access",tracker:"track_existing"};
 const paid={status:"paid",order:{id:123,total:950}};
 const client=connectedStoreClient("https://shop.example.com","my-shop",async(url,options)=>{
  requests.push({url,method:options.method,body:JSON.parse(options.body),headers:options.headers});
  return Response.json(paid);
 });
 assert.deepEqual(await client("/stores/my-shop/payment-status","POST",body),paid);
 assert.deepEqual(requests,[{url:"https://shop.example.com/api/stores/my-shop/payment-status",method:"POST",body,headers:{"Content-Type":"application/json","X-NW-Request":"portal"}}]);
 await assert.rejects(client("/stores/other-shop/payment-status","POST",body),e=>e.status===403);
 await assert.rejects(client("/admin/sandbox-payments","GET"),e=>e.status===403);
 await assert.rejects(client("/stores/my-shop/payment-webhook","POST",body),e=>e.status===403);
 assert.equal(requests.length,1);
}

{
 const {readJourney,flowSteps,journeySectionVisible}=await import("../frontend/src/checkoutJourney.js");
 const f=readJourney({guest:{mode:"sequential"}}).guest;
 assert.deepEqual(flowSteps(f),["shipping","payment"]);
 assert.equal(flowSteps(readJourney({guest:{mode:"custom"}}).guest).at(-1),"review");
 assert.equal(flowSteps(readJourney({guest:{mode:"custom",review:false}}).guest).at(-1),"payment");
 assert.equal(f.layout,"split");assert.equal(f.summaryPosition,"right");
 assert(journeySectionVisible(f,"shipping","customer"));assert(journeySectionVisible(f,"shipping","discounts"));assert(!journeySectionVisible(f,"shipping","payment"));
 assert.deepEqual(flowSteps(readJourney({guest:{mode:"sequential",review:true}}).guest),["shipping","payment","review"]);
 assert.equal(readJourney({guest:{paymentStyle:"invalid"}}).guest.paymentStyle,"radio");
 assert.equal(readJourney({confirmation:{layout:"full"}}).confirmation.layout,"full");
}

{
 const {embeddedBilling,embeddedStatusMessage}=await import("../frontend/src/embeddedPaymentFlow.mjs");
 assert.equal(embeddedBilling({street_1:"Test",city:"Lahore",country:"PK"}),null);
 assert.deepEqual(embeddedBilling({street_1:"Test address",city:"Lahore",country:"pk",state:"Punjab",postal_code:"54000"}),{street_1:"Test address",city:"Lahore",country:"PK",state:"Punjab",postal_code:"54000"});
 assert.match(embeddedStatusMessage({status:"pending",providerState:"TRACKER_STARTED",nextAction:"PAYER_AUTH_ENROLLMENT"},"device authentication"),/PAYER_AUTH_ENROLLMENT/);
 assert.match(embeddedStatusMessage({status:"paid"},"verifying"),/Payment verified/);
 assert(!embeddedStatusMessage({providerState:"secret card data",nextAction:"bad token"},"validating").includes("secret card data"));
}

{
 const {embeddedPreparationAllowed}=await import("../frontend/src/embeddedPaymentFlow.mjs");
 const ready={selected:true,checkout:true,finalStep:true,deliveryReady:true,validBag:true,preview:false,busy:false,pending:false};
 assert.equal(embeddedPreparationAllowed(ready),true);
 for(const key of ["selected","checkout","finalStep","deliveryReady","validBag"])assert.equal(embeddedPreparationAllowed({...ready,[key]:false}),false);
 for(const key of ["preview","busy","pending"])assert.equal(embeddedPreparationAllowed({...ready,[key]:true}),false);
}

{
 const {mountConfiguredAtom,claimAuthentication,embeddedErrorCategory}=await import("../frontend/src/embeddedPaymentFlow.mjs");
 const host={firstChild:null,appendChild(node){assert.equal(node.authToken,"test");assert.equal(node.tracker,"track_test");assert.equal(node.deviceDataCollectionJWT,"test-device");this.firstChild=node;}};
 const doc={createElement(tag){return {tag};}};
 const node=mountConfiguredAtom(doc,host,"safepay-payer-auth-atom",{authToken:"test",tracker:"track_test",deviceDataCollectionJWT:"test-device"});
 assert.equal(node,host.firstChild);
 assert.throws(()=>mountConfiguredAtom(doc,host,"safepay-payer-auth-atom",{}),/already mounted/);
 const claim={current:false};assert.equal(claimAuthentication(claim),true);assert.equal(claimAuthentication(claim),false);
 assert.equal(embeddedErrorCategory({status:{errors:["operation in progress"]}}),"Operation already in progress");
 assert.equal(embeddedErrorCategory({errorMessage:"request is not authorized to perform this action"}),"Authorization rejected");
 assert.equal(embeddedErrorCategory({errorMessage:"private token"}),"No recognized provider error code");
}

// Retry only a transient GET transport failure; Google discovery never sends a stale owner token.
{globalThis.location=new URL("https://storeengine-dev-web.pages.dev/admin.html");const origin=serviceOrigin();sessions.set("storeengine.session./."+origin+".owner","stale-owner");let attempts=0;globalThis.fetch=async(url,options)=>{attempts++;assert.equal(options.headers.Authorization,undefined);if(attempts===1)throw new TypeError("connection reset");return Response.json({clientId:"test"});};assert.equal((await serviceClient(origin,true)("/auth/owner/google")).clientId,"test");assert.equal(attempts,2);globalThis.location=legacyLocation;}

// A bounded design failover/probe must not be cut short by the ordinary 25-second deadline.
const timeouts=[],nativeTimeout=AbortSignal.timeout,priorFetch=globalThis.fetch;
globalThis.fetch=async()=>Response.json({status:"ok"});
AbortSignal.timeout=ms=>{timeouts.push(ms);return nativeTimeout(ms);};
try{
 const probeClient=serviceClient("https://storeengine-api.test",true);
 await probeClient("/owner/ai-provider","POST",{operation:"probe-design-pool",provider:"qwen",confirm:true});
 await probeClient("/owner/ai-provider","POST",{operation:"probe-design",confirm:true});
 await probeClient("/admin/workspace-help","POST",{mode:"design",question:"Synthetic design"});
 await probeClient("/admin/workspace-help","POST",{mode:"revise-design",question:"Synthetic revision"});
 await probeClient("/owner/ai-provider","GET");
 await probeClient("/admin/workspace-help","POST",{question:"Synthetic guidance"});
 assert.deepEqual(timeouts,[45_000,45_000,65_000,65_000,25_000,25_000]);
}finally{AbortSignal.timeout=nativeTimeout;globalThis.fetch=priorFetch;}

// DB-05. Fake time and visibility, without network or browser storage.
{
 const {visiblePoll,coalesceReads,observeRequest}=await import("../frontend/local/polling.mjs");
 const {test}=await import("node:test");
 await test("in-flight GETs isolate sessions, mutations, failures and query parameters",async()=>{
  let token="A",calls=0,release;
  const wait=new Promise(resolve=>release=resolve);
  const api=coalesceReads(async path=>{calls++;if(path==="/error")throw Error("offline");await wait;return {items:[]};},()=>token);
  const a=api("/orders?page=1"),b=api("/orders?page=1");
  assert.equal(calls,1);
  const c=api("/orders?page=2");
  token="B";const d=api("/orders?page=1");
  assert.equal(calls,3);
  const e=api("/orders","POST",{}),f=api("/orders","POST",{}),g=api("/orders?page=1");
  assert.equal(calls,6);
  release();
  const [first,second]=await Promise.all([a,b,c,d,e,f,g]);
  first.items.push(1);assert.deepEqual(second.items,[]);
  await api("/orders?page=1");assert.equal(calls,7);
  await assert.rejects(()=>api("/error"));await assert.rejects(()=>api("/error"));assert.equal(calls,9);
 });
 await test("polling pauses, backs off on handled errors, resumes once and cleans up",async t=>{
  const doc=Object.assign(new EventTarget(),{hidden:true}),win=new EventTarget();
  const originalDoc=globalThis.document,originalWin=globalThis.window;
  try{
   globalThis.document=doc;globalThis.window=win;
   t.mock.timers.enable({apis:["Date","setTimeout"],now:10});
   let calls=0,release;
   const flush=()=>new Promise(resolve=>setImmediate(resolve));
   const stop=visiblePoll(async()=>{
    calls++;
    if(calls===1)await observeRequest(Promise.reject(Error("503"))).catch(()=>{});
    if(calls===2)await new Promise(resolve=>release=resolve);
   },1000,{immediate:true,focus:true});
   const show=hidden=>{doc.hidden=hidden;doc.dispatchEvent(new Event("visibilitychange"));};
   const focus=()=>win.dispatchEvent(new Event("focus"));
   t.mock.timers.tick(5000);assert.equal(calls,0);
   show(false);focus();await flush();assert.equal(calls,1);
   t.mock.timers.tick(1999);focus();assert.equal(calls,1);
   t.mock.timers.tick(1);focus();assert.equal(calls,2);
   t.mock.timers.tick(10000);assert.equal(calls,2);
   release();await flush();t.mock.timers.tick(1000);await flush();assert.equal(calls,3);
   show(true);t.mock.timers.tick(5000);assert.equal(calls,3);
   show(false);await flush();assert.equal(calls,4);
   stop();focus();show(false);t.mock.timers.tick(8000);assert.equal(calls,4);
  }finally{globalThis.document=originalDoc;globalThis.window=originalWin;}
 });
}

{
 const {test}=await import("node:test");
 const {visiblePoll,observeRequest}=await import("../frontend/local/polling.mjs");
 await test("DB-10 a quota failure defers automatic reads until Retry-After, including focus",async t=>{
  const doc=Object.assign(new EventTarget(),{hidden:false}),win=new EventTarget();
  const original=[globalThis.document,globalThis.window];
  let stop;
  try{
   globalThis.document=doc;globalThis.window=win;
   t.mock.timers.enable({apis:["Date","setTimeout"],now:100});
   let calls=0;
   stop=visiblePoll(async()=>{
    calls++;
    await observeRequest(Promise.reject(Object.assign(Error("quota"),{code:"D1_DAILY_QUOTA",retryAfter:3600}))).catch(()=>{});
   },8000,{immediate:true,focus:true});
   await new Promise(resolve=>setImmediate(resolve));
   t.mock.timers.tick(3599999);win.dispatchEvent(new Event("focus"));assert.equal(calls,1);
   t.mock.timers.tick(1);assert.equal(calls,2);
  }finally{stop?.();[globalThis.document,globalThis.window]=original;}
 });
}
