import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFile } from "node:fs/promises";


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

import {staff} from "./qaStaffFixture.mjs";import test from "node:test";import {googleEmail,publicRequest,seed} from "../checkout-service/engine.mjs";
test("STF10 logout and replay",async()=>{const {x,member,read,owner}=await staff();assert.equal((await read("orders")).code,200);assert.ok((await x.api("/auth/admin/logout","POST",{},member)).code<300);assert.equal((await read("orders")).code,401);assert.equal((await x.api("/admin/settings","GET",undefined,owner)).code,200)});
test("Google newsletter consent, signed fixture, wrong audience, expiry, signature, unverified identity",async()=>{
const {x}=await staff();const s=x.a;s.config.newsletter={enabled:true,percent:15,minimum:0,googleEnabled:true,googleOnly:true};const state={...seed(),stores:[s],googleClientId:client};
const req=publicRequest(async(write,fn)=>fn(state)),send=(credential,consent=true)=>req("/stores/qa02-alpha/newsletter","POST",{consent,credential});
const saved=globalThis.fetch;globalThis.fetch=async url=>{assert.equal(url,"https://www.googleapis.com/oauth2/v3/certs");return Response.json({keys:[jwk]})};
try{await assert.rejects(()=>send(tokenFor(),false));for(const bad of [tokenFor({aud:"different"}),tokenFor({email_verified:false}),tokenFor({exp:1}),tokenFor().replace(/\.[^.]+$/, ".AA")])await assert.rejects(()=>send(bad));
assert.equal(await googleEmail(tokenFor(),client),"verified@example.test");let result=await send(tokenFor());assert.ok(result.code)}finally{globalThis.fetch=saved}
})