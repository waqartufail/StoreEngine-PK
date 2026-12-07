import test from "node:test";
import assert from "node:assert/strict";
import {hostedCheckoutUrl,prepareHostedCheckout} from "./safepayCheckout.mjs";
const args={environment:"sandbox",tracker:"track_123",passport:"abc+=",trustedStoreOrigin:"https://store.example",successUrl:"https://store.example/?payment=return",cancelUrl:"https://store.example/?payment=cancel"};
test("hosted checkout encodes tokens and callbacks",()=>{const u=new URL(hostedCheckoutUrl(args));assert.equal(u.origin,"https://sandbox.api.getsafepay.com");assert.equal(u.searchParams.get("tbt"),args.passport);assert.equal(u.searchParams.get("redirect_url"),args.successUrl);assert.throws(()=>hostedCheckoutUrl({...args,cancelUrl:"https://evil.example"}));assert.equal(new URL(hostedCheckoutUrl({...args,environment:"live"})).searchParams.get("environment"),"production");});
test("session preparation uses tracker and passport",async()=>{const result=await prepareHostedCheckout({createTracker:async()=>"track_123",createPassport:async()=>"abc+="},{environment:"sandbox"},args);assert.equal(result.tracker,args.tracker);assert.equal(result.checkoutUrl,hostedCheckoutUrl(args));});
