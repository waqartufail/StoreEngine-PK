import {loginProviderMock} from "./loginProviderMock.mjs";
const envelope=loginProviderMock();
import test from "node:test";
import assert from "node:assert/strict";
import {firebasePassword} from "./checkoutClient.js";

test("Firebase password login separates temporary failures from invalid credentials", async t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, "NATUR_WALA_FIREBASE_API_KEY");
  globalThis.NATUR_WALA_FIREBASE_API_KEY = "synthetic";
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, "NATUR_WALA_FIREBASE_API_KEY", prior);
    else delete globalThis.NATUR_WALA_FIREBASE_API_KEY;
  });
  let response;
  const transport = t.mock.method(globalThis, "fetch", async (url,opts) => envelope(url,opts,()=>response));
  const attempt = () => firebasePassword("signInWithPassword", "merchant@example.com", "synthetic-password");
  for (const [status, message] of [
    [400, /Check your email and password/],
    [408, /temporarily unavailable/],
    [409, /temporarily unavailable/],
    [429, /Too many sign-in attempts/],
    [500, /temporarily unavailable/],
    [503, /temporarily unavailable/],
  ]) {
    response = Response.json({error: {message: "INVALID_LOGIN_CREDENTIALS"}}, {status});
    await assert.rejects(attempt(), message);
  }
  response = Response.json({idToken: "synthetic-token"});
  assert.equal(await attempt(), "synthetic-token");
  assert.equal(transport.mock.callCount(), 14);
});
