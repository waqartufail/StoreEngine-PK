import {ensureSchema} from "./staticCache.mjs";
// Public catalog images and short promo clips only. No private attachments.
import {promoMaxBytes,promoVideoMaxBytes,promoFileTypes} from "../checkout-service/buildzyCanvas.mjs";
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
 if(bytes.length>promoMaxBytes||!validPromo(m[1],bytes))throw invalid();
 return {mime:m[1],base64:m[2],bytes};
}
function validPromo(mime,bytes){
 const ascii=(from,to)=>String.fromCharCode(...bytes.subarray(from,to));
 const size=bytes.length>=4?new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0):0;
 return mime===promoFileTypes.mp4?bytes.length>=16&&size>=16&&size<=bytes.length&&ascii(4,8)==="ftyp":
   mime===promoFileTypes.webm?bytes.length>=12&&bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3&&ascii(4,96).includes("\x42\x82\x84webm"):
   mime===promoFileTypes.gif&&bytes.length>=14&&["GIF87a","GIF89a"].includes(ascii(0,6));
}
export const isPromoVideo=mime=>mime===promoFileTypes.mp4||mime===promoFileTypes.webm;
const partBytes=960*1024; // 1.31 MB base64; below D1's 2 MB row limit.
const chunkMime="application/x-buildzy-media-chunk";
const partId=(id,index)=>id+"."+String(index).padStart(2,"0");
const encode=b=>{if(typeof b.toBase64==="function")return b.toBase64();let raw="";for(let i=0;i<b.length;i+=8192)raw+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(raw);};
const decode=s=>typeof Uint8Array.fromBase64==="function"?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const sha256=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("");
const chunkLength=row=>{const match=typeof row.content==="string"&&/^chunks:v1:(\d{1,8})$/.exec(row.content);const n=match?Number(match[1]):0;return isPromoVideo(row.mime)&&n>promoMaxBytes&&n<=promoVideoMaxBytes?n:0;};
const expectedSize=(len,index)=>Math.min(partBytes,len-index*partBytes);
function decodePart(row,id,index,len){
 const size=expectedSize(len,index);
 if(!row||row.id!==partId(id,index)||row.mime!==chunkMime||typeof row.content!=="string"||row.content.length!==4*Math.ceil(size/3))throw Error("Promo video chunk unavailable.");
 const bytes=decode(row.content);
 if(bytes.length!==size)throw Error("Promo video chunk has an invalid size.");
 return bytes;
}
export function mediaRowsBytes(row,parts){
 const len=chunkLength(row);
 if(!len){if(parts.length)throw Error("Unexpected media chunks.");return parseStoredMedia(row.mime,row.content).bytes;}
 if(parts.length!==Math.ceil(len/partBytes))throw Error("Incomplete promo video.");
 const bytes=new Uint8Array(len);
 parts.forEach((part,i)=>bytes.set(decodePart(part,row.id,i,len),i*partBytes));
 if(!validPromo(row.mime,bytes))throw Error("Invalid promo video.");
 return bytes;
}
export async function readPromoVideo(request,mime){
 const big=()=>Object.assign(Error("Choose an MP4 or WebM up to 15 MB."),{status:413});
 if(Number(request.headers.get("Content-Length"))>promoVideoMaxBytes)throw big();
 if(!isPromoVideo(mime)||!request.body)throw Object.assign(Error("Choose a valid MP4 or WebM file."),{status:400});
 const bytes=new Uint8Array(promoVideoMaxBytes);
 let size=0;
 const reader=request.body.getReader();
 try{for(;;){const {value,done}=await reader.read();if(done)break;if(size+value.length>bytes.length){await reader.cancel().catch(()=>{});throw big();}bytes.set(value,size);size+=value.length;}}
 finally{reader.releaseLock();}
 const data=bytes.subarray(0,size);
 if(!validPromo(mime,data))throw Object.assign(Error("Choose a valid MP4 or WebM file."),{status:400});
 return data;
}
export async function savePromoVideo(db,bytes,mime,origin,storeId,name=""){
 if(!isPromoVideo(mime)||bytes.byteLength>promoVideoMaxBytes||!validPromo(mime,bytes))throw Object.assign(Error("Choose a valid MP4 or WebM up to 15 MB."),{status:400});
 const id=await sha256(bytes);
 const insert=(key,type,content)=>db.prepare("INSERT OR IGNORE INTO public_media(id,mime,content) VALUES(?,?,?)").bind(key,type,content);
 const statements=[db.prepare(mediaSchema),db.prepare(librarySchema)];
 if(bytes.length<=promoMaxBytes)statements.push(insert(id,mime,encode(bytes)));
 else{
   for(let offset=0,i=0;offset<bytes.length;offset+=partBytes,i++)statements.push(insert(partId(id,i),chunkMime,encode(bytes.subarray(offset,offset+partBytes))));
   statements.push(insert(id,mime,"chunks:v1:"+bytes.length));
 }
 statements.push(mediaReference(db,storeId,id,name));
 await db.batch(statements); // Make the public URL visible only after every chunk is saved.
 return {id,url:new URL("/api/media/"+id,origin).href};
}
export function parseStoredMedia(mime,content){
 const data="data:"+mime+";base64,"+content;
 return Object.values(promoFileTypes).includes(mime)?parsePromo(data):parseImage(data);
}
export async function saveMedia(db,value,origin,storeId,name="",promo=false){
 const {mime,base64,bytes}=promo?parsePromo(value):parseImage(value);
 const id=await sha256(bytes);
 await ensureSchema(db,"mediaSchema",()=>db.prepare(mediaSchema).run());
 await db.prepare("INSERT OR IGNORE INTO public_media(id,mime,content) VALUES(?,?,?)").bind(id,mime,base64).run();
 if(storeId!=null){await ensureSchema(db,"librarySchema",()=>db.prepare(librarySchema).run());await mediaReference(db,storeId,id,name).run();}
 return {id,url:new URL("/api/media/"+id,origin).href};
}
export async function serveMedia(db,id,request){
 const row=await db.prepare("SELECT id,mime,content FROM public_media WHERE id=?").bind(id).first().catch(e=>{if(/no such table/i.test(String(e)))return null;throw e;});
 if(!row)return new Response("Media not found",{status:404});
 const chunked=chunkLength(row),bytes=chunked?null:decode(row.content),len=chunked||bytes.length;
 const headers=new Headers({"Content-Type":row.mime,"Content-Length":String(len),"Cache-Control":"public,max-age=31536000,immutable","X-Content-Type-Options":"nosniff","Access-Control-Allow-Origin":"*","Content-Security-Policy":"default-src 'none'"});
 const body=(start,end)=>chunked?streamVideo(db,id,len,start,end):bytes.subarray(start,end+1);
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
     headers.set("Content-Length",String(end-start+1));return new Response(body(start,end),{status:206,headers});
   }
 }
 return new Response(body(0,len-1),{headers});
}

function streamVideo(db,id,len,start,end){
 let index=Math.floor(start/partBytes);
 return new ReadableStream({async pull(controller){
   const offset=index*partBytes;
   const row=await db.prepare("SELECT id,mime,content FROM public_media WHERE id=?").bind(partId(id,index)).first();
   const bytes=decodePart(row,id,index,len);
   controller.enqueue(bytes.subarray(Math.max(0,start-offset),Math.min(bytes.length,end-offset+1)));
   if(++index*partBytes>end)controller.close();
 }});
}
const mediaReference=(db,storeId,id,name)=>db.prepare("INSERT OR IGNORE INTO store_media(store_id,id,name,created_at) VALUES(?,?,?,?)").bind(String(storeId),id,String(name).slice(0,120),new Date().toISOString());
const librarySchema="CREATE TABLE IF NOT EXISTS store_media(store_id TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(store_id,id))";
export async function listMedia(db,storeId,origin){await ensureSchema(db,"librarySchema",()=>db.prepare(librarySchema).run());await ensureSchema(db,"mediaSchema",()=>db.prepare(mediaSchema).run());const result=await db.prepare("SELECT s.id,s.name,s.created_at FROM store_media s JOIN public_media p ON p.id=s.id WHERE s.store_id=? AND p.mime IN ('image/png','image/jpeg','image/webp') ORDER BY s.created_at DESC LIMIT 200").bind(String(storeId)).all();return {items:result.results.map(x=>({...x,url:new URL("/api/media/"+x.id,origin).href}))};}
export async function removeMediaReference(db,storeId,id){if(!/^[a-f0-9]{64}$/.test(id))throw Object.assign(Error("Invalid image ID"),{status:400});await ensureSchema(db,"librarySchema",()=>db.prepare(librarySchema).run());await db.prepare("DELETE FROM store_media WHERE store_id=? AND id=?").bind(String(storeId),id).run();return {ok:true};}
