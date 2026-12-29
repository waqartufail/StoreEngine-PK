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
{id:"violet",name:"Violet Hologram",colors:["#ede9fe","#a78bfa","#f0abfc"]},
{id:"black-sleek",name:"Black Sleek Card",colors:["#080b10","#29313b","#101318"],dark:true,ink:"#f4f6fa",rim:"#a5aebc"},
{id:"white-pearl",name:"White Card",colors:["#ffffff","#e6ecf3","#fffdfa"],ink:"#253347",rim:"#aebdce"},
{id:"red-ruby",name:"Red Card",colors:["#650d22","#c52b40","#8f102b"],dark:true,ink:"#fff4f4",rim:"#ff9eae"},
{id:"blue-sapphire",name:"Blue Card",colors:["#0b245c","#2469c6","#142b72"],dark:true,ink:"#f2f7ff",rim:"#91caff"}
];
export const logoPositions=["top-left","top-center","top-right","bottom-left","bottom-right","hidden"];
export const defaultGiftDesign={theme:"aurora",logoPosition:"top-left",customerName:"",securityCode:""};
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
export function formatGiftCode(code){return String(code||"").replace(/\s/g,"").toUpperCase().match(/.{1,8}/g)?.join(" ")||"";}
export async function drawGiftCard(canvas,{brand,design,value,code="",side="front"},logo){
 canvas.width=1200;canvas.height=460;
 const ctx=canvas.getContext("2d"),W=1200,H=460,t=giftThemes.find(t=>t.id===design.theme)||giftThemes[0];
 const ink=t.ink||"#142032",rim=t.rim||"#ffffffd9";
 function round(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
 function fillRound(x,y,w,h,r,fill){round(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
 function engraved(text,x,y,max,size,weight="600"){ctx.fillStyle=t.dark?"#000000b0":"#ffffffaa";fit(ctx,text,x+1.5,y+2,max,size,weight);ctx.fillStyle=t.dark?ink:"#19334bcc";fit(ctx,text,x,y,max,size,weight);}
 ctx.save();round(2,2,W-4,H-4,60);ctx.clip();
 const grad=ctx.createLinearGradient(0,0,W,H);t.colors.forEach((c,i)=>grad.addColorStop(i/2,c));ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 const shine=ctx.createLinearGradient(0,0,W,H);[[0,"#ffffff80"],[.24,"#ffffff0a"],[.43,"#ffffff15"],[.51,"#ffffff88"],[.62,"#ffffff0a"],[1,"#ffffff60"]].forEach(([n,c])=>shine.addColorStop(n,c));ctx.save();ctx.globalAlpha=t.dark?.25:1;ctx.fillStyle=shine;ctx.fillRect(0,0,W,H);ctx.restore();
 ctx.strokeStyle="#ffffffb0";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-20,310);ctx.bezierCurveTo(400,130,760,470,1230,160);ctx.stroke();
 ctx.strokeStyle=rim;ctx.lineWidth=8;round(8,8,W-16,H-16,52);ctx.stroke();ctx.strokeStyle=rim;ctx.lineWidth=2;round(15,15,W-30,H-30,46);ctx.stroke();
 ctx.fillStyle=ink;ctx.textAlign="left";
 if(side==="back"){
  const stripe=ctx.createLinearGradient(0,75,W,165);stripe.addColorStop(0,"#182a50");stripe.addColorStop(.55,"#304d6b");stripe.addColorStop(1,"#182a50");ctx.fillStyle=stripe;ctx.fillRect(0,70,W,100);
  fillRound(65,215,725,88,20,"#ffffff65");ctx.save();round(65,215,725,88,20);ctx.clip();ctx.strokeStyle="#ffffff9a";ctx.lineWidth=1.5;for(let y=220;y<320;y+=15){ctx.beginPath();ctx.moveTo(65,y);for(let x=65;x<=790;x+=145)ctx.bezierCurveTo(x+48,y-20,x+97,y+20,x+145,y);ctx.stroke();}ctx.restore();
  if(design.securityCode){ctx.fillStyle=ink;fit(ctx,"CVV",825,267,95,30);fillRound(925,218,190,80,17,"#ffffff91");ctx.textAlign="center";ctx.fillStyle="#142032";fit(ctx,design.securityCode,1020,271,160,36);ctx.textAlign="left";}
  ctx.fillStyle=ink;fit(ctx,"Store gift credit • Not a bank card",65,405,1065,22);ctx.restore();return;
 }
 const chip=ctx.createLinearGradient(65,70,250,195);chip.addColorStop(0,"#fff8dc");chip.addColorStop(.35,"#c5ad78");chip.addColorStop(.65,"#fff9e8");chip.addColorStop(1,"#b89a61");
 fillRound(65,70,188,122,22,chip);ctx.strokeStyle="#ffffffce";ctx.lineWidth=3;round(68,73,182,116,19);ctx.stroke();
 ctx.strokeStyle="#82693a88";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(65,105);ctx.lineTo(95,105);ctx.moveTo(65,155);ctx.lineTo(95,155);ctx.moveTo(223,105);ctx.lineTo(253,105);ctx.moveTo(223,155);ctx.lineTo(253,155);ctx.stroke();
 if(logo)ctx.drawImage(logo,79,86,160,90);else{ctx.fillStyle="#292720";ctx.textAlign="center";fit(ctx,String(brand.name||"Store"),159,140,146,28,"700");ctx.textAlign="left";}
 ctx.fillStyle=ink;fit(ctx,"GIFT CARD",300,140,820,72,"800");fit(ctx,"PKR "+Number(value||0).toLocaleString("en-PK",{maximumFractionDigits:2}),300,207,820,43,"700");
 if(design.customerName)engraved(design.customerName.toUpperCase(),65,390,570,31,"600");
 ctx.strokeStyle=t.dark?"#ffffff66":"#19334b44";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(665,305);ctx.lineTo(665,401);ctx.stroke();
 ctx.textAlign="right";ctx.fillStyle=ink;fit(ctx,"REDEEM CODE",1135,324,430,23);
 const token=formatGiftCode(code)||"XXXXXXXX XXXXXXXX XXXXXXXX XXXXXXXX";const groups=token.split(" ");const rows=[groups.slice(0,2).join(" "),groups.slice(2).join(" ")];rows.filter(Boolean).forEach((v,i)=>engraved(v,1135,358+i*30,430,29,"600"));
 ctx.textAlign="left";ctx.fillStyle=ink;fit(ctx,"Store gift credit • Not a bank card",65,432,1060,17);ctx.restore();
}
export function canvasBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Could not create card image.")),"image/png"));}
