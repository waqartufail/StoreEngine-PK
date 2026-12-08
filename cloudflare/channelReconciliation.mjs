// Read-only, tenant-scoped inventory comparison. External quantity never
// changes local inventory; a selected warehouse is not a global stock total.
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const channels=["amazon","tiktok","daraz"];
const str=(v,n=150)=>typeof v==="string"&&v.length<=n&&!/[\x00-\x1f\x7f]/.test(v);
const stock=v=>Number.isSafeInteger(v)&&v>=0;
function local(shop,b){const p=shop.products?.find(x=>x.id===b.productId);if(!p||p.productType==="bundle"||p.productType==="digital")fail("Choose a physical product in this store.",409);const variants=p.variants||[];const v=variants.length?variants.find(x=>x.id===b.variantId):null;if(variants.length&&!v||!variants.length&&b.variantId!=null)fail("Select the exact product variant.",409);if(!stock((v||p).stock))fail("Local stock requires review.",409);return {name:p.name,variant:v?.label||"",stock:(v||p).stock,version:p.version};}
function rows(shop){return shop.channelReconciliation??=[];}
export function reconciliationView(shop){return {rows:(shop.channelReconciliation||[]).map(r=>{let current=null;try{current=local(shop,r);}catch{}return {...r,current,status:!current?"Product unavailable":!r.evidence?"Not checked":r.evidence.localVersion!==current.version||r.evidence.localStock!==current.stock?"Local stock changed":r.evidence.externalStock===current.stock?"Match":"Difference"};})};}
export function saveMapping(shop,b,connectionRevision){
 if(!connectionRevision)fail("Connect this channel first.",409);
 if(!channels.includes(b.channel)||!str(b.listingId)||!b.listingId||!str(b.externalSku)||!b.externalSku||!str(b.location??"")||!Number.isSafeInteger(b.productId))fail("Choose a product and exact external listing/SKU/location.");
 if(b.channel!=="amazon"&&!/^[1-9][0-9]{0,29}$/.test(b.listingId)||b.channel==="amazon"&&(b.listingId!==b.externalSku||b.listingId.length>80))fail("Check listing identity.");
 local(shop,b);
 const list=rows(shop);
 if(list.length>=200)fail("Mapping limit reached (200).",409);
 if(list.some(r=>r.channel===b.channel&&(r.listingId===b.listingId&&r.externalSku===b.externalSku&&r.location===(b.location??"")||r.productId===b.productId&&r.variantId===(b.variantId??null))))fail("This local item or external stock row is already mapped in this channel.",409);
 list.push({id:crypto.randomUUID(),channel:b.channel,listingId:b.listingId,externalSku:b.externalSku,location:b.location??"",productId:b.productId,variantId:b.variantId??null,connectionRevision,createdAt:new Date().toISOString(),evidence:null});
 return reconciliationView(shop);
}
export function removeMapping(shop,id){const list=rows(shop),i=list.findIndex(r=>r.id===id);if(i<0)fail("Mapping unavailable.",404);list.splice(i,1);return reconciliationView(shop);}
export function mappingFor(shop,id){const row=shop.channelReconciliation?.find(x=>x.id===id);if(!row)fail("Mapping unavailable.",404);return structuredClone(row);}
export function recordObservation(shop,expected,connectionRevision,result,at=new Date().toISOString()){
 const r=shop.channelReconciliation?.find(x=>x.id===expected.id);
 if(!r||r.connectionRevision!==connectionRevision||JSON.stringify(r)!==JSON.stringify(expected))fail("Mapping or connection changed. Reload before checking.",409);
 if(result.id!==r.listingId||!Array.isArray(result.items))fail("External listing identity mismatch.",502);
 const matches=result.items.filter(x=>x.sku===r.externalSku&&(x.location||"")===r.location);
 if(matches.length!==1||!stock(matches[0].quantity))fail("External stock is missing or ambiguous. Select an exact SKU and warehouse.",409);
 const current=local(shop,r);
 r.evidence={checkedAt:at,externalStock:matches[0].quantity,localStock:current.stock,localVersion:current.version,difference:matches[0].quantity-current.stock};
 return reconciliationView(shop);
}
