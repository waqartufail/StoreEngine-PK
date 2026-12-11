// QR Model 2, version 6-L, byte mode, fixed mask 0. 136 data codewords,
// two RS blocks of 68 data + 18 parity, 7 remainder bits, 41 modules.
// No external network or merchant data beyond the public verification URL.
const SIZE=41,DATA=136,ECC=18;
function mul(a,b){let z=0;while(b){if(b&1)z^=a;b>>>=1;a<<=1;if(a&256)a^=285;}return z;}
function parity(bytes){
 let g=[1],root=1;
 for(let i=0;i<ECC;i++){const next=Array(g.length+1).fill(0);g.forEach((v,j)=>{next[j]^=v;next[j+1]^=mul(v,root);});g=next;root=mul(root,2);}
 const r=Array(ECC).fill(0);
 for(const b of bytes){const factor=b^r.shift();r.push(0);for(let j=0;j<ECC;j++)r[j]^=mul(g[j+1],factor);}
 return r;
}
export function certificateQrMatrix(value){
 if(typeof value!=="string")throw Error("Invalid certificate verification URL.");
 const bytes=new TextEncoder().encode(value);
 if(bytes.length>134||!bytes.length)throw Error("Certificate verification URL too long.");
 const bits=[];
 const add=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1);};
 add(4,4);add(bytes.length,8);for(const b of bytes)add(b,8);
 add(0,Math.min(4,DATA*8-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
 for(let i=0;data.length<DATA;i++)data.push(i%2?17:236);
 const blocks=[data.slice(0,68),data.slice(68)],rs=blocks.map(parity),words=[];
 for(let i=0;i<68;i++)for(const b of blocks)words.push(b[i]);
 for(let i=0;i<ECC;i++)for(const b of rs)words.push(b[i]);
 const m=Array.from({length:SIZE},()=>Array(SIZE).fill(null));
 const set=(x,y,b)=>{if(x>=0&&y>=0&&x<SIZE&&y<SIZE)m[y][x]=!!b;};
 for(const [cx,cy] of [[3,3],[SIZE-4,3],[3,SIZE-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}
 for(let i=8;i<SIZE-8;i++){set(i,6,i%2===0);set(6,i,i%2===0);}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(34+dx,34+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 // Format bits for error correction L and mask 0 (BCH-protected, masked).
 const format=0x77c4,bit=i=>(format>>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,bit(i));
 set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));
 for(let i=9;i<15;i++)set(14-i,8,bit(i));
 for(let i=0;i<8;i++)set(SIZE-1-i,8,bit(i));
 for(let i=8;i<15;i++)set(8,SIZE-15+i,bit(i));
 set(8,SIZE-8,true);
 let pos=0;
 for(let right=SIZE-1;right>=1;right-=2){
  if(right===6)right=5;
  const upward=((right+1)&2)===0;
  for(let vert=0;vert<SIZE;vert++){
   const y=upward?SIZE-1-vert:vert;
   for(let j=0;j<2;j++){const x=right-j;if(m[y][x]!==null)continue;const b=pos<words.length*8?(words[pos>>>3]>>>(7-(pos&7)))&1:0;set(x,y,!!(b^((x+y)%2===0?1:0)));pos++;}
  }
 }
 if(pos!==words.length*8+7||m.some(r=>r.includes(null)))throw Error("Incomplete certificate QR matrix.");
 return m;
}
