import {readFile} from "node:fs/promises"
import {createHash} from "node:crypto"
const sha=b=>createHash("sha256").update(b).digest("hex")
for(const host of ["https://storeenginepk.pages.dev","https://waqartufail.github.io/StoreEngine-PK"]){
for(const p of ["index.html","admin.html","executive.html","buildzy-mobile-sw.js","buildzy-mobile-192.png","password-reset.html","buildzy-release.json","github-pages/buildzy-release.json"]){
try{const r=await fetch(host+"/"+p,{cache:"no-store",signal:AbortSignal.timeout(19000)});const b=Buffer.from(await r.arrayBuffer());const local=await readFile("../"+p).catch(()=>null);console.log("ASSET",host,p,r.status,r.headers.get("content-type"),b.length,local?.length,local&&sha(local)===sha(b),r.url.slice(0,85),p.includes("release")&&b[0]===123?JSON.parse(b.toString()).commit:"")}catch(e){console.log("ASSET",p,e.name)}}}