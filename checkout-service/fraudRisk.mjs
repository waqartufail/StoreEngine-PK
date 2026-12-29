// Deterministic merchant-configured risk screening. A score is not proof of fraud.
const fail=(m,status=409)=>{throw Object.assign(Error(m),{status});};
const defaults={enabled:false,mode:"hold",threshold:50,highValue:25000,quantity:20,velocity:3,windowHours:24,cancelCount:2,newCod:true,blockPhones:[],denyBlocked:false,revision:0};
export const riskPolicy=s=>({...defaults,...s.fraudPolicy});
export const normalizeRiskPhone=v=>{let n=String(v||"").replace(/[^0-9]/g,"").replace(/^0092/,"92");if(/^03\d{9}$/.test(n))n="92"+n.slice(1);return n;};
const ref=v=>String(v||"").trim().toLowerCase().replace(/\s+/g,"");
export function saveRiskPolicy(s,b){
 const old=riskPolicy(s);if(b.revision!==old.revision)fail("Fraud settings changed. Refresh.");
 if(typeof b.enabled!=="boolean"||!["monitor","hold"].includes(b.mode)||typeof b.newCod!=="boolean"||typeof b.denyBlocked!=="boolean"||!Array.isArray(b.blockPhones)||b.blockPhones.length>200)fail("Check fraud settings.",400);
 const ranges={threshold:[10,100],highValue:[1,100000000],quantity:[1,10000],velocity:[2,100],windowHours:[1,168],cancelCount:[1,100]};
 for(const [k,[lo,hi]] of Object.entries(ranges))if(!Number.isSafeInteger(b[k])||b[k]<lo||b[k]>hi)fail("Invalid "+k+".",400);
 const phones=b.blockPhones.map(normalizeRiskPhone);if(phones.some(p=>!/^\d{7,15}$/.test(p))||new Set(phones).size!==phones.length)fail("Enter unique valid blocked phone numbers.",400);
 s.fraudPolicy={enabled:b.enabled,mode:b.mode,newCod:b.newCod,denyBlocked:b.denyBlocked,blockPhones:phones,revision:old.revision+1,...Object.fromEntries(Object.keys(ranges).map(k=>[k,b[k]]))};return riskPolicy(s);
}
export function rejectBlockedCheckout(s,input){
 const p=riskPolicy(s);if(p.enabled&&p.denyBlocked&&p.blockPhones.includes(normalizeRiskPhone(input.phone)))fail("This order cannot be accepted online. Contact the store.",409);
}
export function assessOrderRisk(s,o,now=Date.now()){
 const p=riskPolicy(s);if(!p.enabled)return null;
 const phone=normalizeRiskPhone(o.phone),history=(s.orders||[]).filter(x=>x.id!==o.id&&x.requestId!==o.requestId),same=history.filter(x=>(phone.length>=7&&normalizeRiskPhone(x.phone)===phone)||(o.customerUid&&x.customerUid===o.customerUid)),recent=same.filter(x=>Date.parse(x.createdAt)>=now-p.windowHours*3600000&&Date.parse(x.createdAt)<=now),signals=[];
 const add=(id,label,points)=>signals.push({id,label,points});
 if(phone.length>=7&&p.blockPhones.includes(phone))add("blocked","Merchant blocklist match",100);
 if(o.total>=p.highValue)add("value","High order value",30);
 if((o.items||[]).reduce((n,i)=>n+Number(i.quantity||0),0)>=p.quantity)add("quantity","Large quantity",20);
 if(recent.length+1>=p.velocity)add("velocity","Repeated orders within configured time window",35);
 if(same.filter(x=>x.status==="Cancelled").length>=p.cancelCount)add("cancellations","Prior cancelled orders",35);
 if(p.newCod&&o.isCod&&!same.some(x=>x.status==="Delivered"))add("new-cod","No prior delivered order for COD contact",20);
 const reference=ref(o.paymentReference);
 if(!o.isCod&&reference&&reference!=="sandboxverificationpending"&&history.some(x=>!x.isCod&&x.paymentMethod===o.paymentMethod&&ref(x.paymentReference)===reference))add("duplicate-reference","Payment reference already used",65);
 const score=Math.min(100,signals.reduce((n,x)=>n+x.points,0)),high=score>=p.threshold,held=signals.some(x=>x.id==="blocked")||high&&p.mode==="hold";
 return {revision:1,policyRevision:p.revision,score,level:high?"High":score>=25?"Medium":"Low",status:held?"Held":high?"Flagged":"Clear",signals,assessedAt:new Date(now).toISOString(),history:[]};
}
export const fraudHeld=o=>["Held","Rejected"].includes(o?.fraudRisk?.status);
export function requireFraudRelease(o){if(fraudHeld(o))fail("Order is on fraud review hold. Primary Admin must review before fulfillment.");}
export function rescreenOrder(s,o,now=Date.now()){
 const prior=o.fraudRisk,next=assessOrderRisk(s,o,now);if(!next){if(prior&&["Held","Rejected","Approved"].includes(prior.status)){o.fraudRisk={...prior,revision:prior.revision+1,status:"Held",history:[...(prior.history||[]),{action:"Order edited; review required",at:new Date(now).toISOString()}].slice(-50)};}return;}
 o.fraudRisk={...next,revision:(prior?.revision||0)+1,status:prior&&["Held","Rejected","Approved"].includes(prior.status)?"Held":next.status,history:[...(prior?.history||[]),{action:"Order reassessed after edit",at:new Date(now).toISOString()}].slice(-50)};
}
export function reviewRisk(s,b,actor,now=Date.now()){
 const o=s.orders.find(x=>x.id===b.orderId),r=o?.fraudRisk;
 if(!r||r.revision!==b.revision||o.status==="Cancelled"||!["Pending","Confirmed","Processing"].includes(o.status)||!["Unbooked","Not required"].includes(o.booking)||o.digitalFulfilled)fail("Order unavailable or changed; review fulfillment state.");
 if(!["Approve","Reject","Hold"].includes(b.action)||typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>500||b.confirm!==true)fail("Confirm a review decision and enter a reason.",400);
 const status={Approve:"Approved",Reject:"Rejected",Hold:"Held"}[b.action];
 o.fraudRisk={...r,status,revision:r.revision+1,history:[...(r.history||[]),{action:b.action,reason:b.reason.trim(),actor,at:new Date(now).toISOString()}].slice(-50)};
 return {orderId:o.id,risk:o.fraudRisk};
}
export function fraudView(s,q){
 const page=Number(q.get("page")||1),filter=q.get("status")||"All";if(!Number.isSafeInteger(page)||page<1||!["All","Held","Rejected","Flagged","Approved","Clear"].includes(filter))fail("Invalid filter.",400);
 const rows=(s.orders||[]).filter(o=>o.fraudRisk),counts={};for(const o of rows)counts[o.fraudRisk.status]=(counts[o.fraudRisk.status]||0)+1;
 const filtered=rows.filter(o=>filter==="All"||o.fraudRisk.status===filter);
 return {policy:riskPolicy(s),counts,total:filtered.length,page,rows:filtered.slice((page-1)*50,page*50).map(o=>({id:o.id,orderNumber:o.orderNumber,createdAt:o.createdAt,total:o.total,customerName:o.customerName,phone:o.phone,paymentVerified:o.paymentVerified,isCod:o.isCod,status:o.status,booking:o.booking,risk:o.fraudRisk,canReview:o.status!=="Cancelled"&&["Pending","Confirmed","Processing"].includes(o.status)&&["Unbooked","Not required"].includes(o.booking)&&!o.digitalFulfilled}))};
}
