// Public catalog images and short promo clips only. No private attachments.
import {promoMaxBytes,promoFileTypes} from "../checkout-service/buildzyCanvas.mjs";
export const mediaSchema="CREATE TABLE IF NOT EXISTS public_media(id TEXT PRIMARY KEY,mime TEXT NOT NULL,content TEXT NOT NULL)";
export function parseImage(value){
 const m=typeof value==="string"&&value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
 if(!m||m[2].length>1398104)throw Object.assign(Error("Choose a PNG, JPG or WebP image up to 1 MiB."),{status:400});
 let bytes;try{bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));}catch{throw Object.assign(Error("Invalid image."),{status:400});}
 const kind=m[1],valid=kind==="png"?bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):kind==="jpeg"?bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255:bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
 if(!valid||bytes.length>1048576)throw Object.assign(Error("Invalid image format."),{status:400});
 return {mime:"image/"+kind,base64:m[2],bytes};
}
export function parsePromo(value){
 const m=typeof value==="string"&&value.match(/^data:(video\/(?:mp4|webm)|image\/gif);base64,([A-Za-z0-9+/]+={0,2})$/);
 const invalid=()=>Object.assign(Error("Choose a valid MP4, WebM or GIF file up to 1 MiB."),{status:400});
 if(!m||m[2].length>4*Math.ceil(promoMaxBytes/3))throw invalid();
 let bytes;try{bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));}catch{throw invalid();}
 const ascii=(from,to)=>String.fromCharCode(...bytes.subarray(from,to));
 const size=bytes.length>=4?new DataView(bytes.buffer).getUint32(0):0;
 const signature=m[1]===promoFileTypes.mp4?bytes.length>=16&&size>=16&&size<=bytes.length&&ascii(4,8)==="ftyp":
   m[1]===promoFileTypes.webm?bytes.length>=12&&bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3&&ascii(4,96).includes("\x42\x82\x84webm"):
   bytes.length>=14&&["GIF87a","GIF89a"].includes(ascii(0,6));
 if(!signature||bytes.length>promoMaxBytes)throw invalid();
 return {mime:m[1],base64:m[2],bytes};
}
export function parseStoredMedia(mime,content){
 const data="data:"+mime+";base64,"+content;
 return Object.values(promoFileTypes).includes(mime)?parsePromo(data):parseImage(data);
}
export async function saveMedia(db,value,origin,storeId,name="",promo=false){
 const {mime,base64,bytes}=promo?parsePromo(value):parseImage(value);
 const id=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
 await db.prepare(mediaSchema).run();
 await db.prepare("INSERT OR IGNORE INTO public_media(id,mime,content) VALUES(?,?,?)").bind(id,mime,base64).run();
 if(storeId!=null){await db.prepare(librarySchema).run();await db.prepare("INSERT OR IGNORE INTO store_media(store_id,id,name,created_at) VALUES(?,?,?,?)").bind(String(storeId),id,String(name).slice(0,120),new Date().toISOString()).run();}
 return {id,url:new URL("/api/media/"+id,origin).href};
}
export async function serveMedia(db,id,request){
 const row=await db.prepare("SELECT mime,content FROM public_media WHERE id=?").bind(id).first().catch(e=>{if(/no such table/i.test(String(e)))return null;throw e;});
 if(!row)return new Response("Media not found",{status:404});
 const bytes=Uint8Array.from(atob(row.content),c=>c.charCodeAt(0)),len=bytes.length;
 const headers=new Headers({"Content-Type":row.mime,"Content-Length":String(len),"Cache-Control":"public,max-age=31536000,immutable","X-Content-Type-Options":"nosniff","Access-Control-Allow-Origin":"*","Content-Security-Policy":"default-src 'none'"});
 if(request?.method==="HEAD"){if(row.mime.startsWith("video/"))headers.set("Accept-Ranges","bytes");return new Response(null,{headers});}
 if(row.mime.startsWith("video/")){
   headers.set("Accept-Ranges","bytes");
   const range=request?.headers.get("Range");
   if(range){
     const m=/^bytes=(\d*)-(\d*)$/.exec(range);
     const start=m?.[1]?Number(m[1]):Math.max(0,len-Number(m?.[2]));
     const end=m?.[1]&&m[2]?Math.min(len-1,Number(m[2])):len-1;
     if(!m||(!m[1]&&!m[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=len){
       headers.set("Content-Range","bytes */"+len);headers.set("Content-Length","0");return new Response(null,{status:416,headers});
     }
     headers.set("Content-Range","bytes "+start+"-"+end+"/"+len);
     headers.set("Content-Length",String(end-start+1));return new Response(bytes.slice(start,end+1),{status:206,headers});
   }
 }
 return new Response(bytes,{headers});
}

const librarySchema="CREATE TABLE IF NOT EXISTS store_media(store_id TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(store_id,id))";
export async function listMedia(db,storeId,origin){await db.prepare(librarySchema).run();await db.prepare(mediaSchema).run();const result=await db.prepare("SELECT s.id,s.name,s.created_at FROM store_media s JOIN public_media p ON p.id=s.id WHERE s.store_id=? AND p.mime IN ('image/png','image/jpeg','image/webp') ORDER BY s.created_at DESC LIMIT 200").bind(String(storeId)).all();return {items:result.results.map(x=>({...x,url:new URL("/api/media/"+x.id,origin).href}))};}
export async function removeMediaReference(db,storeId,id){if(!/^[a-f0-9]{64}$/.test(id))throw Object.assign(Error("Invalid image ID"),{status:400});await db.prepare(librarySchema).run();await db.prepare("DELETE FROM store_media WHERE store_id=? AND id=?").bind(String(storeId),id).run();return {ok:true};}
