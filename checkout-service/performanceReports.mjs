const day=v=>{const n=Date.parse(v);return Number.isFinite(n)?new Date(n+18000000).toISOString().slice(0,10):"";};
const cents=v=>typeof v==="number"&&Number.isFinite(v)?Math.round(v*100):0;
const validDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"")&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const real=o=>o.status!=="Cancelled"&&o.gatewayPayment?.environment!=="sandbox"&&o.paymentEnvironment!=="sandbox";
export const sources=["Direct","Organic search","Paid","Social","Referral","Email","Affiliate","Other"];
export function reportRange(q,now=Date.now()){const today=day(new Date(now).toISOString()),from=q.get("from")||today.slice(0,7)+"-01",to=q.get("to")||today;if(!validDay(from)||!validDay(to)||from>to||Date.parse(to)-Date.parse(from)>366*86400000)throw Object.assign(Error("Choose a valid reporting period of up to 367 days."),{status:400});return {from,to};}
export function orderAnalytics(shop,range,now=Date.now()){
 const within=d=>d>=range.from&&d<=range.to,all=(shop.orders||[]).filter(real).filter(o=>day(o.createdAt)).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)),orders=all.filter(o=>within(day(o.createdAt))),first=new Map(),customers=new Map(),products=new Map(),daily=new Map();
 const customerKey=o=>o.customerUid?"uid:"+o.customerUid:typeof o.phone==="string"&&o.phone.replace(/\D/g,"").length>=7?"phone:"+o.phone.replace(/\D/g,""):"";
 const channel=o=>o.affiliateCode?"Affiliate":o.socialAttribution?"Social":o.source==="Manual"?"Manual":"Unattributed";
 for(const o of all){const k=customerKey(o);if(k&&!first.has(k))first.set(k,o);}
 let value=0,refunds=0,unknownCustomers=0;
 for(const o of orders){const d=day(o.createdAt),refund=(o.refunds||[]).reduce((n,r)=>n+cents(r.amount),0),net=cents(o.total)-refund;value+=net;refunds+=refund;const r=daily.get(d)||{date:d,orders:0,value:0,newCustomers:0};r.orders++;r.value+=net;daily.set(d,r);
 const key=customerKey(o);if(!key)unknownCustomers++;else if(first.get(key)===o){const ch=channel(o),x=customers.get(ch)||{source:ch,newCustomers:0,firstOrderValue:0};x.newCustomers++;x.firstOrderValue+=net;customers.set(ch,x);r.newCustomers++;}
 for(let n=0;n<(o.items||[]).length;n++){const i=o.items[n],id=String(i.productId??i.id??i.productName),k=id+":"+String(i.variantId||""),p=products.get(k)||{product:i.productName||id,units:0,merchandiseValue:0,knownCost:0,missingCosts:0};const sold=Number.isSafeInteger(i.quantity)?i.quantity:0;
 const received=(o.returns||[]).filter(r=>r.line===n&&r.status==="Received"&&Number.isSafeInteger(r.quantity)&&r.quantity>0).reduce((sum,r)=>sum+r.quantity,0);
 const qty=Math.max(0,sold-received);
 if(!qty)continue;
 p.units+=qty;p.merchandiseValue+=cents(i.unitPrice)*qty;const cost=shop.reportCosts?.[String(o.id)]?.[n];if(Number.isSafeInteger(cost)&&cost>=0)p.knownCost+=Math.round(cost*qty/sold);else p.missingCosts++;products.set(k,p);}
 }
 const carts=(shop.abandonedCheckouts||[]).filter(c=>within(day(c.firstObservedAt||c.updatedAt))),orderByRequest=new Map(all.filter(o=>o.requestId).map(o=>[o.requestId,o]));let recovered=0,abandoned=0,pending=0,knownValue=0,unknownValue=0;for(const c of carts){if(orderByRequest.has(c.id)){recovered++;continue;}if(now-Date.parse(c.updatedAt)<1800000){pending++;continue;}abandoned++;if(Number.isSafeInteger(c.valueMinor))knownValue+=c.valueMinor;else unknownValue++;}
 return {orders:orders.length,netOrderValue:value,refunds,aov:orders.length?Math.round(value/orders.length):null,unknownCustomers,products:[...products.values()].map(p=>({...p,marginBeforeOrderDiscounts:p.missingCosts?null:p.merchandiseValue-p.knownCost})).sort((a,b)=>b.units-a.units||b.merchandiseValue-a.merchandiseValue||a.product.localeCompare(b.product)),acquisition:[...customers.values()],daily:[...daily.values()].sort((a,b)=>a.date.localeCompare(b.date)).map(r=>({...r,aov:r.orders?Math.round(r.value/r.orders):null})),carts:{tracked:carts.length,recovered,abandoned,pending,knownValue,unknownValue,recoveryRate:recovered+abandoned?recovered/(recovered+abandoned):null}};
}
