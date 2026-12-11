// CERT-12: dependency-free single-page image PDF with precise binary offsets.
// Rasterizing multilingual text in the browser preserves script shaping and bidi.
const ascii=s=>new TextEncoder().encode(s);
const join=parts=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let pos=0;for(const p of parts){out.set(p,pos);pos+=p.length;}return out;};
export function certificateImagePdf(jpeg,width,height){
 if(!(jpeg instanceof Uint8Array)||jpeg.length<4||jpeg[0]!==255||jpeg[1]!==216||jpeg.at(-2)!==255||jpeg.at(-1)!==217)throw Error("Invalid certificate image.");
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>8000||height>8000)throw Error("Invalid certificate dimensions.");
 const W=841.89,H=595.28,margin=14,scale=Math.min((W-margin*2)/width,(H-margin*2)/height);
 const w=width*scale,h=height*scale,x=(W-w)/2,y=(H-h)/2;
 const draw=ascii("q\n"+[w,0,0,h,x,y].map(v=>v.toFixed(3)).join(" ")+" cm\n/Certificate Do\nQ\n");
 const parts=[ascii("%PDF-1.4\n"),new Uint8Array([37,226,227,207,211,10])],offsets=[0];
 let length=parts.reduce((n,p)=>n+p.length,0);
 const append=p=>{const bytes=typeof p==="string"?ascii(p):p;parts.push(bytes);length+=bytes.length;};
 const object=(id,body)=>{offsets[id]=length;append(id+" 0 obj\n");for(const part of body)append(part);append("\nendobj\n");};
 object(1,["<< /Type /Catalog /Pages 2 0 R >>"]);
 object(2,["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"]);
 object(3,["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /XObject << /Certificate 4 0 R >> >> /Contents 5 0 R >>"]);
 object(4,["<< /Type /XObject /Subtype /Image /Width "+width+" /Height "+height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpeg.length+" >>\nstream\n",jpeg,"\nendstream"]);
 object(5,["<< /Length "+draw.length+" >>\nstream\n",draw,"endstream"]);
 const xref=length;
 append("xref\n0 6\n0000000000 65535 f \n"+offsets.slice(1).map(v=>String(v).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
 return join(parts);
}
