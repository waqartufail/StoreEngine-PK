import test from "node:test";
import assert from "node:assert/strict";
import {hostedCheckoutUrl,prepareHostedCheckout,safepayClient} from "./safepayCheckout.mjs";
const args={environment:"sandbox",tracker:"track_123",passport:"abc+=",trustedStoreOrigin:"https://store.example",successUrl:"https://store.example/?payment=return",cancelUrl:"https://store.example/?payment=cancel"};
test("hosted checkout encodes tokens and callbacks",()=>{const u=new URL(hostedCheckoutUrl(args));assert.equal(u.origin,"https://sandbox.api.getsafepay.com");assert.equal(u.searchParams.get("tbt"),args.passport);assert.equal(u.searchParams.get("redirect_url"),args.successUrl);assert.throws(()=>hostedCheckoutUrl({...args,cancelUrl:"https://evil.example"}));assert.equal(new URL(hostedCheckoutUrl({...args,environment:"live"})).searchParams.get("environment"),"production");});
test("session preparation uses tracker and passport",async()=>{const result=await prepareHostedCheckout({createTracker:async()=>"track_123",createPassport:async()=>"abc+="},{environment:"sandbox"},args);assert.equal(result.tracker,args.tracker);assert.equal(result.checkoutUrl,hostedCheckoutUrl(args));});

test("passport uses explicit JSON and Workers-compatible manual redirects",async()=>{
 const client=safepayClient("sandbox",{apiKey:"public-test",secretKey:"secret-test"},async(url,init)=>{
  assert.equal(url,"https://sandbox.api.getsafepay.com/client/passport/v1/token");
  assert.equal(init.method,"POST");assert.equal(init.redirect,"manual");assert.equal(init.body,"{}");assert.equal(init.headers["X-SFPY-MERCHANT-SECRET"],"secret-test");
  return Response.json({data:"mock-passport"});
 });assert.equal(await client.createPassport(),"mock-passport");
});
test("redirect is rejected without forwarding credentials",async()=>{
 let calls=0;const client=safepayClient("sandbox",{apiKey:"public-test",secretKey:"secret-test"},async()=>{calls++;return new Response(null,{status:302,headers:{Location:"https://other.example"}});});
 await assert.rejects(client.createPassport(),/unexpected redirect \(HTTP 302\)/);assert.equal(calls,1);
});
test("authentication errors are distinct from network errors",async()=>{
 const credentials={apiKey:"public-test",secretKey:"secret-test"};
 await assert.rejects(safepayClient("sandbox",credentials,async()=>new Response(null,{status:401})).createPassport(),/rejected the secret key/);
 await assert.rejects(safepayClient("sandbox",credentials,async()=>{throw Error("private transport detail");}).createPassport(),/network request failed/);
});

test("synthetic shopper is sandbox-only and rejects invalid shopper identities",async()=>{
 let calls=0;
 const creds={apiKey:"merchant",secretKey:"secret"},fetcher=async()=>{calls++;return Response.json({data:{token:"invalid"}});};
 await assert.rejects(safepayClient("live",creds,fetcher).createGuestShopper("PK"),/restricted/);
 assert.equal(calls,0);
 await assert.rejects(safepayClient("sandbox",creds,fetcher).createGuestShopper("PK"),/Invalid Safepay shopper token/);
 assert.equal(calls,1);
});
