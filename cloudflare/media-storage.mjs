// Public catalog images only. No customer documents or private attachments.
export const mediaSchema="CREATE TABLE IF NOT EXISTS public_media(id TEXT PRIMARY KEY,mime TEXT NOT NULL,content TEXT NOT NULL)";
export function parseImage(value){
 const m=typeof value==="string"&&value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
 if(!m||m[2].length>1398104)throw Object.assign(Error("Choose a PNG, JPG or WebP image up to 1 MiB."),{status:400});
 let bytes;try{bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));}catch{throw Object.assign(Error("Invalid image."),{status:400});}
 const kind=m[1],valid=kind==="png"?bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):kind==="jpeg"?bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255:bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
 if(!valid||bytes.length>1048576)throw Object.assign(Error("Invalid image format."),{status:400});
 return {mime:"image/"+kind,base64:m[2],bytes};
}
export async function saveMedia(db,value,origin,storeId,name=""){
 const {mime,base64,bytes}=parseImage(value);
 const id=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
 await db.prepare(mediaSchema).run();
 await db.prepare("INSERT OR IGNORE INTO public_media(id,mime,content) VALUES(?,?,?)").bind(id,mime,base64).run();
 if(storeId!=null){await db.prepare(librarySchema).run();await db.prepare("INSERT OR IGNORE INTO store_media(store_id,id,name,created_at) VALUES(?,?,?,?)").bind(String(storeId),id,String(name).slice(0,120),new Date().toISOString()).run();}
 return {id,url:new URL("/api/media/"+id,origin).href};
}
export async function serveMedia(db,id){
 const row=await db.prepare("SELECT mime,content FROM public_media WHERE id=?").bind(id).first().catch(e=>{if(/no such table/i.test(String(e)))return null;throw e;});
 if(!row)return new Response("Image not found",{status:404});
 return new Response(Uint8Array.from(atob(row.content),c=>c.charCodeAt(0)),{headers:{"Content-Type":row.mime,"Cache-Control":"public,max-age=31536000,immutable","X-Content-Type-Options":"nosniff","Access-Control-Allow-Origin":"*","Content-Security-Policy":"default-src 'none'"}});
}

const librarySchema="CREATE TABLE IF NOT EXISTS store_media(store_id TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(store_id,id))";
export async function listMedia(db,storeId,origin){await db.prepare(librarySchema).run();const result=await db.prepare("SELECT id,name,created_at FROM store_media WHERE store_id=? ORDER BY created_at DESC LIMIT 200").bind(String(storeId)).all();return {items:result.results.map(x=>({...x,url:new URL("/api/media/"+x.id,origin).href}))};}
export async function removeMediaReference(db,storeId,id){if(!/^[a-f0-9]{64}$/.test(id))throw Object.assign(Error("Invalid image ID"),{status:400});await db.prepare(librarySchema).run();await db.prepare("DELETE FROM store_media WHERE store_id=? AND id=?").bind(String(storeId),id).run();return {ok:true};}
