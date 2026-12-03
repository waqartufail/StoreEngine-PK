export const giftThemes=[
{id:"aurora",name:"Aurora Glass",colors:["#c4b5fd","#67e8f9","#fbcfe8"]},
{id:"emerald",name:"Emerald Frost",colors:["#b7f7de","#14b8a6","#e5ffef"]},
{id:"gold",name:"Champagne Gold",colors:["#fff2bd","#d4a349","#fff8e0"]},
{id:"rose",name:"Rose Crystal",colors:["#ffe4ec","#f472b6","#c4b5fd"]},
{id:"ice",name:"Arctic Shine",colors:["#e0f2fe","#93c5fd","#f8fafc"]},
{id:"silver",name:"Liquid Silver",colors:["#f8fafc","#94a3b8","#e2e8f0"]},
{id:"sunset",name:"Sunset Prism",colors:["#ffedd5","#fb7185","#fde68a"]},
{id:"ocean",name:"Ocean Pearl",colors:["#cffafe","#60a5fa","#dbeafe"]},
{id:"mint",name:"Mint Diamond",colors:["#ecfccb","#6ee7b7","#f0fdfa"]},
{id:"violet",name:"Violet Hologram",colors:["#ede9fe","#a78bfa","#f0abfc"]}
];
export const logoPositions=["top-left","top-center","top-right","bottom-left","bottom-right","hidden"];
export const defaultGiftDesign={theme:"aurora",logoPosition:"top-right",customerName:"",cardNumber:"",securityCode:""};
function loadLogo(src){return new Promise(resolve=>{if(!src)return resolve(null);let img=new Image();img.crossOrigin="anonymous";const timer=setTimeout(()=>resolve(null),4000);img.onload=()=>{clearTimeout(timer);resolve(img)};img.onerror=()=>{clearTimeout(timer);resolve(null)};img.src=src;});}
export async function outlineLogo(src){
 const img=await loadLogo(src);if(!img)return null;
 try{const c=document.createElement("canvas");c.width=180;c.height=100;const g=c.getContext("2d",{willReadFrequently:true});const scale=Math.min(170/img.width,90/img.height);const w=img.width*scale,h=img.height*scale;g.drawImage(img,(180-w)/2,(100-h)/2,w,h);
 const data=g.getImageData(0,0,180,100),p=data.data,out=g.createImageData(180,100);
 const at=(x,y)=>{const i=(y*180+x)*4;return p[i+3]/255*(1-(p[i]*.2126+p[i+1]*.7152+p[i+2]*.0722)/255);};
 let edges=0;for(let y=1;y<99;y++)for(let x=1;x<179;x++){const i=(y*180+x)*4;const v=at(x,y);const a=p[i+3];const edge=Math.max(Math.abs(v-at(x-1,y)),Math.abs(v-at(x+1,y)),Math.abs(v-at(x,y-1)),Math.abs(v-at(x,y+1)),Math.abs(a-p[i-4+3])/255,Math.abs(a-p[i+4+3])/255,Math.abs(a-p[i-720+3])/255,Math.abs(a-p[i+720+3])/255);out.data[i+3]=Math.min(255,Math.round(edge*510));if(out.data[i+3]>40)edges++;}
 if(edges<12)return null;g.putImageData(out,0,0);return c;
 }catch{return null;}
}
function fit(ctx,text,x,y,max,size,weight="600"){ctx.font=weight+" "+size+"px system-ui, sans-serif";while(ctx.measureText(text).width>max&&size>12)ctx.font=weight+" "+(--size)+"px system-ui, sans-serif";ctx.fillText(text,x,y,max);}
export async function drawGiftCard(canvas,{brand,design,value,code=""},logo){
 const ctx=canvas.getContext("2d");canvas.width=1000;canvas.height=630;const t=giftThemes.find(t=>t.id===design.theme)||giftThemes[0];const grad=ctx.createLinearGradient(0,0,1000,630);t.colors.forEach((c,i)=>grad.addColorStop(i/2,c));ctx.fillStyle=grad;ctx.fillRect(0,0,1000,630);
 const shine=ctx.createLinearGradient(0,0,1000,630);shine.addColorStop(0,"#ffffffa0");shine.addColorStop(.35,"#ffffff0a");shine.addColorStop(.48,"#ffffff95");shine.addColorStop(.65,"#ffffff18");shine.addColorStop(1,"#ffffff70");ctx.fillStyle=shine;ctx.fillRect(0,0,1000,630);ctx.strokeStyle="#ffffffbb";ctx.lineWidth=3;ctx.strokeRect(18,18,964,594);
 ctx.fillStyle="#142032";ctx.textAlign="left";const leftLogo=design.logoPosition==="top-left",centerLogo=design.logoPosition==="top-center";const titleX=leftLogo?250:50;const titleMax=centerLogo?340:leftLogo?680:650;fit(ctx,"GIFT CARD",titleX,105,titleMax,52,"800");fit(ctx,String(brand.name||"Store"),titleX,152,titleMax,28);
 ctx.fillStyle="#ffffff65";ctx.fillRect(50,187,100,72);ctx.strokeStyle="#14203280";ctx.lineWidth=2;ctx.strokeRect(50,187,100,72);ctx.beginPath();ctx.moveTo(83,187);ctx.lineTo(83,259);ctx.moveTo(117,187);ctx.lineTo(117,259);ctx.moveTo(50,223);ctx.lineTo(150,223);ctx.stroke();
 ctx.fillStyle="#142032";fit(ctx,"PKR "+Number(value||0).toLocaleString("en-PK",{maximumFractionDigits:2}),50,325,880,66,"800");
 if(design.cardNumber)fit(ctx,design.cardNumber,50,382,900,32);
 if(design.customerName)fit(ctx,design.customerName,50,432,660,28);
 if(design.securityCode){ctx.textAlign="right";fit(ctx,"CVV "+design.securityCode,950,432,230,24);ctx.textAlign="left";}
 if(design.logoPosition!=="hidden"){const [vertical,horizontal]=design.logoPosition.split("-");const x=horizontal==="left"?50:horizontal==="center"?410:770;const y=vertical==="top"?35:485;
 if(logo)ctx.drawImage(logo,x,y,180,100);else if(brand.logo){ctx.save();ctx.textAlign="center";fit(ctx,String(brand.name||"Store"),x+90,y+55,180,20);ctx.restore();}}
 ctx.fillStyle="#142032";const bottomLeft=design.logoPosition==="bottom-left";const codeX=bottomLeft?250:50;const codeWidth=design.logoPosition==="bottom-right"?680:950-codeX;fit(ctx,"REDEEM CODE",codeX,485,codeWidth,20);fit(ctx,code||"Generated when issued",codeX,525,codeWidth,26);fit(ctx,"Store gift credit • Not a bank card",codeX,585,codeWidth,20);
}
export function canvasBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Could not create card image.")),"image/png"));}
