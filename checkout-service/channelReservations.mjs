import {ebayLocalItem} from "./ebayLocalItem.mjs";
// Explicitly held marketplace units remain physically in warehouse inventory
// but unavailable to storefront checkout. No expiry or disconnect releases.
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const units=x=>Number.isSafeInteger(x)&&x>=0&&x<=10000000;
const rows=s=>s.channelReservations||[];
const same=(r,p,v)=>r.productId===p&&(r.variantId??null)===(v??null);
export function heldUnits(s,productId,variantId=undefined){return rows(s).filter(r=>r.productId===productId&&(variantId===undefined||same(r,productId,variantId))).reduce((n,r)=>n+r.quantity,0);}
export function unreservedStock(s,p,v=null){return Math.max(0,(v||p).stock-heldUnits(s,p.id,v?v.id:undefined));}
function local(s,productId,variantId){const p=s.products?.find(x=>x.id===productId);if(!p||["bundle","digital"].includes(p.productType))fail("Choose physical stock.",409);const v=p.variants?.length?p.variants.find(x=>x.id===variantId):null;if(p.variants?.length&&!v||!p.variants?.length&&variantId!=null||!units((v||p).stock))fail("Choose exact stock item.",409);return {p,v,stock:(v||p).stock};}
export function reservationView(s,connections){return {products:(s.products||[]).filter(p=>!["bundle","digital"].includes(p.productType)).flatMap(p=>p.variants?.length?p.variants.map(v=>({productId:p.id,variantId:v.id,name:p.name+" / "+v.label,physical:v.stock,available:unreservedStock(s,p,v)})):[{productId:p.id,variantId:null,name:p.name,physical:p.stock,available:unreservedStock(s,p)}]),mappings:(s.channelReconciliation||[]).filter(r=>["amazon","tiktok","daraz"].includes(r.channel)&&connections[r.channel]&&r.connectionRevision===connections[r.channel]).map(r=>({id:r.id,channel:r.channel,productId:r.productId,variantId:r.variantId??null,sku:r.externalSku})),reservations:rows(s).map(({connection,...r})=>({...r,connected:connections[r.channel]===connection})),channels:["amazon","tiktok","ebay","daraz"].map(id=>({id,connected:!!connections[id]}))};}
export function setReservation(s,b,connections,now=new Date().toISOString()){
 if(!["amazon","tiktok","ebay","daraz"].includes(b.channel)||!Number.isSafeInteger(b.productId)||!units(b.quantity)||b.confirm!==true||typeof b.expectedQuantity!=="number")fail("Confirm the exact reserved quantity and current baseline.");
 const list=s.channelReservations??=[],old=list.find(r=>r.channel===b.channel&&same(r,b.productId,b.variantId));
 if((old?.quantity||0)!==b.expectedQuantity)fail("Reservation changed. Refresh.",409);
 const conn=connections[b.channel];
 if(b.channel==="daraz"&&old&&s.channelReconciliation?.some(x=>x.id===old.mappingId&&x.darazStock?.status==="Sending"))fail("Daraz stock submission in progress.",409);
 if(b.channel==="ebay"&&s.ebayStockPolicies?.some(x=>x.productId===b.productId&&(x.variantId??null)===(b.variantId??null)&&["Sending","Review"].includes(x.status)))fail("Resolve uncertain eBay inventory submission before changing the hold.",409);
 if(b.quantity===0){if(!old)fail("No reservation to release.",409);if(b.verifiedRelease!==true)fail("Verify provider stock and reconcile pending orders before release.",409);old.quantity=0;old.updatedAt=now;return reservationView(s,connections);}
 const {p,v,stock}=local(s,b.productId,b.variantId);
 if(!conn)fail("Connect channel first.",409);
 let mappingId=null,sku="";
 if(b.channel==="ebay"){const x=ebayLocalItem(s,{productId:p.id,variantId:v?.id??null});if(!x)fail("Choose an unambiguous eBay SKU.",409);sku=x.sku;}
 else {const map=(s.channelReconciliation||[]).find(x=>x.id===b.mappingId&&x.channel===b.channel&&x.connectionRevision===conn&&same(x,p.id,v?.id));if(!map)fail("Select the exact connected SKU mapping.",409);mappingId=map.id;sku=map.externalSku;}
 if(old?.quantity>0&&(old.connection!==conn||old.mappingId!==mappingId||old.sku!==sku)&&b.verifiedRelease!==true)fail("Old seller account or SKU still holds stock. Reconcile it before reassignment.",409);
 if(old&&b.quantity<old.quantity&&b.verifiedRelease!==true)fail("Verify external quantity and outstanding orders before reducing reservation.",409);
 const total=heldUnits(s,p.id,v?.id??null)-(old?.quantity||0)+b.quantity;if(total>stock)fail("Total channel reservations exceed physical stock.",409);
 if(!old&&list.length>=500)fail("Reservation limit reached.",409);
 const row={id:old?.id||crypto.randomUUID(),channel:b.channel,connection:conn,productId:p.id,variantId:v?.id??null,mappingId,sku,quantity:b.quantity,updatedAt:now};if(old)Object.assign(old,row);else list.push(row);return reservationView(s,connections);
}
export function channelReservationLimit(s,channel,connection,productId,variantId,stock,mappingId=null){
 const selected=rows(s).filter(r=>same(r,productId,variantId));if(!selected.length)return stock;
 const own=selected.find(r=>r.channel===channel&&r.connection===connection&&r.mappingId===mappingId);
 // If other channels hold stock, unmanaged offers must not get it.
 return Math.max(0,Math.min(stock,own?.quantity||0));
}
export function consumeReservation(s,channel,connection,lines){
 const totals=new Map();for(const x of lines){const key=JSON.stringify([x.productId,x.variantId??null,x.mappingId??null]);const old=totals.get(key)||{...x,quantity:0};old.quantity+=x.quantity;totals.set(key,old);}
 const planned=[];
 for(const x of totals.values()){const selected=rows(s).filter(r=>same(r,x.productId,x.variantId));if(!selected.length)continue;const own=selected.find(r=>r.channel===channel&&r.connection===connection&&r.mappingId===(x.mappingId??null));if(!own||own.quantity<x.quantity)fail("Marketplace order exceeds its held stock; reconcile reservation before deduction.",409);planned.push([own,x.quantity]);}
 for(const [r,n] of planned){r.quantity-=n;r.updatedAt=new Date().toISOString();}
}
