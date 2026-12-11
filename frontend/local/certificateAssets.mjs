import {readFile,mkdir,copyFile,readdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {approvedCertificateScenes} from "../src/certificateSceneAssets.mjs";
const entries=Object.values(approvedCertificateScenes);
export async function verifyCertificateArtwork(source){
 const files=await readdir(source).catch(e=>{if(e.code==="ENOENT")return [];throw e});
 const found=entries.filter(a=>files.includes(a.file));
 if(found.length===0)return {ready:false,count:0,required:entries.length};
 if(found.length!==entries.length)throw Error("CERT-07: incomplete approved artwork pack ("+found.length+"/"+entries.length+").");
 for(const asset of entries){
  const bytes=await readFile(resolve(source,asset.file));
  const digest=createHash("sha256").update(bytes).digest("hex");
  if(digest!==asset.sha256)throw Error("CERT-07: approved artwork integrity mismatch: "+asset.file);
 }
 return {ready:true,count:entries.length,required:entries.length};
}
export async function publishCertificateArtwork(source,destinations){
 const result=await verifyCertificateArtwork(source);
 if(!result.ready){console.warn("CERT-07: original illustration pack absent; previews show an explicit missing-artwork message.");return result;}
 for(const destination of destinations){
  await mkdir(destination,{recursive:true});
  for(const asset of entries)await copyFile(resolve(source,asset.file),resolve(destination,asset.file));
 }
 return result;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const source=fileURLToPath(new URL("../public/certificate-art/",import.meta.url));
 const result=await verifyCertificateArtwork(source);
 if(!result.ready)console.warn("CERT-07: artwork pack not installed; this build is preview-only.");
 else console.log("CERT-07: verified "+result.count+" approved illustration assets.");
}
