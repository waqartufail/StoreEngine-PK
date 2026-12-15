import test from "node:test";
import assert from "node:assert/strict";
import {requestPasswordReset} from "./passwordRecovery.mjs";

const reply=(status,message)=>new Response(JSON.stringify({error:{message}}),{status});
for(const [label,email] of [
 ["missing",""],["wrong format","not-an-email"],["multiple separators","a@b@example.test"],
 ["whitespace","a b@example.test"],["too long","a".repeat(64)+"@"+"b".repeat(63)+"."+"c".repeat(63)+"."+"d".repeat(57)+".test"]
]){
 test("E2E-R003-A03/X03 invalid email never requests a reset: "+label,async()=>{
  let calls=0;
  await assert.rejects(requestPasswordReset(email,{apiKey:"fixture",fetcher:async()=>{calls++;return reply(200);}}),/registered email/);
  assert.equal(calls,0);
 });
}
test("E2E-R003-X03 valid 254-character boundary reaches provider once",async()=>{
 const email="a".repeat(64)+"@"+"b".repeat(63)+"."+"c".repeat(63)+"."+"d".repeat(56)+".test";
 assert.equal(email.length,254);
 let calls=0;
 await requestPasswordReset(email,{apiKey:"fixture",fetcher:async()=>{calls++;return reply(200);}});
 assert.equal(calls,1);
});
test("E2E-R003-A01/A02 generic response matches for known and unknown account",async()=>{
 const ask=status=>requestPasswordReset("user@example.test",{apiKey:"fixture",fetcher:async()=>reply(status,status===400?"EMAIL_NOT_FOUND":"")});
 assert.deepEqual(await ask(200),await ask(400));
});
for(const status of [409,429,503,"offline"]){
 test("E2E-R003-X05 failed reset has no automatic replay and explicit retry works: "+status,async()=>{
  let calls=0;
  const ask=()=>requestPasswordReset("user@example.test",{apiKey:"fixture",fetcher:async()=>{
   if(++calls===1){if(status==="offline")throw Error("offline");return reply(status,"TEMPORARY_FAILURE");}
   return reply(200);
  }});
  await assert.rejects(ask(),status===429?/Too many/:/Try again/);
  assert.equal(calls,1);
  assert.match((await ask()).message,/eligible account/);
  assert.equal(calls,2);
 });
}

test("E2E-R003-A03 hosted DEV and QA paths reject multiple email separators",async t=>{
 const {sendPasswordReset}=await import("./checkoutClient.js");
 const original=Object.getOwnPropertyDescriptor(globalThis,"location");
 t.after(()=>{if(original)Object.defineProperty(globalThis,"location",original);else delete globalThis.location;});
 const send=t.mock.method(globalThis,"fetch",async()=>new Response("{}"));
 for(const hostname of ["storeengine-dev-web.pages.dev","storeengine-qa-web.pages.dev"]){
  Object.defineProperty(globalThis,"location",{value:{hostname},configurable:true});
  await assert.rejects(sendPasswordReset("user@domain@example.test"),/registered email/);
 }
 assert.equal(send.mock.callCount(),0);
});
