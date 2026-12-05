// Run from repository root in an authenticated Codespace. No database reset.
import {spawnSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import {mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
import {partitionSchema,partitionParts} from "./partition-storage.mjs";
import {mediaSchema,parseImage} from "./media-storage.mjs";
import {createHash} from "node:crypto";
const activate=process.argv.includes("--activate");
const base=["wrangler","d1","execute","storeengine-dev-db","--remote","--config","cloudflare/wrangler.dev.jsonc","--json"];
function execute(extra){
 const result=spawnSync("npx",[...base,...extra],{encoding:"utf8",maxBuffer:32*1024*1024});
 if(result.status!==0)throw Error("DEV D1 command failed. Check Wrangler authentication/configuration. Private SQL and data not printed.");
 const parsed=JSON.parse(result.stdout);
 if(!Array.isArray(parsed)||parsed.some(r=>r.success===false))throw Error("DEV D1 returned an unsuccessful response.");
 return parsed.flatMap(r=>r.results||[]);
}
const query=sql=>execute(["--command",sql]);
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
const split=value=>{const raw=JSON.stringify(value),chunks=[];for(let i=0;i<raw.length;){let end=Math.min(i+16000,raw.length);if(end<raw.length&&/[\uD800-\uDBFF]/.test(raw[end-1]))end--;chunks.push(raw.slice(i,end));i=end;}return chunks;};
const meta=()=>query("SELECT revision,chunk_count FROM workspace_meta WHERE id=1")[0];
const before=meta();assert(before&&Number.isSafeInteger(before.revision)&&before.chunk_count>0,"DEV workspace missing");
const existingTable=query("SELECT name FROM sqlite_master WHERE type='table' AND name='partition_mode'");
if(existingTable.length&&query("SELECT generation FROM partition_mode WHERE id=1").length)throw Error("Partition mode already active. No migration performed.");
let chunks=[];
for(let i=0;i<before.chunk_count;i++){const row=query("SELECT content FROM workspace_chunks WHERE chunk_no="+i)[0];assert.equal(typeof row?.content,"string");chunks.push(row.content);}
assert.equal(meta().revision,before.revision,"Workspace changed during export; retry.");
const state=JSON.parse(chunks.join(""));chunks=[];
assert(Array.isArray(state.stores),"Invalid workspace");
const media=new Map();
function externalize(value,key=""){
 if(typeof value==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(value)&&/^(imageUrl|logo|banner|heroImage|image|photo|gallery|images|promoImage|bannerImage)$/i.test(key)){
  try{const {mime,base64,bytes}=parseImage(value);const id=createHash("sha256").update(bytes).digest("hex");media.set(id,{mime,base64});return "https://storeengine-dev-web.pages.dev/api/media/"+id;}catch{return value;}
 }
 if(Array.isArray(value))return value.map(v=>externalize(v,key));
 if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,externalize(v,k)]));
 return value;
}
// Only known public catalog fields, not customer/order/private documents.
for(const shop of state.stores){if(shop.brand)shop.brand=externalize(shop.brand);if(shop.products)shop.products=externalize(shop.products);}
const parts=partitionParts(state,split);
console.log(JSON.stringify({mode:activate?"stage-and-activate":"dry-run",environment:"dev",sourceRevision:before.revision,stores:state.stores.length,parts:parts.length,chunks:parts.reduce((n,p)=>n+p.chunks.length,0)}));
if(!activate)process.exit(0);
const generation=randomUUID(),dir=mkdtempSync(join(tmpdir(),"buildzy-migration-")),file=join(dir,"migration.sql");
function runFile(statements){writeFileSync(file,statements.map(x=>x+";").join("\n"),{mode:0o600});execute(["--file",file]);}
try{
 runFile([...partitionSchema,mediaSchema]);
 for(const [id,row] of media){
  // Bound each SQL literal to avoid D1 maximum statement length.
  runFile(["INSERT OR IGNORE INTO public_media(id,mime,content) VALUES("+[quote(id),quote(row.mime),quote("")].join(",")+")"]);
  const current=query("SELECT length(content) AS n FROM public_media WHERE id="+quote(id))[0];
  if(current.n===0){for(let i=0;i<row.base64.length;i+=16000)runFile(["UPDATE public_media SET content=content||"+quote(row.base64.slice(i,i+16000))+" WHERE id="+quote(id)+" AND length(content)="+i]);}
  const stored=query("SELECT content FROM public_media WHERE id="+quote(id))[0];assert.equal(stored?.content,row.base64,"Media round-trip mismatch");
 }
 // Staging is invisible to the Worker until the final single-statement activation.
 for(const p of parts){
  const statements=p.chunks.map((content,i)=>"INSERT INTO partition_chunks(generation,scope,chunk_no,content) VALUES("+[quote(generation),quote(p.scope),i,quote(content)].join(",")+")");
  if(p.summary){const s=p.summary;statements.push("INSERT INTO partition_directory(generation,store_id,summary) VALUES("+[quote(generation),s.id,quote(JSON.stringify(s))].join(",")+")");for(const slug of new Set([s.slug,...(s.slugAliases||[])]))statements.push("INSERT INTO partition_slugs(generation,slug,store_id) VALUES("+[quote(generation),quote(slug),s.id].join(",")+")");}
  for(let i=0;i<statements.length;i+=20)runFile(statements.slice(i,i+20));
  const rows=query("SELECT chunk_no, length(content) AS size FROM partition_chunks WHERE generation="+quote(generation)+" AND scope="+quote(p.scope)+" ORDER BY chunk_no");
  assert.equal(rows.length,p.chunks.length);
  for(let i=0;i<p.chunks.length;i++){const row=query("SELECT content FROM partition_chunks WHERE generation="+quote(generation)+" AND scope="+quote(p.scope)+" AND chunk_no="+i)[0];assert.equal(row?.content,p.chunks[i],"Partition round-trip mismatch");}
 }
 assert.equal(query("SELECT COUNT(*) AS n FROM partition_directory WHERE generation="+quote(generation))[0].n,state.stores.length);
 const expectedSlugs=state.stores.reduce((n,s)=>n+new Set([s.slug,...(s.slugAliases||[])]).size,0);
 assert.equal(query("SELECT COUNT(*) AS n FROM partition_slugs WHERE generation="+quote(generation))[0].n,expectedSlugs);
 assert.equal(meta().revision,before.revision,"Workspace changed while staging; no activation.");
 query("INSERT INTO partition_mode(id,generation) SELECT 1,"+quote(generation)+" WHERE EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision="+before.revision+") AND NOT EXISTS(SELECT 1 FROM partition_mode WHERE id=1)");
 assert.equal(query("SELECT generation FROM partition_mode WHERE id=1")[0]?.generation,generation,"Activation refused: concurrent changes.");
 console.log("DEV partition storage activated. Legacy snapshot retained; old writers are blocked. Verify authenticated checkout and store isolation before QA.");
}finally{rmSync(dir,{recursive:true,force:true});}
