// Bounded, round-robin maintenance. Never submit a payment or retry ambiguous money movement.
export function nextMaintenanceStore(stores,lastId){
 const eligible=stores.filter(s=>Number.isSafeInteger(s.id)&&s.status==="Active"&&(!s.expiresAt||Date.parse(s.expiresAt)>Date.now())).sort((a,b)=>a.id-b.id);
 return eligible.find(s=>s.id>lastId)||eligible[0]||null;
}
export function pendingPaymentChecks(shop,now=Date.now()){
 return (shop.sandboxPayments||[]).filter(p=>p.status==="pending"&&p.transactionId&&now-Date.parse(p.createdAt)<30*86400000&&(!p.lastAutoCheckAt||now-Date.parse(p.lastAutoCheckAt)>=10*60000)).sort((a,b)=>String(a.lastAutoCheckAt||"").localeCompare(String(b.lastAutoCheckAt||""))).slice(0,2);
}
export function courierTrackingChecks(shop,now=Date.now()){
 return (shop.orders||[]).filter(o=>((o.courier==="PostEx"&&shop.autoPostExTracking&&shop.postExSecret)||(["dhl","dhl express"].includes(String(o.courier||"").toLowerCase())&&shop.dhlTracking?.enabled&&shop.dhlTracking.vault))&&o.booking==="Booked"&&o.tracking&&!["Cancelled","Delivered"].includes(o.status)&&(!o.courierCheckedAt||now-Date.parse(o.courierCheckedAt)>=60*60000)).sort((a,b)=>String(a.courierCheckedAt||"").localeCompare(String(b.courierCheckedAt||""))).slice(0,1);
}
export function eligibleAutoBooking(shop,o){
 return !!(shop.autoPostEx&&shop.postExSecret&&o?.courier==="PostEx"&&o.booking==="Unbooked"&&o.fulfillment!=="pickup"&&(!o.country||o.country==="PK")&&!["Cancelled","Delivered","Shipped"].includes(o.status)&&!o.gatewayPayment?.environment&&(o.isCod||o.paymentVerified));
}
export function recoveryEligible(shop,job,cfg,now=Date.now()){
 const record=shop?.abandonedCheckouts?.find(x=>x.id===job.reference);
 return !!(cfg.recovery&&record?.smsConsent&&now-Date.parse(record.updatedAt)>=cfg.delay*60000&&now-Date.parse(record.updatedAt)<30*86400000&&!shop.orders.some(o=>o.requestId===job.reference)&&!shop.sandboxPayments?.some(p=>p.id===job.reference&&["creating","pending","paid","review"].includes(p.status)));
}
