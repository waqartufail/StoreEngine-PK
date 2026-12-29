import {readFile,lstat,mkdir,copyFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {paymentCertificateLogos,assertPaymentCertificateLogoCoverage} from "../src/paymentCertificateLogos.mjs";
// First five pins are from the supplied original archive manifest.
// Remaining pins identify exact uploaded Git blobs at 7303af5664b566ac1f9274b07b05e554fe399efa.
// Integrity does not establish trademark permission or official provenance.
const sha256=Object.freeze({stripe:"4448c4b4f954285d2b2aeb6d92391c85fdc290e008c2679d2c006d6d72ae1ae9",adyen:"37cf49ba1131b25761c5db55d5636851c73c93c8a2ae13f13a1baa7719d79f99",paypal:"defb3ea3cd1f5ac2548c92ed55d4b6a250691f580eb6583fd6300440d6afeb9e",paytabs:"0720d2b524e8377fe4415b4a94ae2755b8ae8d69b439949f47be1f9736014620",razorpay:"4a44c2c94c7e26ea50b5390c723f9b89ce009e6d0c2f951521608af68e32b5e4"});
const gitBlob=Object.freeze({safepay:"b19966d5331a477ee4bb3f72b0ef889e9dd4ba57",jazzcash:"324d69a7028e85586bea862bb6e6e27280b4fb32",easypaisa:"aaa4c1ebae087fdca92481e65b41cd14e3d965e3",payu:"cb18d2a68621d9eb49239e705292bfabab75dc0b",cashfree:"93bb4c10614cc5c9fe4827db32a4679331b8c8cd",telr:"dc5295ab8c269790e1c22a1d48c9e28f7d8fe26d",hyperpay:"3b190b7968d3151853fd40d3725944bb79be3e78",moyasar:"917e01aebd189514800629524552acc872ac507c"});
const entries=Object.values(paymentCertificateLogos);
export async function verifyPaymentCertificateLogos(source){
 assertPaymentCertificateLogoCoverage();
 const results={};
 for(const asset of entries){
  const path=resolve(source,asset.file);
  if(!(await lstat(path)).isFile())throw Error("CERT-08: not a regular logo file: "+asset.file);
  const bytes=await readFile(path);
  const digest=createHash("sha256").update(bytes).digest("hex");
  const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  if(sha256[asset.id]?digest!==sha256[asset.id]:!gitBlob[asset.id]||blob!==gitBlob[asset.id])throw Error("CERT-08: logo integrity mismatch: "+asset.file);
  if(asset.file.endsWith(".png")){
   if(bytes.length<33||bytes.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||bytes.toString("ascii",12,16)!=="IHDR"||!bytes.readUInt32BE(16)||!bytes.readUInt32BE(20))throw Error("CERT-08: invalid PNG: "+asset.file);
  }else if(asset.file.endsWith(".svg")){
   const xml=bytes.toString("utf8");
   if(!/<svg(?:\s|>)/i.test(xml)||!/<\/svg\s*>/i.test(xml))throw Error("CERT-08: invalid SVG: "+asset.file);
  }else throw Error("CERT-08: unsupported logo format: "+asset.file);
  results[asset.id]={file:asset.file,sha256:digest,bytes:bytes.length};
 }
 return results;
}
export async function publishPaymentCertificateLogos(source,destinations){
 const result=await verifyPaymentCertificateLogos(source);
 for(const destination of destinations){
  await mkdir(destination,{recursive:true});
  for(const asset of entries)await copyFile(resolve(source,asset.file),resolve(destination,asset.file));
  const published=await verifyPaymentCertificateLogos(destination);
  for(const id of Object.keys(result))if(published[id].sha256!==result[id].sha256)throw Error("CERT-08: published SHA-256 mismatch: "+id);
 }
 console.log("CERT-08: verified and published "+entries.length+"/"+entries.length+" payment logo assets.");
 return result;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 await verifyPaymentCertificateLogos(fileURLToPath(new URL("../public/certificate-logos/payments/",import.meta.url)));
 console.log("CERT-08: verified "+entries.length+"/"+entries.length+" payment logo assets.");
}
