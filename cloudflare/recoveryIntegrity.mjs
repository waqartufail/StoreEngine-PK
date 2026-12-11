// Recovery validation is local-only. Never query or modify another tenant's records.
// Historical snapshots can refer to deleted objects; only new or newly broken
// operational references are errors. Physical inventory cannot be guessed.
import {unreservedStock} from "../checkout-service/channelReservations.mjs";
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const list=x=>Array.isArray(x)?x:[];
const itemKey=(p,v)=>JSON.stringify([p,v??null]);
const validId=x=>typeof x==="string"&&x.length>0||Number.isSafeInteger(x)&&x>0;
const alloc=r=>r.warehouseStock??{main:r.stock};
function allocationTotal(row,warehouses){const map=alloc(row);if(!map||typeof map!=="object"||Array.isArray(map)||Object.entries(map).some(([k,v])=>!integer(v)||v>0&&!warehouses.has(k)))return null;const sum=Object.values(map).reduce((n,v)=>n+v,0);return integer(sum)?sum:null;}
function historyEnd(p){const h=list(p.inventoryHistory);return h.length?h.at(-1).after:null;}
function catalog(s){return new Map(list(s.products).map(p=>[p.id,p]));}
function physicalItem(products,productId,variantId){const p=products.get(productId);if(!p||["bundle","digital"].includes(p.productType))return null;const variants=list(p.variants);return variants.length?variants.find(v=>v.id===variantId)||null:variantId==null?p:null;}
function bundleQuantity(shop,p,products){const components=list(p.bundleItems);if(!components.length||new Set(components.map(c=>c.productId)).size!==components.length||list(p.variants).length)return null;let qty=10000000;for(const c of components){const child=products.get(c.productId);if(!child||child.productType==="bundle"||child.productType==="digital"||list(child.variants).length||!integer(child.stock)||!integer(c.quantity)||!c.quantity)return null;qty=Math.min(qty,Math.floor(unreservedStock(shop,child)/c.quantity));}return integer(qty)?qty:null;}
export function reconcileDerivedInventory(current,candidate,{deriveBundles=true,requireHistoryForAllocation=false}={}){
 const shop=structuredClone(candidate),products=catalog(shop),before=catalog(current),warehouses=new Set(["main",...list(shop.warehouses).map(w=>w.id)]),repairs=[];
 function repair(p,field,from,to){if(from===to)return;repairs.push({productId:p.id,field,before:from,after:to});p.version=(integer(p.version)?p.version:0)+1;}
 for(const p of products.values()){
 if(p.productType==="bundle")continue;
 const old=before.get(p.id),variants=list(p.variants);
 // Exact retained allocation can repair a corrupt map, never a redistribution.
 for(const v of variants.length?variants:[p]){
 const prior=variants.length?list(old?.variants).find(x=>x.id===v.id):old;
 if(allocationTotal(v,warehouses)!==v.stock&&prior&&prior.stock===v.stock&&allocationTotal(prior,warehouses)===prior.stock&&stable(old.inventoryHistory)===stable(p.inventoryHistory)&&stable(old.productType)===stable(p.productType)&&(!requireHistoryForAllocation||list(p.inventoryHistory).length>0)){
 const original=v.warehouseStock;v.warehouseStock=structuredClone(alloc(prior));repair(p,variants.length?"variant "+v.id+" allocation":"warehouse allocation",original??null,v.warehouseStock);
 }}
 // Parent stock is a derived total only where every variant is independently valid
 // and retained history or the exact live allocation corroborates the aggregate.
 if(variants.length&&variants.every(v=>integer(v.stock)&&allocationTotal(v,warehouses)===v.stock)){
 const sum=variants.reduce((n,v)=>n+v.stock,0);
 const matchingLive=old?.stock===sum&&stable(list(old.variants).map(v=>[v.id,v.stock,alloc(v)]))===stable(variants.map(v=>[v.id,v.stock,alloc(v)]));
 if(integer(sum)&&p.stock!==sum&&(historyEnd(p)===sum||!requireHistoryForAllocation&&matchingLive)){const from=p.stock;p.stock=sum;repair(p,"variant aggregate stock",from,sum);}
 }
 }
 if(deriveBundles)for(const p of products.values())if(p.productType==="bundle"){const qty=bundleQuantity(shop,p,products);if(qty!==null&&qty!==p.stock){const from=p.stock;p.stock=qty;repair(p,"derived bundle availability",from,qty);}}
 return {store:shop,repairs};
}
export function dependentRecordIssues(current,shop){
 const issues=[],products=catalog(shop),oldProducts=catalog(current),orders=new Map(list(shop.orders).map(o=>[o.id,o])),oldOrders=new Map(list(current.orders).map(o=>[o.id,o])),add=m=>issues.push(m);
 const unique=(rows,key,label,{optional=false}={})=>{const ids=new Set();for(const row of list(rows)){const id=row?.[key];if(optional&&(id===undefined||id===null||id===""))continue;if(!validId(id)||ids.has(id))add("Duplicate or invalid "+label+" identity: "+String(id));ids.add(id);}};
 for(const [key,field] of [["products","id"],["orders","id"],["customers","id"],["categories","id"],["collections","id"],["customerAccounts","uid"],["giftCards","id"],["sandboxPayments","id"],["channelReservations","id"],["channelReconciliation","id"]])unique(shop[key],field,key);
 unique(shop.orders,"requestId","order request",{optional:true});unique(shop.orders,"orderNumber","order number",{optional:true});
 const changed=(key,row)=>!list(current[key]).some(x=>x.id===row.id&&stable(x)===stable(row));
 for(const o of orders.values()){
 if(stable(oldOrders.get(o.id))===stable(o))continue;
 // Existing financial, bundle, return and movement validations are performed
 // by tenantRestore; check duplicated dependent IDs here before publication.
 unique(o.returns,"id","return in order "+o.id);unique(o.refunds,"id","refund in order "+o.id);unique(o.gatewayRefundAttempts,"id","refund attempt in order "+o.id);
 for(const x of list(o.inventoryRestored))if(!products.has(x.productId)||x.variantId!=null&&!list(products.get(x.productId)?.variants).some(v=>v.id===x.variantId))add("Missing cancellation inventory reference: "+o.id);
 }
 const sessionIds=new Set(),captureIds=new Set(),paidOrders=new Set();
 for(const session of list(shop.sandboxPayments)){
 if(session.status!=="paid")continue;
 const o=orders.get(session.orderId),key=JSON.stringify([session.providerId,session.environment,session.transactionId]),cap=JSON.stringify([session.providerId,session.environment,session.captureId]);
 if(session.transactionId&&(sessionIds.has(key)||session.captureId&&captureIds.has(cap)||paidOrders.has(session.orderId)))add("Duplicate paid session or capture: "+session.id);
 sessionIds.add(key);captureIds.add(cap);paidOrders.add(session.orderId);
 if(changed("sandboxPayments",session)||stable(o)!==stable(oldOrders.get(session.orderId))){
 const g=o?.gatewayPayment;
 if(!o||o.paymentVerified!==true||!g||g.providerId!==session.providerId||g.adapterId!==session.adapterId||g.environment!==session.environment||g.tracker!==session.transactionId||g.captureId!==session.captureId||!session.captureId||!session.transactionId||!integer(session.amount)||session.amount!==Math.round(o.total*100))add("Paid session/order evidence mismatch: "+session.id);
 }
 }
 const mapped=(key,rows)=>{for(const row of list(rows)){if(!row||row.productId==null)continue;const next=physicalItem(products,row.productId,row.variantId),old=physicalItem(oldProducts,row.productId,row.variantId);if(!next&&(changed(key,row)||old))add("Broken "+key+" product/variant reference: "+(row.id||row.productId));}};
 mapped("channelReconciliation",shop.channelReconciliation);mapped("ebayStockPolicies",shop.ebayStockPolicies);
 // The catalog is used by order cost snapshots and storefront saved product IDs.
 // Historical wishlist/abandoned rows can contain deleted products; they are not
 // transactional dependencies and the storefront filters them at read time.
 if(shop.reportCosts!==undefined){if(!shop.reportCosts||typeof shop.reportCosts!=="object"||Array.isArray(shop.reportCosts))add("Invalid order cost ledger");else for(const [id,cost] of Object.entries(shop.reportCosts)){const order=orders.get(Number(id));if(!order){if(!Object.hasOwn(current.reportCosts||{},id)||oldOrders.has(Number(id)))add("Missing order for cost record: "+id);continue;}if(!Array.isArray(cost)||cost.length!==list(order.items).length||cost.some(n=>n!==null&&!integer(n)))add("Invalid order cost reference: "+id);}}
 return issues;
}
export function inventoryConsistencyIssues(current,shop){
 const issues=[],products=catalog(shop),oldProducts=catalog(current),warehouses=new Set(["main",...list(shop.warehouses).map(w=>w.id)]),holds=new Map(),reservationKeys=new Set();
 for(const p of products.values()){
 if(p.productType==="bundle"){const expected=bundleQuantity(shop,p,products);if(expected!==null&&p.stock!==expected)issues.push("Bundle availability mismatch: "+p.id);continue;}
 // Validate historical stock arithmetic for introduced or changed stock histories.
 const old=oldProducts.get(p.id),h=list(p.inventoryHistory);if(stable(old?.inventoryHistory)!==stable(p.inventoryHistory)||old?.stock!==p.stock&&h.length){
 if(h.some((m,j)=>!integer(m.before)||!integer(m.after)||!Number.isSafeInteger(m.delta)||m.after-m.before!==m.delta||typeof m.reason!=="string"||!m.reason||j>0&&h[j-1].after!==m.before)||h.length&&h.at(-1).after!==p.stock)issues.push("Stock movement history is inconsistent: "+p.id);
 }
 // Explicitly validate shape and overflow even when zero stock might otherwise pass.
 for(const row of list(p.variants).length?list(p.variants):[p]){const map=row.warehouseStock;if(map!==undefined&&map!==null&&(typeof map!=="object"||Array.isArray(map))||allocationTotal(row,warehouses)===null&&!Object.entries(alloc(row)||{}).some(([k,n])=>integer(n)&&n>0&&!warehouses.has(k)))issues.push("Invalid warehouse allocation structure: "+p.id);}
 }
 for(const r of list(shop.channelReservations)){
 if(!integer(r.quantity)||!["amazon","tiktok","ebay","daraz"].includes(r.channel)){issues.push("Invalid marketplace stock reservation: "+r.id);continue;}
 const key=itemKey(r.productId,r.variantId),owner=JSON.stringify([r.channel,key]);if(reservationKeys.has(owner))issues.push("Duplicate marketplace stock reservation: "+r.id);reservationKeys.add(owner);
 if(!r.quantity)continue;const item=physicalItem(products,r.productId,r.variantId);if(!item){issues.push("Reserved inventory item missing: "+r.id);continue;}const total=(holds.get(key)||0)+r.quantity;holds.set(key,total);if(!integer(total)||total>item.stock)issues.push("Reserved stock exceeds physical inventory: "+r.productId);
 if(r.channel!=="ebay"){const m=list(shop.channelReconciliation).find(x=>x.id===r.mappingId);if(!m||m.channel!==r.channel||m.productId!==r.productId||(m.variantId??null)!==(r.variantId??null)||m.connectionRevision!==r.connection||m.externalSku!==r.sku)issues.push("Reservation mapping identity mismatch: "+r.id);}
 }
 return issues;
}
