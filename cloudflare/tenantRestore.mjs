// Only explicitly reviewed non-operational report tables can be written by recovery.
// Insert missing records only; never replace newer observations, security or provider ledgers.
import {dependentRecordIssues,inventoryConsistencyIssues,reconcileDerivedInventory} from "./recoveryIntegrity.mjs";
import {restorableTenantTables,preservedTenantTables,derivedTenantTables} from "./tenantTableSchemas.mjs";
const allowed=new Set(["acquisition_spend","report_carts","accounting_audit","report_recovery_acceptance","ad_spend_daily","ad_spend_campaign","ad_spend_snapshots","ad_spend_history","search_daily","marketing_jobs","design_schedule","marketing_rules","gsc_keywords","marketplace_oauth_revocation_history"]);
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const openStates=new Set(["Pending","Confirmed","Processing"]);
const digitalOnly=o=>Array.isArray(o.items)&&o.items.length>0&&o.items.every(i=>i.productType==="digital");
const unbooked=o=>o.booking==="Unbooked"||o.booking==="Not required"&&(o.fulfillment==="pickup"||digitalOnly(o));
const validDigital=o=>!o.digitalFulfilled||o.paymentVerified===true&&o.isCod===false&&o.status!=="Cancelled"&&o.items?.some(i=>i.productType==="digital")&&Number.isFinite(Date.parse(o.digitalFulfilledAt));
const minor=x=>{const n=Math.round(x*100);if(typeof x!=="number"||!Number.isSafeInteger(n)||n<0||Math.abs(x-n/100)>1e-8)fail("Invalid order amount.");return n;};
const manualPayment=o=>o.isCod===false&&!o.gatewayPayment&&!o.giftCardId&&typeof o.paymentReference==="string"&&o.paymentReference.trim().length>0&&o.paymentReference.length<=120&&typeof o.paymentMethod==="string"&&o.paymentMethod.trim().length>0;
function eligible(o,financial=false){return (o.isCod===true&&!o.paymentReference||financial&&manualPayment(o))&&!o.paymentVerified&&!o.gatewayPayment&&!o.tracking&&unbooked(o)&&openStates.has(o.status)&&!o.inventoryRestoredAt&&!o.digitalFulfilled&&!o.refunds?.length&&!o.gatewayRefundAttempts?.length&&!o.returns?.length&&(financial||!complexFinancial(o));}
export function validateAmount(o){if(!Array.isArray(o.items)||!o.items.length)fail("Order lines missing.");let subtotal=0;for(const i of o.items){if(!Number.isSafeInteger(i.quantity)||i.quantity<1)fail("Invalid order quantity.");subtotal+=minor(i.unitPrice)*i.quantity;}const discounts=minor(o.couponDiscount??0)+minor(o.newsletterDiscount??0)+minor(o.loyaltyDiscount??0);if(!Number.isSafeInteger(subtotal)||discounts>subtotal||subtotal!==minor(o.subtotal)||minor(o.total)!==subtotal-discounts+minor(o.shipping)+minor(o.tax??0))fail("Order amount reconciliation failed.");}
function stockProjection(p){return {stock:p.stock,warehouseStock:p.warehouseStock,variants:(p.variants||[]).map(v=>({id:v.id,stock:v.stock,warehouseStock:v.warehouseStock})),inventoryHistory:p.inventoryHistory};}
function validAllocation(row){const values=Object.values(row.warehouseStock||{main:row.stock});return Number.isSafeInteger(row.stock)&&row.stock>=0&&values.every(x=>Number.isSafeInteger(x)&&x>=0)&&values.reduce((a,b)=>a+b,0)===row.stock;}
function recoveryLines(o,products){
 const lines=[];const seen=new Set();
 for(const item of o.items||[]){
 const id=item.productId??item.id,p=products.find(x=>x.id===id);
 if(!p||!Number.isSafeInteger(item.quantity)||item.quantity<1||((item.productType==="digital")!==(p.productType==="digital"))||p.productType==="digital"&&(o.isCod!==false||o.paymentVerified!==true))fail("Invalid order item or digital payment evidence.");
 const key=JSON.stringify([id,item.variantId||null]);if(seen.has(key))fail("Duplicate order line.");seen.add(key);
 if(item.bundleComponents){
 if(p.productType!=="bundle"||item.variantId||!Array.isArray(p.bundleItems)||!Array.isArray(item.bundleComponents)||!item.bundleComponents.length)fail("Invalid bundle evidence.");
 const expected=new Map();for(const c of p.bundleItems){if(expected.has(c.productId)||!Number.isSafeInteger(c.quantity)||c.quantity<1)fail("Invalid bundle definition.");expected.set(c.productId,c.quantity*item.quantity);}
 if(expected.size!==item.bundleComponents.length)fail("Bundle components differ.");
 for(const c of item.bundleComponents){if(expected.get(c.productId)!==c.quantity)fail("Bundle quantity differs.");expected.delete(c.productId);lines.push({...c,variantId:null,reason:"Bundle sale"});}
 }else{if(p.productType==="bundle")fail("Bundle component evidence missing.");lines.push({productId:id,variantId:item.variantId||null,quantity:item.quantity,warehouses:item.warehouses,reason:"Sale"});}
 }
 if(!lines.length)fail("Inventory evidence missing.");return lines;
}
function evidenceLines(o,currentProducts,archivedProducts){
 if(typeof o.requestId!=="string"||!o.requestId)fail("Inventory evidence missing.");
 const lines=recoveryLines(o,currentProducts);if(stable(lines)!==stable(recoveryLines(o,archivedProducts)))fail("Bundle definition changed.");
 const used=new Map(),positions=new Set();
 for(const l of lines){
 const p=currentProducts.find(x=>x.id===l.productId),a=archivedProducts.find(x=>x.id===l.productId);
 if(!p||!a||p.productType==="bundle"||p.productType!==a.productType||stable(stockProjection(p))!==stable(stockProjection(a)))fail("Current and archived inventory evidence differs.");
 const variants=p.variants||[],v=l.variantId?variants.find(x=>x.id===l.variantId):null;
 if(l.variantId&&!v||!l.variantId&&variants.length||l.reason==="Bundle sale"&&variants.length)fail("Variant identity differs.");
 if(!Number.isSafeInteger(p.stock)||p.stock<0||variants.length&&(new Set(variants.map(x=>x.id)).size!==variants.length||variants.some(x=>!validAllocation(x))||variants.reduce((n,x)=>n+x.stock,0)!==p.stock)||!variants.length&&!validAllocation(p))fail("Invalid variant or warehouse inventory.");
 const row=v||p,alloc=row.warehouseStock||{main:row.stock};
 if(!Array.isArray(l.warehouses)||!l.warehouses.length||new Set(l.warehouses.map(x=>x.warehouseId)).size!==l.warehouses.length||l.warehouses.some(x=>typeof x.warehouseId!=="string"||!Number.isSafeInteger(x.quantity)||x.quantity<1||!Object.hasOwn(alloc,x.warehouseId))||l.warehouses.reduce((n,x)=>n+x.quantity,0)!==l.quantity)fail("Warehouse allocation evidence missing.");
 const ref=o.requestId+(v?" / "+v.label:""),h=p.inventoryHistory||[];
 const matches=h.map((x,j)=>({x,j})).filter(({x,j})=>x.reference===ref&&x.reason===l.reason&&x.delta===-l.quantity&&x.before-x.after===l.quantity&&!positions.has(p.id+":"+j));
 if(matches.length!==1)fail("Unique prior stock deduction not proven.");
 positions.add(p.id+":"+matches[0].j);
 const k=JSON.stringify([p.id,l.variantId]),prior=used.get(k)||{productId:p.id,variantId:l.variantId,quantity:0,lastSale:-1,label:v?.label};
 prior.quantity+=l.quantity;prior.lastSale=Math.max(prior.lastSale,matches[0].j);used.set(k,prior);
 }
 return [...used.values()];
}
export function reconcileOrderInventory(o,currentProducts,archivedProducts){evidenceLines(o,currentProducts,archivedProducts);return true;}
export function recoveryInventoryBaseline(current,candidate){
 const repaired=reconcileDerivedInventory(candidate,current,{deriveBundles:false,requireHistoryForAllocation:true}).store,live=new Map(repaired.products.map(p=>[p.id,p])),byOrder=new Set(candidate.orders.map(o=>o.id));
 if(current.orders.some(o=>!byOrder.has(o.id)))fail("Additional live orders require reconciliation.");
 return candidate.products.map(p=>{const old=live.get(p.id);return !old||continuousRecoveryStock(p,old)?p:old;});
}
const terminalStates=new Set(["Shipped","Delivered","Cancelled"]);
const normalizedStatus=x=>String(x||"").trim().toLowerCase().replace(/[_-]+/g," ").replace(/\s+/g," ");
const shipmentStates={Shipped:new Set(["shipped","in transit","out for delivery","dispatched","picked up","transit"]),Delivered:new Set(["delivered"])};
export function verifiedRefundLedger(o,full=false){
 const refunds=o.refunds||[],attempts=o.gatewayRefundAttempts||[];
 if(!Array.isArray(refunds)||!Array.isArray(attempts)||refunds.length!==attempts.length||new Set(refunds.map(r=>r.id)).size!==refunds.length||new Set(attempts.map(r=>r.id)).size!==attempts.length)return false;
 let total=0;for(const r of refunds){const a=attempts.find(x=>x.id===r.id);if(!r.id||r.providerVerified!==true||!a||a.status!=="Verified"||a.amount!==minor(r.amount)||a.prior!==total||a.amount<=0)return false;total+=a.amount;}
 return total<=minor(o.total)&&(!full||total===minor(o.total));
}
function recordedRefundLedger(o){
 if(o.gatewayPayment||o.giftCardId)return false;
 const rows=o.refunds||[];if(!Array.isArray(rows)||!validList(rows,"id")||!validList(rows,"reference")||o.gatewayRefundAttempts?.length)return false;
 if(rows.length&&o.isCod!==true&&(!o.paymentVerified||!manualPayment(o)))return false;
 try{let total=0;for(const r of rows){if(r.status!=="Recorded"||r.providerVerified===true||typeof r.id!=="string"||!r.id.trim()||typeof r.reference!=="string"||!r.reference.trim()||r.reference.length>120||!Number.isFinite(Date.parse(r.createdAt))||!r.reason||minor(r.amount)<=0)return false;total+=minor(r.amount);}return total<=minor(o.total);}catch{return false;}
}
function uncomplicatedTerminal(o,financial=false){return validDigital(o)&&(verifiedRefundLedger(o)||financial&&recordedRefundLedger(o))&&(financial||!complexFinancial(o));}
// Never replay money movement or rewards. A recovered order can refer to a financial
// transaction only when the authenticated archive and current financial state support it.
const complexFinancial=o=>!!(manualPayment(o)||!o.gatewayPayment&&o.refunds?.length||o.giftCardId||o.giftCardAmount||o.loyaltyPoints||o.loyaltyDiscount||o.couponCode||o.couponDiscount||o.newsletterDiscount||o.affiliateCode||o.customerUid);
const validList=(rows,key)=>Array.isArray(rows)&&rows.every(r=>r&&r[key]!=null)&&new Set(rows.map(r=>r[key])).size===rows.length;
function exactLedger(shop,archive,key,uid,points){
 const a=archive.growth?.ledger||[],b=shop.growth?.ledger||[];
 if(!validList(a,"key")||!validList(b,"key"))fail("Invalid rewards ledger.");
 const old=a.find(r=>r.key===key),live=b.find(r=>r.key===key);
 if(!old||!live||stable(old)!==stable(live)||old.uid!==uid||old.points!==points)fail("Matching recorded reward movement required.");
}
function cardEvidence(current,archive,candidate,o){
 if(!o.giftCardId||o.isCod!==false||o.paymentVerified!==true||o.gatewayPayment||o.paymentReference||o.paymentMethod!=="Gift card"||minor(o.giftCardAmount)!==minor(o.total)||o.refunds?.length||o.gatewayRefundAttempts?.length)fail("Invalid gift card transaction evidence.");
 const live=current.giftCards||[],old=archive.giftCards||[];
 if(!validList(live,"id")||!validList(old,"id"))fail("Duplicate gift card identity.");
 const a=old.find(x=>x.id===o.giftCardId),b=live.find(x=>x.id===o.giftCardId);
 if(!a||!b||!a.code||a.code!==b.code||minor(a.value)!==minor(b.value)||a.createdAt!==b.createdAt)fail("Original gift card identity unavailable.");
 const balance=(orders,card)=>{let spent=0;for(const r of orders.filter(r=>r.giftCardId===card.id)){
 if(r.isCod!==false||r.paymentVerified!==true||r.paymentMethod!=="Gift card"||minor(r.giftCardAmount)!==minor(r.total)||r.gatewayPayment||r.refunds?.length)fail("Gift card ledger contains an invalid order.");
 if(r.status==="Cancelled"){if(!Number.isFinite(Date.parse(r.giftCardRestoredAt))||!r.inventoryRestoredAt)fail("Gift card cancellation evidence incomplete.");}else{if(r.giftCardRestoredAt)fail("Unexpected gift card restoration.");spent+=minor(r.giftCardAmount);}
 }return minor(card.value)-spent;};
 if(balance(archive.orders,a)!==minor(a.balance)||balance(candidate.orders,b)!==minor(b.balance))fail("Gift card balance does not reconcile against retained orders.");
}
export function verifyRecoveryFinancialOrders(current,archive,candidate){
 const verified=new Set();
 for(const o of candidate.orders){const prev=current.orders.find(x=>x.id===o.id);if(stable(prev)===stable(o)||!complexFinancial(o))continue;
 validateAmount(o);
 if(manualPayment(o)){
 // A recorded manual payment is not a provider-verified capture. The archived
 // merchant verification and unique external reference are restored as recorded.
 const method=archive.config?.payments?.find(p=>p.name===o.paymentMethod&&p.kind!=="cod");if(!method)fail("Original manual payment method missing.");
 if(candidate.orders.filter(x=>!x.gatewayPayment&&x.isCod===false&&x.paymentMethod===o.paymentMethod&&x.paymentReference===o.paymentReference).length!==1)fail("Duplicate manual payment reference.");
 if((current.sandboxPayments||[]).some(p=>p.orderId===o.id||p.transactionId===o.paymentReference))fail("Manual payment conflicts with gateway session.");
 if(prev?.paymentVerified&&!o.paymentVerified)fail("Manual payment verification cannot be rolled back.");
 }
 if(!o.gatewayPayment&&o.refunds?.length&&!recordedRefundLedger(o))fail("Recorded manual refund ledger invalid.");
 if(o.customerUid){const live=current.customerAccounts||[],old=archive.customerAccounts||[];if(!validList(live,"uid")||!validList(old,"uid")||!live.some(x=>x.uid===o.customerUid)||!old.some(x=>x.uid===o.customerUid))fail("Verified customer identity unavailable.");}
 if(o.giftCardId||o.giftCardAmount)cardEvidence(current,archive,candidate,o);
 if(o.loyaltyPoints||o.loyaltyDiscount){if(!Number.isSafeInteger(o.loyaltyPoints)||o.loyaltyPoints<=0||!o.customerUid||minor(o.loyaltyDiscount)<=0)fail("Invalid loyalty redemption.");exactLedger(current,archive,"redeem:"+o.id,o.customerUid,-o.loyaltyPoints);if(o.status==="Cancelled")exactLedger(current,archive,"restore:"+o.id,o.customerUid,o.loyaltyPoints);}
 if(o.affiliateCode){const a=archive.growth?.affiliates||[],b=current.growth?.affiliates||[],ac=archive.growth?.commissions||[],bc=current.growth?.commissions||[];if(!validList(a,"code")||!validList(b,"code")||!validList(ac,"orderId")||!validList(bc,"orderId"))fail("Invalid affiliate ledger.");const old=a.find(r=>r.code===o.affiliateCode),live=b.find(r=>r.code===o.affiliateCode),amount=minor(o.affiliateCommission??0);if(!old||!live||old.uid!==live.uid||live.uid===o.customerUid||amount>minor(o.subtotal))fail("Affiliate identity or amount differs.");const c=ac.find(r=>r.orderId===o.id),d=bc.find(r=>r.orderId===o.id);if(c||d){if(!c||!d||stable(c)!==stable(d)||c.code!==o.affiliateCode||minor(c.amount)!==amount||!["Pending","Approved","Rejected","Paid"].includes(c.status)||c.testPayout?.status==="Sending"||c.status==="Paid"&&(!c.reference||!Number.isFinite(Date.parse(c.paidAt))))fail("Affiliate commission evidence differs.");}else if(amount>0&&["Delivered","Cancelled"].includes(o.status))fail("Terminal affiliate commission needs existing ledger evidence.");}
 if(o.couponDiscount&&!o.couponCode)fail("Coupon identity missing.");
 if(o.couponCode&&!(archive.config?.coupons||[]).some(c=>c.code===o.couponCode))fail("Archived coupon identity missing.");
 if(o.newsletterDiscount){const a=archive.subscribers||[],b=current.subscribers||[];const matches=rows=>rows.filter(x=>x.used===true&&x.usedByOrder===o.id&&x.usedDiscount===o.newsletterDiscount&&typeof x.code==="string"&&x.code);if(!Array.isArray(a)||!Array.isArray(b)||matches(a).length!==1||matches(b).length!==1||matches(a)[0].code!==matches(b)[0].code)fail("Order-specific newsletter redemption evidence unavailable.");}
 verified.add(o.id);
 }return verified;
}
export function verifyReturnInventory(o,liveProducts,archiveProducts){
 const returns=o.returns||[];if(!returns.length)return true;if(!validList(returns,"id")||o.status==="Cancelled"||!["Shipped","Delivered"].includes(o.status))fail("Invalid return state.");
 const sale=evidenceLines(o,liveProducts,archiveProducts),qty=new Map(),expected=new Map();
 for(const r of returns){const item=o.items?.[r.line];if(!item||!Number.isSafeInteger(r.line)||!Number.isSafeInteger(r.quantity)||r.quantity<1||!["Requested","Approved","Rejected","Received"].includes(r.status)||!Number.isFinite(Date.parse(r.createdAt))||r.productName!==item.productName||r.status==="Received"&&typeof r.restocked!=="boolean"||r.status!=="Received"&&r.restocked!==undefined)fail("Invalid return record.");
 if(r.status!=="Rejected"){qty.set(r.line,(qty.get(r.line)||0)+r.quantity);if(qty.get(r.line)>item.quantity)fail("Return quantity exceeds sold quantity.");}
 const parts=item.bundleComponents?item.bundleComponents.map(c=>({productId:c.productId,variantId:null,quantity:c.quantity/item.quantity*r.quantity})):[{productId:item.productId??item.id,variantId:item.variantId||null,quantity:r.quantity}];
 for(const part of parts){const k=JSON.stringify([part.productId,part.variantId]),prior=sale.find(l=>JSON.stringify([l.productId,l.variantId])===k);if(!prior||!Number.isSafeInteger(part.quantity)||part.quantity<=0)fail("Return item evidence invalid.");const ref=String(o.id)+"/"+r.id,p=liveProducts.find(p=>p.id===part.productId),h=p.inventoryHistory||[],entries=h.map((x,j)=>({x,j})).filter(({x})=>x.reason==="Return"&&x.reference===ref);const key=part.productId+":"+ref;
 if(r.status==="Received"&&r.restocked){if(expected.has(key)||entries.length!==1||entries[0].j<=prior.lastSale||entries[0].x.delta!==part.quantity||entries[0].x.after-entries[0].x.before!==part.quantity)fail("Unique prior return stock movement not proven.");expected.set(key,true);}else if(entries.length)fail("Unexpected return stock movement.");
 }
 }return true;
}
function returnProgress(live,next){
 const before=live.returns||[],after=next.returns||[];if(!validList(before,"id")||!validList(after,"id"))return false;
 const transitions={Requested:["Requested","Approved","Rejected","Received"],Approved:["Approved","Received","Rejected"],Received:["Received"],Rejected:["Rejected"]};
 return before.every(r=>{const n=after.find(x=>x.id===r.id);if(!n||!transitions[r.status]?.includes(n.status))return false;const {status,updatedAt,restocked,...a}=r,{status:ns,updatedAt:nu,restocked:nr,...b}=n;return stable(a)===stable(b)&&(r.status!=="Received"||restocked===nr);});
}

export function verifyCancellationInventory(o,currentProducts,archivedProducts){
 const lines=evidenceLines(o,currentProducts,archivedProducts);
 if(!Number.isFinite(Date.parse(o.inventoryRestoredAt))||!Array.isArray(o.inventoryRestored)||o.inventoryRestored.length!==lines.length||!Array.isArray(o.inventoryRestoreMissing)||o.inventoryRestoreMissing.length)fail("Complete cancellation stock return evidence required.");
 for(const l of lines){const p=currentProducts.find(x=>x.id===l.productId),ref=String(o.id)+(l.variantId?" / "+l.label:"");
 const rows=o.inventoryRestored.filter(x=>x.productId===l.productId&&x.quantity===l.quantity&&(x.variantId||null)===l.variantId);
 const returns=(p.inventoryHistory||[]).map((x,j)=>({x,j})).filter(({x})=>x.reason==="Cancellation"&&x.reference===ref);
 if(rows.length!==1||returns.length!==1||returns[0].j<=l.lastSale||returns[0].x.delta!==l.quantity||returns[0].x.after-returns[0].x.before!==l.quantity)fail("Unique prior cancellation stock return not proven.");
 }return true;
}
export async function verifyTerminalOrders(env,current,archived,track,financial=new Set()){
 const candidates=archived.orders.filter(o=>terminalStates.has(o.status)&&stable(current.orders.find(x=>x.id===o.id))!==stable(o));
 // Provider observations are collected durably before publication; no arbitrary two-order cap.
 const verified=new Set();
 for(const o of candidates){
 const live=current.orders.find(x=>x.id===o.id);
 if(!uncomplicatedTerminal(o,financial.has(o.id))||live&&!uncomplicatedTerminal(live,financial.has(o.id)))fail("Terminal order has unresolved financial or fulfillment evidence.");
 // Never downgrade an already delivered or cancelled order.
 if(live&&terminalStates.has(live.status)&&live.status!==o.status&&!(live.status==="Shipped"&&o.status==="Delivered"))fail("Terminal order reversal prohibited.");
 if(live){if(!returnProgress(live,o))fail("Return history cannot be rolled back.");const mutable=new Set(["status","courierStatus","inventoryRestoredAt","inventoryRestored","inventoryRestoreMissing","returns","giftCardRestoredAt"]);for(const k of new Set([...Object.keys(live),...Object.keys(o)]))if(!mutable.has(k)&&stable(live[k])!==stable(o[k]))fail("Terminal order identity or transaction data differs.");}
 validateAmount(o);
 if(o.status==="Cancelled"){
 if(o.returns?.some(r=>r.status!=="Rejected")||(o.isCod===true?(o.paymentVerified||o.gatewayPayment||o.paymentReference||o.refunds?.length):(o.giftCardId?(!financial.has(o.id)||!o.giftCardRestoredAt):(!o.paymentVerified||!o.gatewayPayment||!verifiedRefundLedger(o,true))))||o.tracking||!unbooked(o)||live&&(!openStates.has(live.status)||live.inventoryRestoredAt))fail("Cancellation requires unbooked COD or fully refunded gateway payment and original stock-return proof.");
 verifyCancellationInventory(o,current.products,archived.products);
 }else{
 if((o.fulfillment==="pickup"||digitalOnly(o))&&o.booking==="Not required"&&!o.tracking&&o.status==="Delivered"){if(o.inventoryRestoredAt||o.inventoryRestored?.length||o.isCod===true&&(o.paymentVerified||o.gatewayPayment||o.paymentReference)||o.isCod!==true&&(!o.paymentVerified||!o.gatewayPayment&&!(financial.has(o.id)&&(o.giftCardId||manualPayment(o)))))fail("Pickup transaction evidence incomplete.");reconcileOrderInventory(o,current.products,archived.products);verifyReturnInventory(o,current.products,archived.products);verified.add(o.id);continue;}
 if(o.inventoryRestoredAt||o.inventoryRestored?.length||o.booking!=="Booked"||!o.tracking||!o.courier||!shipmentStates[o.status].has(normalizedStatus(o.courierStatus)))fail("Archived shipment status or identity incomplete.");
 if(o.isCod===true&&(o.paymentVerified||o.gatewayPayment||o.paymentReference)||o.isCod!==true&&(!o.paymentVerified||!o.gatewayPayment&&!(financial.has(o.id)&&(o.giftCardId||manualPayment(o)))))fail("Shipment payment evidence incomplete.");
 const key=x=>String(x.courier||"").trim().toLowerCase().replace(/^dhl express$/,"dhl")+":"+String(x.tracking||"").trim();
 if(archived.orders.filter(x=>x.tracking&&key(x)===key(o)).length!==1||current.orders.some(x=>x.id!==o.id&&x.tracking&&key(x)===key(o)))fail("Duplicate shipment tracking identity.");
 reconcileOrderInventory(o,current.products,archived.products);
 verifyReturnInventory(o,current.products,archived.products);
 const observed=await track(env,current,o);
 if(!shipmentStates[o.status].has(normalizedStatus(observed?.status)))fail("Fresh shipment status does not confirm restored status.");
 }
 verified.add(o.id);
 }
 return verified;
}

export function recoveryOrderChanges(current,archived,currentProducts=[],archivedProducts=[],verifiedPaid=new Set(),verifiedTerminal=new Set(),financial=new Set()){
 const before=new Map(current.map(o=>[o.id,o])),after=new Map(archived.map(o=>[o.id,o]));
 if(before.size!==current.length||after.size!==archived.length||current.some(o=>!after.has(o.id)))fail("Additional live orders require reconciliation; never delete them.");
 const refs=new Set(),numbers=new Set();
 const editable=new Set(["customerName","phone","city","address","subtotal","shipping","tax","total","status"]);
 return archived.map(o=>{
 if(o.requestId){if(refs.has(o.requestId))fail("Duplicate order request identity.");refs.add(o.requestId);}if(o.orderNumber){if(numbers.has(o.orderNumber))fail("Duplicate order number.");numbers.add(o.orderNumber);}
 const live=before.get(o.id);
 if(!live){if(verifiedTerminal.has(o.id)){if(o.isCod!==true&&!verifiedPaid.has(o.id))fail("Terminal payment evidence missing.");return structuredClone(o);}if(!eligible(o,financial.has(o.id))&&!verifiedPaid.has(o.id))fail("Missing order requires payment and shipment reconciliation.");validateAmount(o);reconcileOrderInventory(o,currentProducts,archivedProducts);return structuredClone(o);}
 if(stable(live)===stable(o))return structuredClone(o);
 if(verifiedTerminal.has(o.id)){if(o.isCod!==true&&!verifiedPaid.has(o.id))fail("Terminal payment evidence missing.");return structuredClone(o);}
 if(!eligible(live,financial.has(o.id))||!eligible(o,financial.has(o.id)))fail("Order changes require payment and shipment reconciliation.");
 const keys=new Set([...Object.keys(live),...Object.keys(o)]);
 for(const k of keys)if(!editable.has(k)&&stable(live[k])!==stable(o[k]))fail("Live transaction, identity or integration state differs: order "+o.id+" "+k);
 if(["subtotal","shipping","tax","total","status"].some(k=>live[k]!==o[k])){validateAmount(o);reconcileOrderInventory(o,currentProducts,archivedProducts);}
 return structuredClone(o);
 });
}
// Paid recovery requires an existing, unique local paid session and fresh read-only provider evidence.
export async function verifyMissingPaidOrders(env,current,archived,observe,verifiedTerminal=new Set(),financial=new Set()){
 const missing=archived.orders.filter(o=>(!current.orders.some(x=>x.id===o.id)||verifiedTerminal.has(o.id))&&o.paymentVerified===true);
 // The publication caller uses the revision-bound external reconciliation results.
 const verified=new Set();
 if(!missing.length)return verified;
 if(stable(current.paymentProviders)!==stable(archived.paymentProviders))fail("Payment session or provider configuration differs.");
 for(const o of missing){
 const g=o.gatewayPayment;
 if(manualPayment(o)&&financial.has(o.id)){if(!verifiedTerminal.has(o.id)&&(!openStates.has(o.status)||!unbooked(o)||o.tracking||o.returns?.length)||!validDigital(o)||!recordedRefundLedger(o))fail("Manual payment recovery evidence incomplete.");validateAmount(o);reconcileOrderInventory(o,current.products,archived.products);verified.add(o.id);continue;}
 if(o.giftCardId&&financial.has(o.id)){if(!verifiedTerminal.has(o.id)&&(!openStates.has(o.status)||!unbooked(o)||o.tracking)||!validDigital(o)||o.returns?.length&&!verifiedTerminal.has(o.id))fail("Gift card fulfillment requires reconciliation.");validateAmount(o);reconcileOrderInventory(o,current.products,archived.products);verified.add(o.id);continue;}
 if(o.isCod!==false||!g||!["stripe","safepay","paypal","razorpay","cashfree","paytabs","moyasar"].includes(g.adapterId)||!["sandbox","live"].includes(g.environment)||!g.tracker||!g.captureId||o.paymentReference!==g.tracker||(!verifiedTerminal.has(o.id)&&(!unbooked(o)||o.tracking||!openStates.has(o.status)))||o.inventoryRestoredAt&&!(verifiedTerminal.has(o.id)&&o.status==="Cancelled")||!validDigital(o)||!verifiedRefundLedger(o,o.status==="Cancelled")||o.returns?.length&&!verifiedTerminal.has(o.id)||o.giftCardId||o.giftCardAmount||complexFinancial(o)&&!financial.has(o.id))fail("Paid order requires additional reconciliation.");
 const sessions=archived.sandboxPayments||[];
 const matching=sessions.filter(p=>p.orderId===o.id||p.transactionId===g.tracker||p.captureId===g.captureId);
 if(matching.length!==1)fail("Unique archived paid session required.");
 const p=matching[0];
 const liveSessions=(current.sandboxPayments||[]).filter(x=>x.id===p.id||x.orderId===o.id||x.transactionId===g.tracker||x.captureId===g.captureId);
 if(liveSessions.length>1||liveSessions.length===1&&stable(liveSessions[0])!==stable(p))fail("Live paid session conflicts with archive.");
 if(p.status!=="paid"||p.orderId!==o.id||p.providerId!==g.providerId||p.adapterId!==g.adapterId||p.environment!==g.environment||p.transactionId!==g.tracker||p.captureId!==g.captureId||p.amount!==minor(o.total)||!p.id||! /^[A-Z]{3}$/.test(p.currency)||current.orders.some(x=>x.id!==o.id&&(x.gatewayPayment?.tracker===g.tracker||x.gatewayPayment?.captureId===g.captureId))||archived.orders.filter(x=>x.gatewayPayment?.tracker===g.tracker||x.gatewayPayment?.captureId===g.captureId).length!==1)fail("Paid session identity conflict.");
 validateAmount(o);reconcileOrderInventory(o,current.products,archived.products);
 const result=await observe(env,archived,current,p);
 if(result?.status!=="Match")fail("Fresh gateway capture and refund balance verification failed.");
 verified.add(o.id);
 }
 return verified;
}

export function tenantRecoveryStatements(db,storeId,archived,current){
 if(!Number.isSafeInteger(storeId)||storeId<1||!archived?.tables||!current?.tables)fail("Invalid tenant table snapshot.");
 const statements=[];
 for(const [table,rows] of Object.entries(archived.tables)){
 if(!allowed.has(table)||Array.isArray(rows)&&!rows.length)continue;
 const existing=current.tables[table];if(!Array.isArray(rows)||!Array.isArray(existing))fail("Tenant table schema changed.");
 const specs={
 design_schedule:[["id","store_id","due","kind","payload","status","created","finished","error"],["id"]],
 marketing_jobs:[["id","store_id","channel","recipient","subject","message","due","status","kind","reference","error"],["id"]],
 marketing_rules:[["store_id","settings"],["store_id"]],
 gsc_keywords:[["store_id","settings"],["store_id"]],
 marketplace_oauth_revocation_history:[["store_id","channel","event_id","status","created_at"],["store_id","channel","event_id"]],
 ad_spend_history:[["store_id","id","provider","account","date","mode","started_at","finished_at","status","campaigns","error"],["store_id","id"]],
 search_daily:[["store_id","day","term","searches","misses"],["store_id","day","term"]],
 accounting_audit:[["store_id","id","at","kind","status","detail"],["store_id","id"]],
 report_recovery_acceptance:[["store_id","id","acceptedAt"],["store_id","id"]],
 acquisition_spend:[["store_id","id","date","source","campaign","amount","note"],["store_id","id"]],
 report_carts:[["store_id","id","source","campaign","stage","value","firstAt","lastAt","abandonedAt"],["store_id","id"]],
 ad_spend_daily:[["store_id","provider","account","date","currency","micros","observed_at"],["store_id","provider","account","date"]],
 ad_spend_campaign:[["store_id","provider","account","date","campaign_id","campaign_name","currency","micros","pkr_minor","fx_rate","fx_date","fx_source","observed_at"],["store_id","provider","account","date","campaign_id"]],
 ad_spend_snapshots:[["store_id","provider","account","date","observed_at","currency","fx_ready"],["store_id","provider","account","date"]]
 };
 const [cols,keys]=specs[table],identity=row=>JSON.stringify(keys.map(k=>String(row[k])));
 const by=new Map(existing.map(r=>[identity(r),r])),seen=new Set(),missing=[];
 for(const row of rows){
 if(String(row.store_id)!==String(storeId)||keys.some(k=>row[k]===null||row[k]===undefined||String(row[k])==="")||seen.has(identity(row))||Object.keys(row).length!==cols.length||cols.some(k=>!Object.hasOwn(row,k)||row[k]!==null&&(!["string","number"].includes(typeof row[k])||typeof row[k]==="number"&&!Number.isFinite(row[k]))))fail("Invalid archived tenant row.");
 seen.add(identity(row));if(table==="design_schedule"){if(!["Published","Failed","Cancelled"].includes(row.status))continue;if(!["banner","design"].includes(row.kind)||!Number.isSafeInteger(row.due)||!Number.isSafeInteger(row.created)||!Number.isSafeInteger(row.finished)||row.finished<row.created)fail("Invalid completed design schedule.");}if(table==="marketing_jobs"){if(!["Accepted","Failed","Cancelled","Review","Sending","Pending"].includes(row.status))fail("Unknown archived marketing job state.");if(!["email","sms"].includes(row.channel)||!Number.isSafeInteger(row.due)||typeof row.kind!=="string")fail("Invalid historical delivery job.");}if(table==="marketplace_oauth_revocation_history"&&(!["amazon","ebay","daraz","tiktok","meta"].includes(row.channel)||!Number.isFinite(Date.parse(row.created_at))||typeof row.status!=="string"))fail("Invalid revocation event.");if(table==="ad_spend_history"){if(row.status==="Syncing"||row.finished_at===null)continue;if(!Number.isSafeInteger(row.started_at)||!Number.isSafeInteger(row.finished_at)||row.finished_at<row.started_at||!Number.isSafeInteger(row.campaigns)||row.campaigns<0||typeof row.status!=="string"||!row.status)fail("Invalid completed advertising history.");if(row.started_at<Date.now()-366*86400000)continue;}if(table==="search_daily"){if(!/^\d{4}-\d{2}-\d{2}$/.test(row.day)||!Number.isSafeInteger(row.searches)||!Number.isSafeInteger(row.misses)||row.searches<1||row.misses<0||row.misses>row.searches)fail("Invalid search aggregate.");if(row.day<new Date(Date.now()-29*86400000).toISOString().slice(0,10))continue;}if(by.has(identity(row)))continue;
 let restored=row;
 if(table==="design_schedule")restored={...row,payload:"{}"};
 if(table==="marketing_jobs")restored={...row,recipient:"",message:"",reference:null,...(["Sending","Pending"].includes(row.status)?{status:"Review",error:"Historical delivery outcome not verified; never replay automatically"}:{})};
 if(table==="marketing_rules"){const cfg=JSON.parse(row.settings);if(!cfg||typeof cfg!=="object"||Array.isArray(cfg)||!Number.isSafeInteger(cfg.delay)||cfg.delay<30||cfg.delay>1440||typeof cfg.message!=="string"||cfg.message.length>500)fail("Invalid marketing settings.");const workflows={};for(const k of ["welcome","birthday","winback","firstPurchase","repeatPurchase","vip","reviewRequest","reorder"]){const f=cfg.workflows?.[k];if(f&&typeof f==="object")workflows[k]={...f,enabled:false,startedAt:""};}restored={...row,settings:JSON.stringify({recovery:false,delay:cfg.delay,message:cfg.message,workflows})};}
 if(table==="gsc_keywords"){const cfg=JSON.parse(row.settings);if(!cfg||!Array.isArray(cfg.keywords)||cfg.keywords.length>50||new Set(cfg.keywords).size!==cfg.keywords.length||cfg.keywords.some(k=>typeof k!=="string"||!k||k.length>120)||typeof cfg.property!=="string"||cfg.property.length>512)fail("Invalid keyword settings.");restored={...row,settings:JSON.stringify({keywords:cfg.keywords,property:""})};}
 missing.push(cols.map(k=>restored[k]));
 }
 let chunk=[],size=2;
 const flush=()=>{if(!chunk.length)return;statements.push(db.prepare("INSERT INTO "+table+" ("+cols.join(",")+") SELECT "+cols.map((k,i)=>["marketing_jobs","design_schedule"].includes(table)&&k==="store_id"?"CASE WHEN NOT EXISTS(SELECT 1 FROM "+table+" j WHERE j.id=json_extract(value,'$[0]') AND j.store_id<>json_extract(value,'$[1]')) THEN json_extract(value,'$[1]') ELSE NULL END":"json_extract(value,'$["+i+"]')").join(",")+" FROM json_each(?) WHERE 1 ON CONFLICT("+keys.join(",")+") DO NOTHING").bind(JSON.stringify(chunk)));chunk=[];size=2;};
 for(const row of missing){const n=new TextEncoder().encode(JSON.stringify(row)).length+1;if(n>60000)fail("Tenant row exceeds recovery statement size.");if(size+n>60000)flush();chunk.push(row);size+=n;}
 flush();if(statements.length>40)fail("Tenant row recovery exceeds atomic batch budget.");
 }
 return statements;
}
export function recoveryComparison(current,archived,others=[]){
 const compare=(key)=>{const a=current[key]||[],b=archived[key]||[],old=new Map(a.map(x=>[x.id,x])),next=new Map(b.map(x=>[x.id,x]));return {current:a.length,archived:b.length,missing:b.filter(x=>!old.has(x.id)).length,changed:b.filter(x=>old.has(x.id)&&stable(old.get(x.id))!==stable(x)).length,liveOnly:a.filter(x=>!next.has(x.id)).length,collisions:b.filter(x=>others.some(s=>(s[key]||[]).some(y=>y.id===x.id))).length};};
 return {orders:compare("orders"),products:compare("products"),changedSections:[...new Set([...Object.keys(current),...Object.keys(archived)])].filter(k=>stable(current[k])!==stable(archived[k])).sort(),paymentChecks:archived.orders.filter(x=>x.paymentVerified&&!current.orders.some(y=>y.id===x.id)).length,terminalChecks:archived.orders.filter(x=>terminalStates.has(x.status)&&stable(current.orders.find(y=>y.id===x.id))!==stable(x)).length};
}
// Recovery validation: fail closed on broken product references or inconsistent stock.
export function validateRecoveredStore(current,archived){
 const errors=[];
 const products=new Map(archived.products.map(p=>[p.id,p]));
 const knownWarehouses=new Set(["main",...(archived.warehouses||[]).map(w=>w.id)]);
 if(Array.isArray(archived.warehouses)&&new Set(archived.warehouses.map(w=>w.id)).size!==archived.warehouses.length)errors.push("Duplicate warehouse identity");
 for(const p of archived.products){
 if(!Number.isSafeInteger(p.stock)||p.stock<0)errors.push("Invalid product stock: "+p.id);
 if(p.productType==="bundle"){if(!Array.isArray(p.bundleItems)||!p.bundleItems.length||new Set(p.bundleItems.map(x=>x.productId)).size!==p.bundleItems.length||p.bundleItems.some(x=>!products.has(x.productId)||["bundle","digital"].includes(products.get(x.productId).productType)||products.get(x.productId).variants?.length||!Number.isSafeInteger(x.quantity)||x.quantity<=0))errors.push("Invalid bundle components: "+p.id);continue;}
 const variants=p.variants||[];for(const row of variants.length?variants:[p])if(Object.entries(row.warehouseStock||{}).some(([id,n])=>n>0&&!knownWarehouses.has(id)))errors.push("Unknown warehouse allocation: "+p.id);if(variants.length){if(new Set(variants.map(v=>v.id)).size!==variants.length||variants.some(v=>!validAllocation(v))||variants.reduce((n,v)=>n+v.stock,0)!==p.stock)errors.push("Invalid variant stock: "+p.id);}else if(!validAllocation(p))errors.push("Invalid warehouse stock: "+p.id);
 }
 for(const o of archived.orders){const changed=!current.orders.some(x=>x.id===o.id&&stable(x)===stable(o));if(changed){if(!validDigital(o))errors.push("Invalid digital fulfillment: "+o.id);if(o.customerUid&&!(archived.customerAccounts||[]).some(a=>a.uid===o.customerUid))errors.push("Missing customer identity: "+o.id);if(o.giftCardId&&!(archived.giftCards||[]).some(a=>a.id===o.giftCardId))errors.push("Missing gift card: "+o.id);}for(const i of o.items||[]){const p=products.get(i.productId??i.id);if(!p){if(!current.orders.some(x=>x.id===o.id&&stable(x)===stable(o)))errors.push("Missing product for recovered order: "+o.id);continue;}if(i.variantId&&!p.variants?.some(v=>v.id===i.variantId)&&!current.orders.some(x=>x.id===o.id&&stable(x)===stable(o)))errors.push("Missing order variant: "+o.id);}}
 errors.push(...dependentRecordIssues(current,archived),...inventoryConsistencyIssues(current,archived));
 return {status:errors.length?"Review":"Match",issues:errors.slice(0,100),issueCount:errors.length};
}
export function tenantTablePolicy(name){
 if(name==="design_schedule")return "Restore completed design history (no reschedule)";
 if(name==="marketing_jobs")return "Restore terminal delivery history (no resend; recipient and body redacted)";
 if(name==="marketing_rules")return "Restore missing settings with automation disabled";
 if(name==="gsc_keywords")return "Restore keywords; reselect authorized property";
 if(allowed.has(name))return "Insert missing historical rows";
 if(["account_enum_runs","account_enum_rows","account_enum_tokens","account_enum_done","account_enum_verify"].includes(name))return "Completed enumeration — verified provider evidence only";
 if(["store_media","store_fonts","public_media"].includes(name))return "Validated asset recovery";
 if(derivedTenantTables.has(name))return "Rebuild from current state";
 if(preservedTenantTables.has(name))return "Preserve live security / operational evidence";
 return "Unclassified — manual review";
}
export function tenantTableComparison(archived,current){
 if(!archived)return [];
 return Object.entries(archived.tables||{}).map(([name,rows])=>{const live=current?.tables?.[name],policy=tenantTablePolicy(name),supported=restorableTenantTables.has(name);return {name,archived:rows.length,current:Array.isArray(live)?live.length:null,restoreSupported:supported,policy,status:!Array.isArray(live)?supported?"Missing schema — recreate safely":"Schema missing — preserved":supported?policy:stable(rows)===stable(live)?"Preserved":policy};});
}
// A later stock history can replace the archived stock only if it extends the
// authenticated history continuously and keeps product/variant identity intact.
export function continuousRecoveryStock(live,archived){
 if(!live||!archived||live.id!==archived.id||live.productType!==archived.productType||live.productType==="bundle"||live.productType==="digital")return false;
 const a=archived.inventoryHistory,b=live.inventoryHistory;
 if(!Array.isArray(a)||!a.length||!Array.isArray(b)||!b.length||a.at(-1).after!==archived.stock||b.at(-1).after!==live.stock)return false;
 // Inventory history is capped at 500 events. Accept only an exact archived suffix / live prefix overlap.
 let overlap=0;for(let n=Math.min(a.length,b.length-1);n>0;n--){if(a.slice(-n).every((x,i)=>stable(x)===stable(b[i]))){overlap=n;break;}}if(!overlap)return false;
 const variants=live.variants||[],oldVariants=archived.variants||[];
 if(stable(variants.map(v=>[v.id,v.label]))!==stable(oldVariants.map(v=>[v.id,v.label])))return false;
 if(variants.length){if(variants.some(v=>!validAllocation(v))||oldVariants.some(v=>!validAllocation(v))||variants.reduce((n,v)=>n+v.stock,0)!==live.stock||oldVariants.reduce((n,v)=>n+v.stock,0)!==archived.stock)return false;}
 else if(!validAllocation(live)||!validAllocation(archived))return false;
 let stock=archived.stock,at=Date.parse(a.at(-1).at);if(!Number.isFinite(at))return false;
 for(const h of b.slice(overlap)){const time=Date.parse(h.at);if(!Number.isFinite(time)||time<at||h.before!==stock||!Number.isSafeInteger(h.after)||h.after<0||h.after-h.before!==h.delta||!h.reason)return false;stock=h.after;at=time;}
 return stock===live.stock;
}
// Keep newer transactions and their inventory intact when recovering an older archive.
// The authenticated archive stays unchanged; this deterministic overlay is derived from
// the revision-bound live snapshot before external verification and atomic publication.
// Order cost snapshots are historical per-line minor units, not current catalog prices.
export function mergeRecoveryCosts(current,archive,orders){
 const all=new Map(orders.map(o=>[String(o.id),o])),out={};
 for(const source of [archive.reportCosts||{},current.reportCosts||{}]){
 if(typeof source!=="object"||Array.isArray(source))fail("Invalid order cost ledger.");
 for(const [id,costs] of Object.entries(source)){const o=all.get(id);if(!o)continue;if(!Array.isArray(costs)||costs.length!==o.items?.length||costs.some(n=>n!==null&&(!Number.isSafeInteger(n)||n<0)))fail("Invalid order cost snapshot: "+id);out[id]=structuredClone(costs);}
 }return out;
}
export const tenantRestorableFields=new Set(["orders","products","brand","categories","collections","customers","warehouses","inventory","version","sandboxPayments","reportCosts"]);
export function mergeNewerTenantRecords(current,archive){
 const next=structuredClone(archive);
 // Restore logical business records, not historical credentials, live settings,
 // queues, consent or provider state. These remain byte-for-byte current.
 for(const key of new Set([...Object.keys(current),...Object.keys(archive)])){if(tenantRestorableFields.has(key))continue;if(Object.hasOwn(current,key))next[key]=structuredClone(current[key]);else delete next[key];}
 const archivedIds=new Set(archive.orders.map(o=>o.id)),newer=current.orders.filter(o=>!archivedIds.has(o.id));
 const touched=new Set(),changed=new Set(),liveProducts=new Map(current.products.map(p=>[p.id,p])),oldProducts=new Map(archive.products.map(p=>[p.id,p]));
 const collect=(o,set)=>{for(const i of o.items||[]){set.add(i.productId??i.id);for(const c of i.bundleComponents||[])set.add(c.productId);}};
 for(const o of newer)collect(o,touched);
 for(const id of touched)if(!liveProducts.has(id)&&oldProducts.has(id))fail("Newer order references missing inventory: "+id);
 const currentOrders=new Map(current.orders.map(o=>[o.id,o]));
 for(const o of archive.orders)if(stable(currentOrders.get(o.id))!==stable(o))collect(o,changed);
 // Never substitute live stock for the archive evidence of a transaction being repaired.
 const continued=new Set();for(const id of new Set([...touched,...changed])){const p=liveProducts.get(id),a=oldProducts.get(id);if(!p)continue;if(changed.has(id)&&(!a||stable(stockProjection(p))!==stable(stockProjection(a)))){if(continuousRecoveryStock(p,a)){continued.add(id);}else if(!touched.has(id)&&continuousRecoveryStock(a,p)){/* authenticated archive contains later stock evidence */}else fail("Newer and recovered orders share changed inventory; reconcile product "+id);}}
 // Keep all current inventory and catalog rows for unrelated products, including newer products.
 next.products=archive.products.map(a=>{const p=liveProducts.get(a.id);return p&&(!changed.has(a.id)||continued.has(a.id))&&stable(stockProjection(p))!==stable(stockProjection(a))?structuredClone(p):structuredClone(a);});
 for(const p of current.products)if(!oldProducts.has(p.id))next.products.push(structuredClone(p));
 next.orders=[...next.orders,...structuredClone(newer)];
 if(current.reportCosts||archive.reportCosts)next.reportCosts=mergeRecoveryCosts(current,archive,next.orders);
 if(continued.size){for(const o of archive.orders){if(stable(currentOrders.get(o.id))===stable(o))continue;const ids=new Set();collect(o,ids);if([...ids].some(id=>continued.has(id))){reconcileOrderInventory(o,archive.products,archive.products);reconcileOrderInventory(o,next.products,next.products);}}}
 const keyFields=["customers","warehouses","categories","collections"];
 for(const key of keyFields){const a=archive[key],c=current[key];if(!Array.isArray(a)||!Array.isArray(c))continue;if([...a,...c].some(x=>x?.id==null))fail("Cannot merge records without stable identity: "+key);const old=new Map(a.map(x=>[x.id,x]));for(const row of c)old.set(row.id,row);next[key]=structuredClone([...old.values()]);}
 // Preserve current operational and financial data; restored paid sessions are separately verified.
 // All non-restorable fields have already been retained from current state.
 const oldSessions=archive.sandboxPayments||[],liveSessions=current.sandboxPayments||[],ids=new Set(oldSessions.map(x=>x.id));
 if(new Set(liveSessions.map(x=>x.id)).size!==liveSessions.length||new Set(oldSessions.map(x=>x.id)).size!==oldSessions.length)fail("Duplicate payment session identity");
 if(Array.isArray(archive.sandboxPayments)||Array.isArray(current.sandboxPayments))next.sandboxPayments=[...structuredClone(oldSessions.filter(p=>liveSessions.some(x=>x.id===p.id)||p.status==="paid").map(p=>liveSessions.find(x=>x.id===p.id)||p)),...structuredClone(liveSessions.filter(x=>!ids.has(x.id)))];
 return next;
}
