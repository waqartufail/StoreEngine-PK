// Restore only tenant-owned references and content-addressed public assets.
// Existing global media objects are never overwritten.
import {mediaRowsBytes} from "./media-storage.mjs";
import {fontBytes} from "./storeFonts.mjs";
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const hex=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
const validId=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
const owner=(r,id)=>String(r.store_id)===String(id);
function groupAssets(rows,owned){
 const groups=new Map(),seen=new Set();
 for(const row of rows){
   const m=typeof row.id==="string"&&/^([a-f0-9]{64})(?:\.\d{2})?$/.exec(row.id);
   if(!m||!owned.has(m[1])||seen.has(row.id))fail("Invalid public media identity.");
   seen.add(row.id);
   const group=groups.get(m[1])||{root:null,parts:[]};
   if(row.id===m[1])group.root=row;else group.parts.push(row);
   groups.set(m[1],group);
 }
 return groups;
}
async function verifyAsset(id,group,message){
 try{
   if(group.root&&await hex(mediaRowsBytes(group.root,group.parts.sort((a,b)=>a.id.localeCompare(b.id))))===id)return;
 }catch{}
 fail(message);
}
export async function tenantAssetStatements(db,id,archive,current){
 if(!archive?.tables||!current?.tables)return [];
 const a=archive.tables,c=current.tables,statements=[],refs=a.store_media||[],images=a.public_media||[],fonts=a.store_fonts||[];
 if(![refs,images,fonts].every(Array.isArray)||refs.length>10000||fonts.length>10||images.length>10000)fail("Invalid tenant asset archive.");
 const owned=new Set();for(const r of refs){if(!owner(r,id)||!validId(r.id)||owned.has(r.id)||typeof r.name!=="string"||r.name.length>120||!Number.isFinite(Date.parse(r.created_at)))fail("Invalid tenant media reference.");owned.add(r.id);}
 const archived=groupAssets(images,owned);
 for(const [key,group] of archived)await verifyAsset(key,group,"Archived media content digest differs.");
 const newRefs=refs.filter(r=>!(c.store_media||[]).some(x=>owner(x,id)&&x.id===r.id));
 if(refs.length){
 if(!Array.isArray(c.store_media))fail("Media library schema unavailable.");
 // Check all referenced objects, including shared assets owned by a different tenant.
 const result=await db.prepare("SELECT p.id,p.mime,p.content FROM json_each(?) ids JOIN public_media p ON p.id>=ids.value AND p.id<ids.value||'/'").bind(JSON.stringify(refs.map(r=>r.id))).all().catch(e=>{if(/no such table/i.test(String(e)))return {results:[]};throw e;});
 const existing=groupAssets(result.results,owned);
 for(const r of refs){
 const live=existing.get(r.id),old=archived.get(r.id);
 if(live)await verifyAsset(r.id,live,"Live media digest differs.");
 else{
   if(!old)fail("Archived media content unavailable for reference.");
   for(const row of [old.root,...old.parts])statements.push(db.prepare("INSERT INTO public_media(id,mime,content) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING").bind(row.id,row.mime,row.content));
 }
 if(newRefs.some(x=>x.id===r.id))statements.push(db.prepare("INSERT INTO store_media(store_id,id,name,created_at) VALUES(?,?,?,?) ON CONFLICT(store_id,id) DO NOTHING").bind(String(id),r.id,r.name,r.created_at));}
 }
 const seen=new Set();for(const r of fonts){if(!owner(r,id)||!validId(r.id)||seen.has(r.id)||typeof r.name!=="string"||!r.name||r.name.length>80||await hex(fontBytes(r.content))!==r.id)fail("Invalid archived font identity or content.");seen.add(r.id);if((c.store_fonts||[]).some(x=>owner(x,id)&&x.id===r.id))continue;if(!Array.isArray(c.store_fonts))fail("Font schema unavailable.");statements.push(db.prepare("INSERT INTO store_fonts(store_id,id,name,content) VALUES(?,?,?,?) ON CONFLICT(store_id,id) DO NOTHING").bind(String(id),r.id,r.name,r.content));}
 if(statements.length>40)fail("Asset recovery exceeds atomic statement budget.");
 return statements;
}
