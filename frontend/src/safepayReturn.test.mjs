import test from "node:test";
import assert from "node:assert/strict";
import {parseSafepayReturn} from "./safepayReturn.mjs";
const id="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",tracker="track_bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";
test("normal callback and encoded nested Safepay tracker return resolve identically",()=>{
 const expected={paymentId:id,tracker};
 assert.deepEqual(parseSafepayReturn("?buildzyPayment="+id+"&tracker="+tracker),expected);
 assert.deepEqual(parseSafepayReturn("?buildzyPayment="+encodeURIComponent(id+"?tracker="+tracker)),expected);
 assert.deepEqual(parseSafepayReturn("?store=demo&buildzyPayment="+id+"?tracker="+tracker+"&sig=unused"),expected);
});
test("access-key only return remains supported",()=>assert.deepEqual(parseSafepayReturn("?buildzyPayment="+id),{paymentId:id,tracker:""}));
test("ambiguous or malformed returns are rejected",()=>{
 for(const q of ["?buildzyPayment=bad","?buildzyPayment="+id+"?tracker=bad","?buildzyPayment="+id+"?tracker="+tracker+"&tracker=track_other","?buildzyPayment="+id+"&buildzyPayment="+id,"?buildzyPayment="+id+"&tracker=track_1&tracker=track_2","?buildzyPayment="+id+"?other=1"])assert.equal(parseSafepayReturn(q),null,q);
});
