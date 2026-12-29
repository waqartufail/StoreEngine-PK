// Backward compatible single-object envelope; independently authenticated chunks.
const magic=new Uint8Array([66,90,66,75,67,72,48,49]),enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
export const LEGACY_MAX=8*1024*1024,MAX_BACKUP_BYTES=24*1024*1024,CHUNK=1024*1024;
const fail=()=>{throw Object.assign(Error("Backup chunk authentication or size mismatch."),{status:409});};
export function isChunked(bytes){return bytes.length>=16&&magic.every((v,i)=>bytes[i]===v);}
const aad=(meta,total,count,index)=>enc.encode(JSON.stringify({manifest:meta,format:"BZBKCH01",total,count,index}));
export async function sealChunked(key,meta,plain){
 if(plain.length<=LEGACY_MAX||plain.length>MAX_BACKUP_BYTES)fail();
 const count=Math.ceil(plain.length/CHUNK),out=new Uint8Array(16+plain.length+28*count),header=new DataView(out.buffer);out.set(magic);header.setUint32(8,plain.length);header.setUint32(12,count);
 let offset=16;for(let index=0;index<count;index++){
  const iv=crypto.getRandomValues(new Uint8Array(12)),part=plain.subarray(index*CHUNK,(index+1)*CHUNK);
  const cipher=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad(meta,plain.length,count,index)},key,part));out.set(iv,offset);out.set(cipher,offset+12);offset+=12+cipher.length;
 }return out;
}
export async function openChunked(key,meta,bytes){
 if(!isChunked(bytes))fail();const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),total=header.getUint32(8),count=header.getUint32(12);
 if(total<=LEGACY_MAX||total>MAX_BACKUP_BYTES||count!==Math.ceil(total/CHUNK)||bytes.length!==16+total+28*count)fail();
 const plain=new Uint8Array(total);let offset=16;
 for(let index=0;index<count;index++){const length=Math.min(CHUNK,total-index*CHUNK),iv=bytes.subarray(offset,offset+12),cipher=bytes.subarray(offset+12,offset+28+length);const part=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:aad(meta,total,count,index)},key,cipher));if(part.length!==length)fail();plain.set(part,index*CHUNK);offset+=28+length;}
 return JSON.parse(dec.decode(plain));
}
