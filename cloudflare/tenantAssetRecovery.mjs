// Restore only tenant-owned references and content-addressed public assets.
// Existing global image objects are never overwritten.
import {parseImage} from "./media-storage.mjs";
import {fontBytes} from "./storeFonts.mjs";
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const hex=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
const validId=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
const owner=(r,id)=>String(r.store_id)===String(id);
export async function tenantAssetStatements(db,id,archive,current){
 if(!archive?.tables||!current?.tables)return [];
 const a=archive.tables,c=current.tables,statements=[],refs=a.store_media||[],images=a.public_media||[],fonts=a.store_fonts||[];
 if(![refs,images,fonts].every(Array.isArray)||refs.length>10000||fonts.length>10||images.length>10000)fail("Invalid tenant asset archive.");
 const owned=new Set();for(const r of refs){if(!owner(r,id)||!validId(r.id)||owned.has(r.id)||typeof r.name!=="string"||r.name.length>120||!Number.isFinite(Date.parse(r.created_at)))fail("Invalid tenant media reference.");owned.add(r.id);}
 const imageIds=new Set();for(const r of images){if(!validId(r.id)||!owned.has(r.id)||imageIds.has(r.id)||!["image/png","image/jpeg","image/webp"].includes(r.mime))fail("Invalid archived public media identity.");const parsed=parseImage("data:"+r.mime+";base64,"+r.content);if(await hex(parsed.bytes)!==r.id)fail("Archived image content digest differs.");imageIds.add(r.id);}
 const newRefs=refs.filter(r=>!(c.store_media||[]).some(x=>owner(x,id)&&x.id===r.id));
 if(refs.length){
 if(!Array.isArray(c.store_media))fail("Media library schema unavailable.");
 // Check all referenced objects, including shared assets owned by a different tenant.
 const result=await db.prepare("SELECT id,mime,content FROM public_media WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(refs.map(r=>r.id))).all().catch(e=>{if(/no such table/i.test(String(e)))return {results:[]};throw e;});
 const existing=new Map(result.results.map(r=>[r.id,r])),archived=new Map(images.map(r=>[r.id,r]));
 for(const r of refs){const live=existing.get(r.id),old=archived.get(r.id);if(live){if(await hex(parseImage("data:"+live.mime+";base64,"+live.content).bytes)!==r.id)fail("Live image digest differs.");}else{if(!old)fail("Archived media content unavailable for reference.");statements.push(db.prepare("INSERT INTO public_media(id,mime,content) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING").bind(old.id,old.mime,old.content));}
 if(newRefs.some(x=>x.id===r.id))statements.push(db.prepare("INSERT INTO store_media(store_id,id,name,created_at) VALUES(?,?,?,?) ON CONFLICT(store_id,id) DO NOTHING").bind(String(id),r.id,r.name,r.created_at));}
 }
 const seen=new Set();for(const r of fonts){if(!owner(r,id)||!validId(r.id)||seen.has(r.id)||typeof r.name!=="string"||!r.name||r.name.length>80||await hex(fontBytes(r.content))!==r.id)fail("Invalid archived font identity or content.");seen.add(r.id);if((c.store_fonts||[]).some(x=>owner(x,id)&&x.id===r.id))continue;if(!Array.isArray(c.store_fonts))fail("Font schema unavailable.");statements.push(db.prepare("INSERT INTO store_fonts(store_id,id,name,content) VALUES(?,?,?,?) ON CONFLICT(store_id,id) DO NOTHING").bind(String(id),r.id,r.name,r.content));}
 if(statements.length>40)fail("Asset recovery exceeds atomic statement budget.");
 return statements;
}
