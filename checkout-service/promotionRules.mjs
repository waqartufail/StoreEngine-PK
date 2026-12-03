export function validPromotion(r){
 const scope=r.scope??"all";
 if(!["all","product","category"].includes(scope))return false;
 if(scope==="product"&&(!Number.isSafeInteger(r.targetProduct)||r.targetProduct<1))return false;
 if(scope==="category"&&(typeof r.targetCategory!=="string"||!r.targetCategory.trim()||r.targetCategory.length>100))return false;
 if(r.minimumQty!=null&&(!Number.isSafeInteger(r.minimumQty)||r.minimumQty<0||r.minimumQty>10000))return false;
 if(r.kind==="BOGO"&&(scope!=="product"||!Number.isSafeInteger(r.buyQty)||r.buyQty<1||r.buyQty>100||!Number.isSafeInteger(r.getQty)||r.getQty<1||r.getQty>100))return false;
 return true;
}
export function promotionAmount(r,subtotal,lines){
 const scope=r.scope??"all";
 const eligible=lines.filter(l=>scope==="all"||(scope==="product"?l.productId===r.targetProduct:String(l.category||"").split(",").some(c=>c.trim().toLowerCase()===r.targetCategory.trim().toLowerCase())));
 const qty=eligible.reduce((n,l)=>n+l.quantity,0);
 if(qty<(r.minimumQty||0)||!qty)return null;
 const base=scope==="all"?subtotal:eligible.reduce((n,l)=>n+l.unitCents*l.quantity,0);
 if(base<=0)return null;
 let value;
 if(r.kind==="BOGO"){
  let free=Math.floor(qty/(r.buyQty+r.getQty))*r.getQty;
  if(!free)return null;
  value=0;
  for(const l of [...eligible].sort((a,b)=>a.unitCents-b.unitCents)){const n=Math.min(free,l.quantity);value+=n*l.unitCents;free-=n;if(!free)break;}
 }else value=r.kind==="Percent"?Math.round(base*r.value/100):Math.round(r.value*100);
 return Math.min(base,r.maxDiscount>0?Math.round(r.maxDiscount*100):base,value);
}
