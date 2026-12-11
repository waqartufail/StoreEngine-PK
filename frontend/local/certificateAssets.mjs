import {readFile,mkdir,copyFile,readdir,lstat} from "node:fs/promises";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {approvedCertificateScenes} from "../src/certificateSceneAssets.mjs";
import {certificationCatalog} from "../../checkout-service/manualCertification.mjs";
const entries=Object.values(approvedCertificateScenes);
export async function verifyCertificateArtwork(source){
 const expected=certificationCatalog.map(p=>p.provider||p.id);
 if(expected.length!==30||new Set(expected).size!==30||entries.length!==30||expected.some(k=>!Object.hasOwn(approvedCertificateScenes,k)))throw Error("CERT-07: catalog mapping mismatch.");
 const files=await readdir(source).catch(e=>{if(e.code==="ENOENT")return [];throw e});
 const missing=entries.filter(a=>!files.includes(a.file));
 if(missing.length)throw Error("CERT-07: missing approved artwork: "+missing.map(a=>a.file).join(", "));
 const unexpected=files.filter(n=>/\.webp$/i.test(n)&&!entries.some(a=>a.file===n));
 if(unexpected.length)throw Error("CERT-07: unexpected artwork: "+unexpected.join(", "));
 const manifest=JSON.parse(await readFile(resolve(source,"manifest.json"),"utf8"));
 if(Object.keys(manifest).length!==entries.length)throw Error("CERT-07: manifest count mismatch.");
 for(const asset of entries){
  const m=manifest[asset.id];
  if(!m||m.file!==asset.file||m.width!==asset.width||m.height!==asset.height||m.sha256!==asset.sha256)throw Error("CERT-07: manifest mismatch: "+asset.file);
  const path=resolve(source,asset.file);
  if(!(await lstat(path)).isFile())throw Error("CERT-07: artwork must be a regular file: "+asset.file);
  const bytes=await readFile(path);
  const digest=createHash("sha256").update(bytes).digest("hex");
  if(digest!==asset.sha256)throw Error("CERT-07: approved artwork integrity mismatch: "+asset.file);
  if(bytes.length<25||bytes.toString("ascii",0,4)!=="RIFF"||bytes.toString("ascii",8,12)!=="WEBP"||bytes.readUInt32LE(4)+8!==bytes.length)throw Error("CERT-07: invalid WebP: "+asset.file);
  if(bytes.toString("ascii",12,16)!=="VP8L"||bytes[20]!==0x2f)throw Error("CERT-07: expected lossless WebP: "+asset.file);
  const packed=bytes.readUInt32LE(21);
  if((packed&0x3fff)+1!==asset.width||((packed>>>14)&0x3fff)+1!==asset.height)throw Error("CERT-07: image dimensions mismatch: "+asset.file);
 }
 return {ready:true,count:entries.length,required:entries.length};
}
export async function publishCertificateArtwork(source,destinations){
 const result=await verifyCertificateArtwork(source);
 for(const destination of destinations){
  await mkdir(destination,{recursive:true});
  for(const asset of entries)await copyFile(resolve(source,asset.file),resolve(destination,asset.file));
  await copyFile(resolve(source,"manifest.json"),resolve(destination,"manifest.json"));
  await verifyCertificateArtwork(destination);
 }
 console.log("CERT-07: verified and published "+result.count+"/"+result.required+" approved illustration assets.");
 return result;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const source=fileURLToPath(new URL("../public/certificate-art/",import.meta.url));
 const result=await verifyCertificateArtwork(source);
 console.log("CERT-07: verified "+result.count+"/"+result.required+" approved illustration assets.");
}
