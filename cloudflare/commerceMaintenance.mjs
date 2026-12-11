import {fraudHeld} from "../checkout-service/fraudRisk.mjs";
// Bounded, round-robin maintenance. Never submit a payment or retry ambiguous money movement.
export function nextMaintenanceStore(stores,lastId){
 const eligible=stores.filter(s=>Number.isSafeInteger(s.id)&&s.status==="Active"&&(!s.expiresAt||Date.parse(s.expiresAt)>Date.now())).sort((a,b)=>a.id-b.id);
 return eligible.find(s=>s.id>lastId)||eligible[0]||null;
}
export function pendingPaymentChecks(shop,now=Date.now()){
 return (shop.sandboxPayments||[]).filter(p=>p.status==="pending"&&p.transactionId&&now-Date.parse(p.createdAt)<30*86400000&&(!p.lastAutoCheckAt||now-Date.parse(p.lastAutoCheckAt)>=10*60000)).sort((a,b)=>String(a.lastAutoCheckAt||"").localeCompare(String(b.lastAutoCheckAt||""))).slice(0,2);
}
export function courierTrackingChecks(shop,now=Date.now()){
 return (shop.orders||[]).filter(o=>((o.courier==="PostEx"&&shop.autoPostExTracking&&shop.postExSecret)||(["dhl","dhl express"].includes(String(o.courier||"").toLowerCase())&&shop.dhlTracking?.enabled&&shop.dhlTracking.vault)||(["fedex","ups"].includes(String(o.courier||"").toLowerCase())&&shop.courierTracking?.[String(o.courier).toLowerCase()]?.enabled)||String(o.courier||"").toLowerCase()==="aramex"&&shop.aramexTracking?.enabled&&shop.aramexTracking.vault)&&o.booking==="Booked"&&o.tracking&&!["Cancelled","Delivered"].includes(o.status)&&(!o.courierCheckedAt||now-Date.parse(o.courierCheckedAt)>=60*60000)).sort((a,b)=>String(a.courierCheckedAt||"").localeCompare(String(b.courierCheckedAt||""))).slice(0,1);
}
export function eligibleAutoBooking(shop,o){
 if(fraudHeld(o))return false;
 return !!(shop.autoPostEx&&shop.postExSecret&&o?.courier==="PostEx"&&o.booking==="Unbooked"&&o.fulfillment!=="pickup"&&(!o.country||o.country==="PK")&&!["Cancelled","Delivered","Shipped"].includes(o.status)&&!o.gatewayPayment?.environment&&(o.isCod||o.paymentVerified));
}
export function recoveryEligible(shop,job,cfg,now=Date.now()){
 const record=shop?.abandonedCheckouts?.find(x=>x.id===job.reference);
 return !!(cfg.recovery&&record?.smsConsent&&now-Date.parse(record.updatedAt)>=cfg.delay*60000&&now-Date.parse(record.updatedAt)<30*86400000&&!shop.orders.some(o=>o.requestId===job.reference)&&!shop.sandboxPayments?.some(p=>p.id===job.reference&&["creating","pending","paid","review"].includes(p.status)));
}

// Fixed rotation across configured channel job classes. Use a durable per-store
// cursor; a clock-based modulo can starve stores that share the same cadence.
export function nextChannelMaintenance(shop,previous=""){
 const tasks=[
 ["amazonOrders",!!shop.amazonAutoOrders?.enabled],
 ["otherOrders",Object.values(shop.otherOrderSync||{}).some(x=>x.enabled)],
 ["details",Object.values(shop.otherOrderSync||{}).some(x=>x.enabled)],
 ["amazonWrites",!!(shop.amazonWrites?.some(j=>j.status==="Queued")||shop.channelReconciliation?.some(r=>r.amazonDecrease?.enabled))],
 ["tiktokWrites",!!(shop.tiktokWrites?.some(j=>j.status==="Queued")||shop.channelReconciliation?.some(r=>r.tiktokDecrease?.enabled))],
 ["nativeBilling",!!(shop.nativeBilling?.safepay||shop.nativeBilling?.postex)],
 ["billingRead",!!shop.billingFeeds?.accounts?.some(a=>a.enabled)],
 ["bankRead",!!shop.bankIntegration?.accounts?.some(a=>a.enabled)],
 ["courierFulfillment",!!shop.courierFulfillment?.some(r=>r.status==="Waiting")],
 ["supplierApi",!!shop.supplierProcurement?.orders?.some(o=>o.status==="API queued")],
 ["replenishment",!!shop.supplierProcurement?.rules?.some(r=>r.enabled)],
 ["darazWrites",!!(shop.darazPacking?.enabled||shop.darazJobs?.some(j=>j.status==="Queued")||shop.channelReconciliation?.some(r=>r.darazStock?.enabled))],
 ["ebayWrites",!!shop.ebaySandboxWrites?.some(j=>j.status==="Queued")],
 ["googleCatalog",!!shop.googleCatalogSync?.enabled],
 ["observations",!!shop.channelReconciliation?.some(r=>r.autoCheck)],
 ["finance",Object.values(shop.channelFinanceSync||{}).some(x=>x.enabled)],["listingCreate",!!shop.channelListingCreates?.some(x=>x.status==="Queued")],["pricePolicy",!!shop.channelPricePolicies?.some(x=>x.enabled)],["metaCatalog",!!shop.metaCatalogSync?.enabled],["ebayStock",!!shop.ebayStockPolicies?.some(x=>x.enabled)],["ebayPayout",!!shop.ebayPayoutReconciliation?.enabled],["accountPayout",Object.values(shop.accountPayoutPolicies||{}).some(x=>x.enabled)],["accountEnumeration",Object.values(shop.accountPayoutPolicies||{}).some(x=>x.enabled)]];
 const start=tasks.findIndex(([id])=>id===previous);for(let i=1;i<=tasks.length;i++){const [id,enabled]=tasks[(start+i)%tasks.length];if(enabled)return id;}return "";
}
