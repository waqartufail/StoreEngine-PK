import {posStock,posItems,posRestore,posOrderNumber} from "./engine.mjs";
import {snapshotCost} from "./financialReports.mjs";
import {businessCountry} from "./globalMarkets.mjs";
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const money=v=>{if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>100000000||Math.abs(v*100-Math.round(v*100))>1e-6)fail("Enter a valid PKR amount.",400);return Math.round(v*100);};
const str=(v,max,min=1)=>{if(typeof v!=="string"||v.trim().length<min||v.trim().length>max)fail("Check required POS fields.",400);return v.trim();};
const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const model=s=>s.posSettings||{enabled:false,revision:0,taxRate:0,maxDiscount:0,registers:[]};
const shifts=s=>s.posShifts||[],orders=s=>(s.orders||[]).filter(o=>o.pos?.kind==="retail-v1");
const locations=s=>[{id:"main",name:"Main warehouse"},...(s.warehouses||[])].map(({id,name})=>({id,name}));
const actorId=p=>p?.id||"owner",actorName=p=>p?.name||"Primary Admin";
const can=(p,k)=>!p||p.permissions.includes(k);
const permit=(p,k)=>{if(!can(p,k))fail("POS permission denied.",403);};
const register=(s,id)=>model(s).registers.find(r=>r.id===id);
const requireEnabled=s=>{if(!model(s).enabled||businessCountry(s)!=="PK")fail("Enable Pakistan POS first.",409);};
export function configurePos(s,b){
 const old=model(s);if(b.revision!==old.revision||b.confirm!==true)fail("Confirm current POS settings.");
 if(typeof b.enabled!=="boolean"||!Number.isFinite(b.taxRate)||b.taxRate<0||b.taxRate>100||Math.round(b.taxRate*100)/100!==b.taxRate||!Number.isFinite(b.maxDiscount)||b.maxDiscount<0||b.maxDiscount>100||Math.round(b.maxDiscount*100)/100!==b.maxDiscount||!Array.isArray(b.registers)||b.registers.length>20)fail("Invalid POS configuration.",400);
 const ids=new Set(),names=new Set(),next=b.registers.map(r=>{const id=r.id||crypto.randomUUID(),name=str(r.name,80);if(!uuid(id)||ids.has(id)||names.has(name.toLowerCase())||typeof r.enabled!=="boolean"||!locations(s).some(x=>x.id===r.warehouseId))fail("Check unique register and warehouse.",400);ids.add(id);names.add(name.toLowerCase());return {id,name,warehouseId:r.warehouseId,enabled:r.enabled};});
 for(const shift of shifts(s).filter(x=>x.status==="Open")){const r=next.find(x=>x.id===shift.registerId);if(!r||!r.enabled||r.warehouseId!==shift.warehouseId||!b.enabled)fail("Close open shifts before changing active registers or disabling POS.");}
 s.posSettings={enabled:b.enabled,taxRate:b.taxRate,maxDiscount:b.maxDiscount,registers:next,revision:old.revision+1};return model(s);
}
function getShift(s,id,p){const sh=shifts(s).find(x=>x.id===id);if(!sh||sh.status!=="Open"||sh.actorId!==actorId(p))fail("Open your own register shift first.",409);return sh;}
function totals(s,sh){
 const sold=orders(s).filter(o=>o.pos.shiftId===sh.id),returns=orders(s).flatMap(o=>(o.pos.returns||[]).filter(r=>r.shiftId===sh.id));
 const by={Cash:0,Card:0,Bank:0};for(const o of sold)for(const t of o.pos.tenders)by[t.method]+=t.amount;for(const r of returns)for(const t of r.tenders)by[t.method]-=t.amount;
 const movements=(sh.movements||[]).reduce((n,r)=>n+r.amount,0);
 return {sales:sold.length,returns:returns.length,netByTender:by,expectedCash:sh.opening+by.Cash+movements};
}
const shiftView=(s,sh)=>({...sh,...(sh.status==="Closed"?sh.closingTotals:totals(s,sh))});
function quote(s,p,b){
 requireEnabled(s);const sh=getShift(s,b.shiftId,p),r=register(s,sh.registerId);if(!r?.enabled||r.warehouseId!==sh.warehouseId||!locations(s).some(x=>x.id===sh.warehouseId))fail("Register unavailable.");
 const items=posItems(s,b.items,sh.warehouseId),subtotal=items.reduce((n,i)=>n+money(i.unitPrice)*i.quantity,0);
 if(!Number.isSafeInteger(subtotal)||subtotal>10000000000)fail("Retail total too large.");
 const discount=money(b.discount??0);if(discount>subtotal||discount>Math.floor(subtotal*model(s).maxDiscount/100)||discount&&!can(p,"pos.discount"))fail("Discount exceeds permission or policy.",403);
 let cumulative=0,allocated=0;const weights=items.map(i=>money(i.unitPrice)*i.quantity);
 const lineTotals=weights.map(v=>{cumulative+=v;const next=subtotal?Number(BigInt(discount)*BigInt(cumulative)/BigInt(subtotal)):0,d=next-allocated;allocated=next;const net=v-d,tax=Math.round(net*model(s).taxRate/100);return {subtotal:v,discount:d,tax,total:net+tax};});
 const tax=lineTotals.reduce((n,x)=>n+x.tax,0),total=subtotal-discount+tax;
 const quoteKey=JSON.stringify({shiftId:sh.id,revision:model(s).revision,items:items.map(i=>[i.productId,i.variantId||null,i.quantity,i.unitPrice]),lineTotals});return {shiftId:sh.id,warehouseId:sh.warehouseId,policyRevision:model(s).revision,quoteKey,items,subtotal,discount,tax,total,lineTotals};
}
const refUsed=(s,method,reference)=>orders(s).some(o=>[...o.pos.tenders,...(o.pos.returns||[]).flatMap(r=>r.tenders)].some(t=>t.method===method&&t.reference&&t.reference.toLowerCase()===reference.toLowerCase()));
function tenders(s,input,total,{refund=false}={}){
 if(!Array.isArray(input)||input.length>3||!input.length&&total!==0||new Set(input.map(t=>t.method)).size!==input.length)fail("Choose valid payment tenders.",400);
 const rows=input.map(t=>{if(!["Cash","Card","Bank"].includes(t.method))fail("Invalid tender.");const amount=money(t.amount);if(!amount)fail("Tender must be positive.");const reference=t.method==="Cash"?"":str(t.reference,120);if(reference&&refUsed(s,t.method,reference))fail("Tender reference already recorded.");if(t.method!=="Cash"&&t.confirmed!==true)fail("Confirm the external payment or refund first.");const received=t.method==="Cash"&&!refund?money(t.received??t.amount):amount;if(received<amount)fail("Cash received is insufficient.");return {method:t.method,amount,reference,received,change:received-amount};});
 if(rows.reduce((n,t)=>n+t.amount,0)!==total)fail("Tender total must equal payable amount.");return rows;
}
const receipt=o=>({id:o.id,orderNumber:o.orderNumber,createdAt:o.createdAt,customerName:o.customerName,items:o.items,subtotal:o.subtotal,discount:o.couponDiscount,tax:o.tax,total:o.total,pos:o.pos,refunds:o.refunds||[]});
export function posView(s,p,q){
 permit(p,"pos.sell");const view=q.get("view")||"main",page=Number(q.get("page")||1);if(!Number.isSafeInteger(page)||page<1)fail("Invalid page.");
 const all=shifts(s),own=all.filter(sh=>!p||sh.actorId===actorId(p)),open=own.filter(sh=>sh.status==="Open"&&sh.actorId===actorId(p));
 if(view==="history"){const id=q.get("id"),visible=orders(s).filter(o=>!p||o.pos.actorId===actorId(p)||can(p,"pos.return"));if(id){const o=visible.find(x=>x.id===Number(id));if(!o)fail("Retail receipt unavailable.",404);return {receipt:receipt(o)};}return {total:visible.length,page,rows:visible.slice((page-1)*30,page*30).map(receipt)};}
 if(view==="catalog"){requireEnabled(s);const sh=getShift(s,q.get("shiftId"),p),search=(q.get("search")||"").trim().toLowerCase().slice(0,120);const rows=s.products.filter(x=>x.productType!=="digital").flatMap(x=>(x.variants?.length?x.variants:[null]).map(v=>({productId:x.id,variantId:v?.id||null,name:x.name+(v?" / "+v.label:""),sku:v?.sku||x.sku||"",barcode:x.barcode||"",price:x.salePrice,stock:posStock(s,x,v,sh.warehouseId)}))).filter(x=>!search||[x.name,x.sku,x.barcode].some(y=>y.toLowerCase().includes(search)));return {total:rows.length,page,rows:rows.slice((page-1)*50,page*50)};}
 if(view!=="main")fail("Invalid POS view.");
 return {settings:model(s),locations:locations(s),open:open.map(sh=>shiftView(s,sh)),busyRegisters:all.filter(sh=>sh.status==="Open").map(sh=>sh.registerId),otherOpen:p?[]:all.filter(sh=>sh.status==="Open"&&sh.actorId!=="owner").map(sh=>shiftView(s,sh)),closed:own.filter(sh=>sh.status==="Closed").slice(-30).reverse().map(sh=>shiftView(s,sh)),canDiscount:can(p,"pos.discount"),canReturn:can(p,"pos.return"),canConfigure:!p};
}
export function posAction(s,state,p,b,now=Date.now()){
 permit(p,"pos.sell");const at=new Date(now).toISOString(),op=b.operation;
 if(op==="quote")return quote(s,p,b);
 if(!uuid(b.requestId))fail("Invalid POS operation ID.",400);
 if(op==="open"){requireEnabled(s);const prior=shifts(s).find(x=>x.id===b.requestId);if(prior){if(prior.actorId!==actorId(p))fail("Shift unavailable.");return shiftView(s,prior);}
  const r=register(s,b.registerId);if(!r?.enabled||!locations(s).some(x=>x.id===r.warehouseId)||shifts(s).some(x=>x.status==="Open"&&(x.registerId===r.id||x.actorId===actorId(p))))fail("Register or cashier already has an open shift.");
  if(shifts(s).length>=5000)fail("Shift history capacity reached. Contact platform support.");
  const sh={id:b.requestId,registerId:r.id,registerName:r.name,warehouseId:r.warehouseId,actorId:actorId(p),actorName:actorName(p),opening:money(b.opening),openedAt:at,status:"Open",movements:[]};(s.posShifts??=[]).push(sh);return shiftView(s,sh);
 }
 if(op==="close"){const sh=shifts(s).find(x=>x.id===b.shiftId);if(sh?.status==="Closed"&&sh.closeId===b.requestId&&(!p||sh.actorId===actorId(p)))return shiftView(s,sh);
  if(!sh||sh.status!=="Open"||p&&sh.actorId!==actorId(p))fail("Shift unavailable.");const closingTotals=totals(s,sh),counted=money(b.counted),difference=counted-closingTotals.expectedCash;const note=str(b.note||"",500,difference?1:0);
  Object.assign(sh,{status:"Closed",closedAt:at,closedBy:actorName(p),closeId:b.requestId,counted,difference,note,closingTotals});return shiftView(s,sh);
 }
 if(op==="sale"){const prior=s.orders.find(o=>o.requestId===b.requestId);if(prior){if(prior.pos?.kind!=="retail-v1"||prior.pos.actorId!==actorId(p))fail("Sale request unavailable.");return receipt(prior);}
  const sh=getShift(s,b.shiftId,p),q=quote(s,p,b);if(q.policyRevision!==b.policyRevision||q.quoteKey!==b.quoteKey||q.total!==money(b.expectedTotal))fail("Price or policy changed. Refresh quote.");
  if(b.confirm!==true)fail("Confirm payment received.");const ts=tenders(s,b.tenders,q.total);
  const items=posItems(s,b.items,sh.warehouseId,true,b.requestId),id=state.nextOrder++,customerName=str(b.customerName||"Walk-in customer",160),phone=str(b.phone||"",32,0);
  const o={id,requestId:b.requestId,orderNumber:posOrderNumber(s,id,at),source:"POS",customerName,phone,city:sh.registerName,address:"In-store purchase",country:"PK",fulfillment:"pos",createdAt:at,updatedAt:at,status:"Delivered",booking:"Not required",courier:"",tracking:"",trackingCode:crypto.randomUUID(),isCod:false,paymentVerified:true,paymentMethod:"POS "+ts.map(t=>t.method).join(" + "),paymentReference:"POS:"+b.requestId,subtotal:q.subtotal/100,couponDiscount:q.discount/100,newsletterDiscount:0,loyaltyDiscount:0,shipping:0,tax:q.tax/100,total:q.total/100,weightKg:items.reduce((n,i)=>n+i.weightKg*i.quantity,0),items,pos:{kind:"retail-v1",shiftId:sh.id,registerId:sh.registerId,registerName:sh.registerName,warehouseId:sh.warehouseId,actorId:actorId(p),actorName:actorName(p),tenders:ts,lineTotals:q.lineTotals,returns:[],revision:1}};
  (s.reportCosts??={})[String(id)]=snapshotCost(s,items);s.orders.unshift(o);return receipt(o);
 }
 if(op==="movement"){const sh=getShift(s,b.shiftId,p);if(p)fail("Primary Admin required for cash movements.",403);const prior=sh.movements.find(x=>x.id===b.requestId);if(prior)return shiftView(s,sh);if(sh.movements.length>=200||!["In","Out"].includes(b.direction))fail("Invalid cash movement.");const amount=money(b.amount)*(b.direction==="Out"?-1:1);if(!amount||totals(s,sh).expectedCash+amount<0)fail("Cash drawer balance insufficient.");sh.movements.push({id:b.requestId,amount,reason:str(b.reason,200),at,actor:actorName(p)});return shiftView(s,sh);}
 if(op==="return"){permit(p,"pos.return");const o=orders(s).find(x=>x.id===b.orderId);if(!o)fail("Retail order unavailable.",404);const prior=o.pos.returns.find(r=>r.id===b.requestId);if(prior)return receipt(o);
  const sh=getShift(s,b.shiftId,p);if(sh.warehouseId!==o.pos.warehouseId||o.pos.revision!==b.revision||b.confirm!==true||typeof b.restock!=="boolean"||!Number.isSafeInteger(b.line)||!o.items[b.line]||!Number.isSafeInteger(b.quantity)||b.quantity<1||o.pos.returns.length>=100)fail("Review original warehouse, receipt revision and return quantity.");
  const item=o.items[b.line],old=o.pos.returns.filter(r=>r.line===b.line).reduce((n,r)=>n+r.quantity,0);if(old+b.quantity>item.quantity)fail("Return quantity exceeds remaining units.");
  const amount=Math.round(o.pos.lineTotals[b.line].total*(old+b.quantity)/item.quantity)-Math.round(o.pos.lineTotals[b.line].total*old/item.quantity);
  const ts=tenders(s,b.tenders,amount,{refund:true});for(const t of ts){const paid=o.pos.tenders.filter(x=>x.method===t.method).reduce((n,x)=>n+x.amount,0),refunded=o.pos.returns.flatMap(x=>x.tenders).filter(x=>x.method===t.method).reduce((n,x)=>n+x.amount,0);if(refunded+t.amount>paid)fail("Refund exceeds original tender.");}
  if(totals(s,sh).expectedCash<(ts.find(t=>t.method==="Cash")?.amount||0))fail("Cash drawer balance insufficient.");
  const reason=str(b.reason,500);if(b.restock){if(!locations(s).some(x=>x.id===sh.warehouseId))fail("Original warehouse unavailable.");posRestore(s,item,b.quantity,sh.warehouseId,b.requestId);}
  const taxRefund=Math.round(o.pos.lineTotals[b.line].tax*(old+b.quantity)/item.quantity)-Math.round(o.pos.lineTotals[b.line].tax*old/item.quantity);const r={id:b.requestId,line:b.line,quantity:b.quantity,amount,taxRefund,restocked:b.restock,reason,shiftId:sh.id,tenders:ts,at,actor:actorName(p)};o.pos.returns.push(r);o.pos.revision++;o.updatedAt=at;
  (o.returns??=[]).push({id:r.id,line:r.line,productName:item.productName,quantity:r.quantity,reason,status:"Received",restocked:r.restocked,createdAt:at,updatedAt:at});if(amount)(o.refunds??=[]).push({id:r.id,amount:amount/100,reference:"POS:"+r.id,reason,status:"Recorded",createdAt:at});return receipt(o);
 }
 fail("Unknown POS operation.",400);
}
