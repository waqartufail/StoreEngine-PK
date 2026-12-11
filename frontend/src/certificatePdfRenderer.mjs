import {certificateImagePdf} from "./certificatePdfBinary.mjs";
import {certificateQrMatrix} from "../../checkout-service/certificateQr.mjs";
import {issuedCertificateLocale,requireCertificateLanguage} from "../../checkout-service/certificateLocales.mjs";
const W=1400,H=1000,SCALE=2.5;
const font='"Noto Sans","Noto Sans Arabic","Noto Sans Devanagari","Noto Sans CJK SC",system-ui,sans-serif';
const bidi=s=>/^[\s\p{P}\p{N}]*[\u0590-\u08ff]/u.test(s)?"rtl":"ltr";
function text(ctx,value,x,y,width,height,{size=32,min=16,color="#43125d",weight=600,dir="ltr",maxLines=2}={}){
 const str=String(value||"").replace(/\s+/g," ").trim();
 if(!str)throw Error("Certificate text is missing.");
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction=dir;ctx.fillStyle=color;
 for(let n=size;n>=min;n-=1){
  ctx.font=weight+" "+n+"px "+font;
  const lines=[];let line="";
  // Wrap at word boundaries; CJK or a long unbroken token can be fitted by font size.
  for(const word of str.split(" ")){const next=line?line+" "+word:word;if(line&&ctx.measureText(next).width>width){lines.push(line);line=word;}else line=next;}
  if(line)lines.push(line);
  const leading=n*1.32;
  if(lines.length>maxLines||lines.length*leading>height||lines.some(l=>ctx.measureText(l).width>width))continue;
  lines.forEach((l,i)=>ctx.fillText(l,x,y+(i-(lines.length-1)/2)*leading));
  return;
 }
 throw Error("Certificate text cannot fit the printable layout.");
}
function fit(ctx,img,x,y,w,h){
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 if(!iw||!ih)throw Error("Certificate artwork not loaded.");
 const scale=Math.min(w/iw,h/ih);
 ctx.drawImage(img,x+(w-iw*scale)/2,y+(h-ih*scale)/2,iw*scale,ih*scale);
}
async function svgImage(node,w,h){
 if(!node)throw Error("Certificate vector artwork missing.");
 const clone=node.cloneNode(true);
 clone.setAttribute("xmlns","http://www.w3.org/2000/svg");
 clone.setAttribute("width",String(w));clone.setAttribute("height",String(h));
 const src=new XMLSerializer().serializeToString(clone);
 const url=URL.createObjectURL(new Blob([src],{type:"image/svg+xml;charset=utf-8"}));
 try{const img=new Image();img.src=url;await img.decode();return img;}finally{URL.revokeObjectURL(url);}
}
function drawQr(ctx,value,x,y){
 const matrix=certificateQrMatrix(value),module=3,quiet=4,n=matrix.length+quiet*2;
 ctx.fillStyle="#fff";ctx.fillRect(x,y,n*module,n*module);ctx.fillStyle="#111";
 matrix.forEach((row,r)=>row.forEach((v,c)=>{if(v)ctx.fillRect(x+(c+quiet)*module,y+(r+quiet)*module,module,module)}));
}
export async function renderCertificatePdf(record,paper){
 const language=requireCertificateLanguage(record.language),locale=issuedCertificateLocale(language);
 if(!record.id||!record.verificationUrl||!record.issuedAt||record.issuer!=="Buildzy"||!["DEV","QA","PROD"].includes(record.environment)||record.testOnly!==(record.environment!=="PROD"))throw Error("Invalid issued certificate.");
 await document.fonts?.ready;
 const article=paper?.querySelector(".bzCertificateV2");
 if(!article||article.lang!==language||!article.querySelector("[data-artwork-status=ready]"))throw Error("Certificate artwork unavailable.");
 const scene=article.querySelector(".bzCertApprovedScene img");
 if(!scene)throw Error("Certificate illustration unavailable.");
 const logo=article.querySelector(".bzCertPaymentMark-heading img");
 if(record.policyId==="payments"&&!logo)throw Error("Payment provider artwork unavailable.");
 const [frame,brand,medal]=await Promise.all([svgImage(article.querySelector(".bzCertFrame"),1400,1000),svgImage(article.querySelector(".buildzyMark"),104,104),svgImage(article.querySelector(".bzCertMedal>svg"),220,300)]);
 await Promise.all([scene,...(logo?[logo]:[])].map(img=>img.decode()));
 const canvas=document.createElement("canvas");canvas.width=W*SCALE;canvas.height=H*SCALE;
 const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("PDF drawing not supported.");
 ctx.scale(SCALE,SCALE);ctx.fillStyle="#fff";ctx.fillRect(0,0,W,H);ctx.drawImage(frame,0,0,W,H);
 fit(ctx,brand,460,18,90,90);
 text(ctx,"Buildzy",730,60,340,75,{size:62,min:44,color:"#fff",weight:800,maxLines:1});
 text(ctx,locale.tagline,700,130,1060,45,{size:25,color:"#fff",dir:locale.dir,maxLines:1});
 if(record.testOnly)text(ctx,record.environment,1210,58,180,40,{size:28,color:"#fff",maxLines:1});
 const side=article.dataset.sceneLayout==="side";
 fit(ctx,medal,54,223,185,235);
 // The medal's approved provider mark is repeated as the original heading logo below.
 const symbol=article.querySelector(".bzCertMedalCenter>svg");
 if(symbol){const icon=await svgImage(symbol,64,64);fit(ctx,icon,106,270,80,80);}
 const center=side?670:785,wide=side?760:1000;
 text(ctx,locale.heading,center,238,wide,90,{size:43,min:28,weight:850,dir:locale.dir});
 text(ctx,locale.awardedTo,center,305,wide,40,{size:25,dir:locale.dir,maxLines:1});
 text(ctx,record.recipient,center,378,wide,108,{size:57,min:24,weight:800,dir:bidi(record.recipient)});
 if(side)fit(ctx,scene,1110,205,225,236);
 ctx.fillStyle="#471071";ctx.fillRect(94,450,1212,100);ctx.strokeStyle="#e3b64d";ctx.lineWidth=4;ctx.strokeRect(94,450,1212,100);
 text(ctx,locale.titles[record.policyId],700,500,1150,86,{size:40,min:24,color:"#fff",dir:locale.dir,weight:800});
 if(!side)fit(ctx,scene,280,562,840,148);
 const provider=article.querySelector(".bzCertificateProvider .bzCertPaymentName")?.textContent||article.querySelector(".bzCertificateProvider")?.textContent||record.provider;
 if(logo)fit(ctx,logo,110,570,200,95);
 if(provider)text(ctx,provider,side?700:700,side?610:735,side?720:800,side?90:40,{size:30,min:20,weight:750,dir:bidi(provider),maxLines:1});
 const detailX=610,detailW=1000,base=side?690:775;
 text(ctx,locale.store+": "+record.store,detailX,base,detailW,48,{size:28,min:19,dir:locale.dir});
 const date=new Intl.DateTimeFormat(language,{dateStyle:"long",timeZone:"UTC"}).format(new Date(record.issuedAt));
 text(ctx,locale.issueDate+": "+date,detailX,base+48,detailW,38,{size:23,min:17,dir:locale.dir,maxLines:1});
 text(ctx,locale.certificateId+": "+record.id,detailX,base+91,detailW,40,{size:20,min:16,dir:"ltr",maxLines:1});
 drawQr(ctx,record.verificationUrl,1190,695);
 text(ctx,"Verify ID",1263,861,180,32,{size:18,min:15,maxLines:1});
 // The footer is intentionally opaque so the test-only marker remains readable.
 ctx.fillStyle="#391052";ctx.fillRect(0,910,W,90);
 text(ctx,record.testOnly?locale.testNotice:locale.issuedBy,700,934,1280,40,{size:24,min:18,color:"#fff",dir:locale.dir,maxLines:1,weight:800});
 text(ctx,locale.endorsementNotice,700,974,1280,34,{size:18,min:14,color:"#fff",dir:locale.dir,maxLines:1});
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Certificate image export failed.")),"image/jpeg",0.97));
 return new Blob([certificateImagePdf(new Uint8Array(await blob.arrayBuffer()),canvas.width,canvas.height)],{type:"application/pdf"});
}
export function downloadCertificatePdf(blob,record){
 const language=requireCertificateLanguage(record.language);
 if(blob.type!=="application/pdf"||!/^BZ-(DEV|QA|PROD)-[a-f0-9-]{36}$/i.test(record.id))throw Error("Invalid PDF download.");
 const url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=record.id+"-"+language+".pdf";document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
