import {deflateSync} from "node:zlib";
import {writeFile,copyFile} from "node:fs/promises";
const crc=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
const chunk=(type,data)=>{const t=Buffer.from(type),len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([len,t,data,sum]);};
// Generic Buildzy icon; a simple high-contrast shop mark with safe maskable margins.
export function mobilePng(size){
 const data=Buffer.alloc((size*3+1)*size),header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const X=x/size,Y=y/size,i=y*(size*3+1)+1+x*3;let rgb=[23,37,84];const top=Y>=.30&&Y<=.43&&Math.abs(X-.5)<=.20+(Y-.30)*.45,body=X>=.31&&X<=.69&&Y>=.43&&Y<=.69,door=X>=.46&&X<=.55&&Y>=.52&&Y<=.69;if(top||body&&!door)rgb=[255,255,255];data.set(rgb,i);}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(data)),chunk("IEND",Buffer.alloc(0))]);
}
export async function buildMobileAssets(root){
 for(const dir of ["","github-pages/"]){for(const [name,size] of [["buildzy-mobile-192.png",192],["buildzy-mobile-512.png",512],["buildzy-mobile-maskable.png",512]])await writeFile(new URL(dir+name,root),mobilePng(size));await copyFile(new URL("./mobile-sw.js",import.meta.url),new URL(dir+"buildzy-mobile-sw.js",root));}
}
