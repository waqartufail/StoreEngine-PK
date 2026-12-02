// Locally generated artwork; no AI service, external asset, or API key needed.
export const moods = ["Auto","Soft","Bold","Festive","Luxury","Minimal"];
const palettes = [
 ["Aurora","Auto","#10283f","#374c8b","#7c397c","#80e6db"],
 ["Ocean glass","Auto","#0a3144","#12676d","#26477c","#80e1ee"],
 ["Amethyst","Auto","#242050","#6a438c","#463577","#e5b4ff"],
 ["Sunset glow","Auto","#54274a","#a14a69","#71365d","#ffce99"],
 ["Rose mist","Soft","#4d3459","#946181","#75466f","#ffd3e2"],
 ["Lavender veil","Soft","#343765","#665e9a","#5d467e","#ddd4ff"],
 ["Peach light","Soft","#69434b","#9b655b","#75475c","#ffe0b7"],
 ["Mint cloud","Soft","#28514f","#397b72","#3a6274","#c0ffe6"],
 ["Electric blue","Bold","#112c6a","#2856bc","#47358c","#a6ddff"],
 ["Fuchsia flash","Bold","#501d64","#9b3479","#542a81","#ffd0f8"],
 ["Firelight","Bold","#6b2435","#a23e31","#773e2e","#ffd0a1"],
 ["Lime pulse","Bold","#25462c","#436b2d","#23605b","#d4ff9a"],
 ["Celebration","Festive","#421d68","#8f367b","#785028","#ffe5a1"],
 ["Midnight festival","Festive","#152856","#51418d","#78354f","#f6c6ff"],
 ["Coral confetti","Festive","#633044","#9c504c","#694072","#ffe4bd"],
 ["Emerald fest","Festive","#173f45","#28776c","#474778","#fcdf9a"],
 ["Champagne","Luxury","#292432","#675346","#423347","#f9e5b7"],
 ["Sapphire","Luxury","#0a213a","#294866","#182c4d","#c5e5ff"],
 ["Emerald gold","Luxury","#133d39","#3b6557","#233c3d","#f3dfa8"],
 ["Plum satin","Luxury","#302038","#674058","#3e2c4d","#f1c5df"],
 ["Slate","Minimal","#263443","#4b6372","#394958","#d9ecf4"],
 ["Stone","Minimal","#484249","#6b625c","#474651","#f2e3d4"],
 ["Cloud","Minimal","#2a4262","#526e90","#415778","#dce9ff"],
 ["Forest mist","Minimal","#263d3a","#506a5f","#334d4e","#d7efe0"],
];
export const designs=palettes.map(([name,mood,a,b,c,accent],id)=>({id,name,mood,a,b,c,accent,layout:id%3}));
export function getDesign(id){return designs[Number.isInteger(id)?id:0]||designs[0];}
export function randomDesign(mood="Auto",previous=-1,random=Math.random){
  const all=designs.filter(d=>mood==="Auto"||d.mood===mood);
  const pool=(all.length?all:designs).filter(d=>d.id!==previous);
  return pool[Math.min(pool.length-1,Math.floor(Math.max(0,random())*pool.length))]?.id??0;
}
export function designStyle(id){
  const d=getDesign(id);
  return {"--promo-a":d.a,"--promo-b":d.b,"--promo-c":d.c,"--promo-accent":d.accent};
}
export function modeOf(c){return c?.designMode || (c?.image?"image":"auto");}
// Canvas exports a real, reusable PNG poster for generated text artwork.
// The storefront itself uses live accessible text and buttons.
export async function downloadPoster(campaign){
  const d=getDesign(campaign.designId), canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("Image export is not supported in this browser.");
  const w=1080, pad=86, width=w-2*pad-110;
  const wrap=(str,font)=>{ctx.font=font;const lines=[];for(const para of String(str||"").split(/\r?\n/)){
    let line="";for(const word of para.split(/\s+/)){
      const candidate=line?line+" "+word:word;
      if(ctx.measureText(candidate).width<=width){line=candidate;continue;}
      if(line){lines.push(line);line="";}
      for(const char of Array.from(word)){if(line&&ctx.measureText(line+char).width>width){lines.push(line);line="";}line+=char;}
    }lines.push(line);
  }return lines;};
  const heading=wrap(campaign.title,"bold 68px Arial");
  const message=wrap(campaign.message,"36px Arial");
  const button=wrap(campaign.button||"Shop now","bold 34px Arial");
  const photo=modeOf(campaign)!=="auto"&&campaign.image;
  let img=null;
  if(photo){
    img=new Image();img.crossOrigin="anonymous";img.src=campaign.image;
    try{await img.decode();}catch{throw Error("The linked image does not permit export. Upload it directly or switch to Auto design.");}
  }
  const h=Math.max(1080,310+heading.length*80+message.length*49+button.length*45+(campaign.coupon?100:0)+(img?360:0));
  canvas.width=w;canvas.height=h;
  const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,d.a);gradient.addColorStop(.52,d.b);gradient.addColorStop(1,d.c);ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  for(const [x,y,r] of [[w*.86,h*.15,320],[w*.12,h*.8,290]]){
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,d.accent+"80");glow.addColorStop(1,d.accent+"00");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  }
  function rect(x,y,ww,hh,rr,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,ww,hh,rr);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
  rect(pad,80,w-2*pad,h-160,42,"#ffffff20","#ffffff65");
  let y=165;
  const left=d.layout===1;
  ctx.textAlign=left?"left":"center";
  const x=left?pad+55:w/2;
  function draw(lines,font,color,lineHeight){ctx.font=font;ctx.fillStyle=color;for(const line of lines){ctx.fillText(line,x,y);y+=lineHeight;}}
  draw(["STORE PROMOTION"],"bold 25px Arial",d.accent,54);
  if(img){const scale=Math.min(width/img.naturalWidth,290/img.naturalHeight);const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;ctx.drawImage(img,(w-iw)/2,y,iw,ih);y+=ih+55;}
  draw(heading,"bold 68px Arial","#ffffff",80);y+=18;
  draw(message,"36px Arial","#ffffff",49);y+=32;
  if(campaign.coupon){draw(["CODE: "+campaign.coupon],"bold 30px Arial",d.accent,65);}
  const bh=button.length*45+30;
  rect(pad+55,y-14,width,bh,22,"#ffffffd9",null);
  ctx.textAlign="center";ctx.font="bold 34px Arial";ctx.fillStyle=d.a;
  button.forEach((line,i)=>ctx.fillText(line,w/2,y+32+i*45));
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
  if(!blob)throw Error("Could not generate image.");
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="store-promotion.png";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
