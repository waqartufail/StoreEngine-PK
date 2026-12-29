export function validPromotion(r){
 const scope=r.scope??"all";
 if(!["all","product","category"].includes(scope))return false;
 if(scope==="product"&&(!Number.isSafeInteger(r.targetProduct)||r.targetProduct<1))return false;
 if(scope==="category"&&(typeof r.targetCategory!=="string"||!r.targetCategory.trim()||r.targetCategory.length>100))return false;
 if(r.minimumQty!=null&&(!Number.isSafeInteger(r.minimumQty)||r.minimumQty<0||r.minimumQty>10000))return false;
 if(r.segment!=null&&!["all","new","returning","loyal"].includes(r.segment))return false;
 if(r.giftProduct!=null&&(!Number.isSafeInteger(r.giftProduct)||r.giftProduct<1))return false;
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
  const cross=r.giftProduct&&r.giftProduct!==r.targetProduct;
  const gifts=cross?lines.filter(l=>l.productId===r.giftProduct):eligible;
  let free=cross?Math.min(Math.floor(qty/r.buyQty)*r.getQty,gifts.reduce((n,l)=>n+l.quantity,0)):Math.floor(qty/(r.buyQty+r.getQty))*r.getQty;
  if(!free)return null;
  value=0;
  for(const l of [...gifts].sort((a,b)=>a.unitCents-b.unitCents)){const n=Math.min(free,l.quantity);value+=n*l.unitCents;free-=n;if(!free)break;}
 }else value=r.kind==="Percent"?Math.round(base*r.value/100):Math.round(r.value*100);
 const ceiling=r.kind==="BOGO"?subtotal:base;
 return Math.min(ceiling,r.maxDiscount>0?Math.round(r.maxDiscount*100):ceiling,value);
}

export function segmentEligible(segment,orders,uid){
 if(!segment||segment==="all")return true;
 if(!uid)return false;
 const count=orders.filter(o=>o.customerUid===uid&&o.status==="Delivered").length;
 return segment==="new"?count===0:segment==="returning"?count>=1:segment==="loyal"?count>=3:false;
}
export function campaignReport(orders,coupons){
 const rows=new Map(coupons.filter(c=>typeof c.code==="string"&&c.code.trim()).map(c=>[c.code,{code:c.code,enabled:c.enabled,redemptions:0,cancelled:0,orderValue:0,discount:0}]));
 for(const o of orders){if(!o.couponCode)continue;const code=o.couponCode;if(!rows.has(code))rows.set(code,{code,enabled:false,redemptions:0,cancelled:0,orderValue:0,discount:0});const r=rows.get(code);r.redemptions++;if(o.status==="Cancelled"){r.cancelled++;continue;}r.orderValue+=Math.round(Number(o.total||0)*100);r.discount+=Math.round(Number(o.couponDiscount||0)*100);}
 return [...rows.values()].map(r=>({...r,couponCode:r.code,orderValue:r.orderValue/100,discount:r.discount/100})).sort((a,b)=>b.redemptions-a.redemptions);
}
