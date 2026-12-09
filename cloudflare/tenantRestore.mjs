// Only explicitly reviewed non-operational report tables can be written by recovery.
// Insert missing records only; never replace newer observations, security or provider ledgers.
const allowed=new Set(["acquisition_spend","report_carts"]);
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const openStates=new Set(["Pending","Confirmed","Processing"]);
const minor=x=>{const n=Math.round(x*100);if(typeof x!=="number"||!Number.isSafeInteger(n)||n<0||Math.abs(x-n/100)>1e-8)fail("Invalid order amount.");return n;};
function eligible(o){return o.isCod===true&&!o.paymentVerified&&!o.gatewayPayment&&!o.paymentReference&&!o.tracking&&o.booking==="Unbooked"&&openStates.has(o.status)&&!o.inventoryRestoredAt&&!o.digitalFulfilled&&!o.refunds?.length&&!o.returns?.length&&!o.gatewayRefundAttempts?.length&&!o.giftCardId&&!o.giftCardAmount&&!o.loyaltyPoints&&!o.loyaltyDiscount&&!o.couponCode&&!o.couponDiscount&&!o.newsletterDiscount&&!o.affiliateCode&&!o.customerUid;}
export function validateAmount(o){if(!Array.isArray(o.items)||!o.items.length)fail("Order lines missing.");let subtotal=0;for(const i of o.items){if(!Number.isSafeInteger(i.quantity)||i.quantity<1)fail("Invalid order quantity.");subtotal+=minor(i.unitPrice)*i.quantity;}if(!Number.isSafeInteger(subtotal)||subtotal!==minor(o.subtotal)||minor(o.total)!==subtotal+minor(o.shipping)+minor(o.tax??0))fail("Order amount reconciliation failed.");}
function stockProjection(p){return {stock:p.stock,warehouseStock:p.warehouseStock,variants:(p.variants||[]).map(v=>({id:v.id,stock:v.stock,warehouseStock:v.warehouseStock})),inventoryHistory:p.inventoryHistory};}
function validAllocation(row){const values=Object.values(row.warehouseStock||{main:row.stock});return Number.isSafeInteger(row.stock)&&row.stock>=0&&values.every(x=>Number.isSafeInteger(x)&&x>=0)&&values.reduce((a,b)=>a+b,0)===row.stock;}
export function reconcileOrderInventory(o,currentProducts,archivedProducts){
 if(!Array.isArray(o.items)||!o.items.length||typeof o.requestId!=="string"||!o.requestId)fail("Inventory evidence missing.");
 const used=new Set();for(const item of o.items){
 const id=item.productId??item.id;if(used.has(id)||item.bundleComponents||item.productType==="digital"||item.variantId)fail("Complex order inventory requires reconciliation.");used.add(id);
 const p=currentProducts.find(x=>x.id===id),a=archivedProducts.find(x=>x.id===id);
 if(!p||!a||p.productType==="bundle"||p.productType==="digital"||p.variants?.length||!validAllocation(p)||!validAllocation(a)||stable(stockProjection(p))!==stable(stockProjection(a)))fail("Current and archived inventory evidence differs.");
 if(!Array.isArray(item.warehouses)||!item.warehouses.length||item.warehouses.some(x=>typeof x.warehouseId!=="string"||!Number.isSafeInteger(x.quantity)||x.quantity<1||!Object.hasOwn(p.warehouseStock||{main:p.stock},x.warehouseId))||item.warehouses.reduce((n,x)=>n+x.quantity,0)!==item.quantity)fail("Warehouse allocation evidence missing.");
 const sales=(p.inventoryHistory||[]).filter(h=>h.reference===o.requestId&&h.reason==="Sale"&&h.delta===-item.quantity&&h.before-h.after===item.quantity);
 if(sales.length!==1)fail("Unique prior stock deduction not proven.");
 }
 return true;
}
export function recoveryOrderChanges(current,archived,currentProducts=[],archivedProducts=[],verifiedPaid=new Set()){
 const before=new Map(current.map(o=>[o.id,o])),after=new Map(archived.map(o=>[o.id,o]));
 if(before.size!==current.length||after.size!==archived.length||current.some(o=>!after.has(o.id)))fail("Additional live orders require reconciliation; never delete them.");
 const refs=new Set(),numbers=new Set();
 const editable=new Set(["customerName","phone","city","address","subtotal","shipping","tax","total","status"]);
 return archived.map(o=>{
 if(o.requestId){if(refs.has(o.requestId))fail("Duplicate order request identity.");refs.add(o.requestId);}if(o.orderNumber){if(numbers.has(o.orderNumber))fail("Duplicate order number.");numbers.add(o.orderNumber);}
 const live=before.get(o.id);
 if(!live){if(!eligible(o)&&!verifiedPaid.has(o.id))fail("Missing order requires payment and shipment reconciliation.");validateAmount(o);reconcileOrderInventory(o,currentProducts,archivedProducts);return structuredClone(o);}
 if(stable(live)===stable(o))return structuredClone(o);
 if(!eligible(live)||!eligible(o))fail("Order changes require payment and shipment reconciliation.");
 const keys=new Set([...Object.keys(live),...Object.keys(o)]);
 for(const k of keys)if(!editable.has(k)&&stable(live[k])!==stable(o[k]))fail("Live transaction, identity or integration state differs: order "+o.id+" "+k);
 if(["subtotal","shipping","tax","total","status"].some(k=>live[k]!==o[k])){validateAmount(o);reconcileOrderInventory(o,currentProducts,archivedProducts);}
 return structuredClone(o);
 });
}
// Paid recovery requires an existing, unique local paid session and fresh read-only provider evidence.
export async function verifyMissingPaidOrders(env,current,archived,observe){
 const missing=archived.orders.filter(o=>!current.orders.some(x=>x.id===o.id)&&o.paymentVerified===true);
 if(missing.length>2)fail("Recover at most two missing paid orders per publication.");
 const verified=new Set();
 if(!missing.length)return verified;
 if(stable(current.sandboxPayments)!==stable(archived.sandboxPayments)||stable(current.paymentProviders)!==stable(archived.paymentProviders))fail("Payment session or provider configuration differs.");
 for(const o of missing){
 const g=o.gatewayPayment;
 if(o.isCod!==false||!g||!["stripe","safepay"].includes(g.adapterId)||!["sandbox","live"].includes(g.environment)||!g.tracker||!g.captureId||o.paymentReference!==g.tracker||o.booking!=="Unbooked"||o.tracking||!openStates.has(o.status)||o.inventoryRestoredAt||o.digitalFulfilled||o.refunds?.length||o.returns?.length||o.gatewayRefundAttempts?.length||o.giftCardId||o.giftCardAmount||o.loyaltyPoints||o.loyaltyDiscount||o.couponCode||o.couponDiscount||o.newsletterDiscount||o.affiliateCode||o.customerUid)fail("Paid order requires additional reconciliation.");
 const sessions=current.sandboxPayments||[];
 const matching=sessions.filter(p=>p.orderId===o.id||p.transactionId===g.tracker||p.captureId===g.captureId);
 if(matching.length!==1)fail("Unique existing paid session required.");
 const p=matching[0];
 if(p.status!=="paid"||p.orderId!==o.id||p.providerId!==g.providerId||p.adapterId!==g.adapterId||p.environment!==g.environment||p.transactionId!==g.tracker||p.captureId!==g.captureId||p.amount!==minor(o.total)||!p.id||! /^[A-Z]{3}$/.test(p.currency)||current.orders.some(x=>x.gatewayPayment?.tracker===g.tracker||x.gatewayPayment?.captureId===g.captureId)||archived.orders.filter(x=>x.gatewayPayment?.tracker===g.tracker||x.gatewayPayment?.captureId===g.captureId).length!==1)fail("Paid session identity conflict.");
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
 if(!allowed.has(table))continue;
 const existing=current.tables[table];if(!Array.isArray(rows)||!Array.isArray(existing))fail("Tenant table schema changed.");
 const cols=table==="acquisition_spend"?["store_id","id","date","source","campaign","amount","note"]:["store_id","id","source","campaign","stage","value","firstAt","lastAt","abandonedAt"];
 const by=new Map(existing.map(r=>[r.id,r])),seen=new Set();
 for(const row of rows){
 if(String(row.store_id)!==String(storeId)||typeof row.id!=="string"||!row.id||seen.has(row.id)||Object.keys(row).length!==cols.length||cols.some(k=>!Object.hasOwn(row,k)||row[k]!==null&&!["string","number"].includes(typeof row[k])))fail("Invalid archived tenant row.");
 seen.add(row.id);if(by.has(row.id))continue;
 statements.push(db.prepare("INSERT INTO "+table+" ("+cols.join(",")+") VALUES ("+cols.map(()=>"?").join(",")+") ON CONFLICT(store_id,id) DO NOTHING").bind(...cols.map(k=>row[k])));
 if(statements.length>8)fail("Tenant row recovery exceeds atomic batch limit.");
 }
 }
 return statements;
}
