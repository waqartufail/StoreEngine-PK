// B02: deterministic tenant-local ID remapping after original evidence validation.
// No global search/replace; provider identifiers and opaque audit data stay original.
import {tenantIdentityCollisions,validateWorkspaceIdentities} from "./recoveryIdentity.mjs";
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const valid=n=>Number.isSafeInteger(n)&&n>0;
const list=x=>Array.isArray(x)?x:[];
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const localRoots=new Set(["products","orders","brand","config","categories","collections","customers","customerAccounts","ratings","reviews","inventory","warehouses","reportCosts","sandboxPayments","growth","subscribers","abandonedCheckouts","draftOrders","orderDrafts","channelReservations","channelReconciliation","channelStockLedger","ebayStockPolicies","supplierProcurement","channelListingRequests","channelListingCreate","channelOperations","marketplaceReplenishmentHistory","productReviews","wishlist","coupons","discounts","giftCards"]);
const protectedNames=new Set(["metadata","providerPayload","raw","rawResponse","requestBody","responseBody","external","providerResponse","providerRequest","credentialVault","credentials","webhook","providerRefundEvidence"]);
function sameId(value,n){return value===n||typeof value==="string"&&value===String(n);}
function mapped(map,v){const n=typeof v==="string"&&/^[1-9]\d*$/.test(v)?Number(v):v;return map.has(n)?typeof v==="string"?String(map.get(n)):map.get(n):v;}
function orderRef(map,s,reason){if(typeof s!=="string")return s;const match=reason==="Return"?s.match(/^([1-9]\d*)(\/[^/]+)$/):reason==="Cancellation"?s.match(/^([1-9]\d*)(\s\/\s.+)?$/):reason==="Order edit release"?s.match(/^([1-9]\d*)$/):null;if(!match)return s;return String(mapped(map,match[1]))+(match[2]||"");}
function ledgerKey(map,k){if(typeof k!=="string")return k;const a=k.match(/^((?:reverse:)*(?:redeem|restore|order):)([1-9]\d*)$/);return a?a[1]+mapped(map,a[2]):k;}
export function assertUnusedRecoveryAliases(current,archive){
 for(const a of list(current.recoveryIdRemaps)){if(!["products","orders"].includes(a.kind)||!valid(a.from)||!valid(a.to)||a.from===a.to)fail("Invalid existing recovery identity history.");if(list(archive[a.kind]).some(r=>r.id===a.from))fail("This historical ID was already remapped. Use a verified backup created after that recovery.");}
}
export function resolveTenantRecordIds(workspace,candidate){
 const current=workspace.stores.find(s=>s.id===candidate.id);if(!current||current.slug!==candidate.slug||current.email!==candidate.email)fail("Tenant identity changed.");
 // A valid current workspace is required; never fix corruption by moving an active tenant's identity.
 const report=validateWorkspaceIdentities(workspace,{repairCounters:true});
 const collisions=tenantIdentityCollisions(workspace,candidate),numeric=collisions.filter(x=>["products","orders"].includes(x.kind));
 if(!numeric.length)return {store:structuredClone(candidate),remaps:[]};
 if(collisions.some(x=>!["products","orders"].includes(x.kind)))fail("Current routing identity collision.");
 const maps={products:new Map(),orders:new Map()},remaps=[];
 for(const kind of ["products","orders"]){
 const counter=kind==="products"?"nextProduct":"nextOrder",max=list(candidate[kind]).reduce((n,r)=>Math.max(n,r.id),0),used=new Set(workspace.stores.flatMap(s=>list(s[kind]).map(r=>r.id)).concat(list(candidate[kind]).map(r=>r.id)));
 let next=Math.max(report.counters[counter],max+1,...list(current.recoveryIdRemaps).filter(r=>r.kind===kind).map(r=>Math.max(r.from,r.to)+1));
 for(const c of numeric.filter(x=>x.kind===kind).sort((a,b)=>a.id-b.id)){
 if(maps[kind].has(c.id))continue;
 if(list(current[kind]).some(r=>r.id===c.id)||!list(candidate[kind]).some(r=>r.id===c.id))fail("Only missing archived identities may be remapped.");
 while(used.has(next))next++;if(!valid(next)||next===Number.MAX_SAFE_INTEGER)fail("Identity space exhausted.");
 maps[kind].set(c.id,next);used.add(next);remaps.push({kind,from:c.id,to:next,owner:c.owner});next++;
 }}
 const pm=maps.products,om=maps.orders,shop=structuredClone(candidate),originalOrders=new Map(list(candidate.orders).map(o=>[o.id,o]));
 const changed=(map,v)=>mapped(map,v)!==v;
 // Recognized local ID fields are rewritten in their own domain. Unknown
 // integration payloads with ID references are blocked rather than guessed.
 function visit(value,root,path=[]){
 if(Array.isArray(value)){for(let n=0;n<value.length;n++)visit(value[n],root,[...path,String(n)]);return;}
 if(!value||typeof value!=="object")return;
 for(const [key,v] of Object.entries(value)){
 if(protectedNames.has(key))continue;
 const local=localRoots.has(root),scalar=key==="productId"||key==="product_id"?pm:key==="orderId"||key==="order_id"||key==="usedByOrder"?om:null,arr=key==="productIds"||key==="wishlist"||key==="suggestedProductIds"||key==="relatedProductIds"||key==="featuredProductIds"?pm:key==="orderIds"?om:null;
 if(scalar&&changed(scalar,v)){if(!local)fail("Unreviewed local identity reference: "+root+"."+key);if(["product_id","order_id"].includes(key))fail("External identity field requires review: "+root+"."+key);value[key]=mapped(scalar,v);continue;}
 if(arr&&Array.isArray(v)&&v.some(x=>changed(arr,x))){if(!local)fail("Unreviewed identity list: "+root+"."+key);value[key]=v.map(x=>mapped(arr,x));continue;}
 visit(v,root,[...path,key]);
 }}
 for(const [root,value] of Object.entries(shop)){if(root==="recoveryIdRemaps")continue;visit(value,root);}
 for(const p of list(shop.products)){p.id=mapped(pm,p.id);for(const h of list(p.inventoryHistory)){h.reference=orderRef(om,h.reference,h.reason);if(h.reference===undefined)delete h.reference;}}
 for(const o of list(shop.orders)){const old=o.id;o.id=mapped(om,old);if(o.id!==old&&!o.orderNumber)o.orderNumber=String(old);for(const item of list(o.items))if(Object.hasOwn(item,"id"))item.id=mapped(pm,item.id);}
 for(const row of list(shop.ratings))row.id=mapped(pm,row.id);
 for(const c of list(shop.customers))for(const o of list(c.orders))if(Object.hasOwn(o,"id"))o.id=mapped(om,o.id);
 if(Array.isArray(shop.wishlist))shop.wishlist=shop.wishlist.map(x=>mapped(pm,x));
 if(shop.reportCosts){const costs={};for(const [key,value] of Object.entries(shop.reportCosts)){const k=mapped(om,key);if(Object.hasOwn(costs,k))fail("Cost snapshot remapping collision.");costs[k]=value;}shop.reportCosts=costs;}
 for(const entry of list(shop.growth?.ledger))entry.key=ledgerKey(om,entry.key);
 if(shop.growth?.ledger&&new Set(shop.growth.ledger.map(x=>x.key)).size!==shop.growth.ledger.length)fail("Reward ledger remapping collision.");
 // Design layout is JSON text, not an arbitrary string replacement. Only
 // known local reference fields inside parsed layout can be migrated.
 if(typeof shop.brand?.homepage?.layout==="string"&&shop.brand.homepage.layout.trim()){
 let layout;try{layout=JSON.parse(shop.brand.homepage.layout);}catch{fail("Store design layout cannot be safely remapped.");}
 const before=stable(layout);visit(layout,"brand");if(stable(layout)!==before)shop.brand.homepage.layout=JSON.stringify(layout);
 }
 // Never permit an active or uncertain external operation to be retargeted.
 const active=new Set(["Sending","Running","Review","API sending","API review","Syncing","Processing"]);
 function uncertain(node){if(!node||typeof node!=="object")return false;if(Array.isArray(node))return node.some(uncertain);if(active.has(node.status)&&([...pm.values()].includes(node.productId)||[...om.values()].includes(node.orderId)))return true;return Object.values(node).some(uncertain);}
 for(const root of ["channelOperations","channelListingRequests","channelReconciliation","ebayStockPolicies","supplierProcurement","growth","sandboxPayments"])if(uncertain(shop[root]))fail("An active or uncertain external operation references a remapped record: "+root);
 for(const r of remaps.filter(r=>r.kind==="orders")){const original=originalOrders.get(r.from),next=shop.orders.find(o=>o.id===r.to);if(!next||next.requestId!==original.requestId||next.trackingCode!==original.trackingCode||stable(next.gatewayPayment)!==stable(original.gatewayPayment))fail("External order identity changed during remapping.");}
 shop.recoveryIdRemaps=[...list(current.recoveryIdRemaps),...remaps.map(({kind,from,to})=>({kind,from,to}))];
 if(tenantIdentityCollisions(workspace,shop).length)fail("Unresolved cross-tenant collision.");
 return {store:shop,remaps};
}
