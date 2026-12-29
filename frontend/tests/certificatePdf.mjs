import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {certificateImagePdf} from "../src/certificatePdfBinary.mjs";
import {certificateQrMatrix} from "../../checkout-service/certificateQr.mjs";
const url="https://storeengine-dev-web.pages.dev/api/cert?id=BZ-DEV-11111111-1111-4111-8111-111111111111";
const qr=certificateQrMatrix(url);
assert.equal(qr.length,41);
assert.ok(qr.every(row=>row.length===41&&row.every(v=>typeof v==="boolean")));
// Independently generated using Python qrcode, version 6, L, byte mode, mask 0.
assert.equal(createHash("sha256").update(qr.flat().map(v=>v?"1":"0").join("")).digest("hex"),"d3abad28dfd810bc4185007b0a8c7df745da37c8c0999b65f03bc817be6287a3");
assert.throws(()=>certificateQrMatrix("a".repeat(135)));
assert.throws(()=>certificateQrMatrix(""));
assert.equal(certificateQrMatrix("a".repeat(134)).length,41);
// Test binary embedding and offsets independently from browser JPEG encoding.
const jpg=Uint8Array.from([255,216,0,128,255,217]);
const bytes=certificateImagePdf(jpg,3500,2500);
const binary=Buffer.from(bytes),pdf=binary.toString("latin1");
assert.ok(pdf.startsWith("%PDF-1.4\n"));
assert.ok(pdf.includes("/Count 1"));
assert.ok(pdf.includes("/MediaBox [0 0 841.89 595.28]"));
assert.ok(pdf.includes("/Width 3500 /Height 2500"));
assert.ok(binary.includes(Buffer.from(jpg)));
const offset=Number(pdf.match(/startxref\n(\d+)\n%%EOF/)[1]);
assert.equal(pdf.slice(offset,offset+4),"xref");
const rows=pdf.slice(offset).split("\n").slice(3,8);
rows.forEach((row,i)=>{const at=Number(row.slice(0,10));assert.equal(pdf.slice(at,at+7),(i+1)+" 0 obj");});
assert.throws(()=>certificateImagePdf(new Uint8Array([1,2,3]),10,10));
assert.throws(()=>certificateImagePdf(jpg,0,100));
console.log("CERT-12: independent QR matrix fixture, capacity bounds, single-page PDF image stream and exact xref offsets passed.");
