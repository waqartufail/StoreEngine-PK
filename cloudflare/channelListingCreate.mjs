// New single-SKU seller listings. Start at ZERO stock: merchant must allocate
// stock separately. Category-specific provider attributes are merchant supplied.
import {amazonToken} from "./amazonChannelSync.mjs";
import {tiktokRequest} from "./tiktokWrites.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const channels=["amazon","tiktok"],hosts={na:"https://sellingpartnerapi-na.amazon.com",eu:"https://sellingpartnerapi-eu.amazon.com",fe:"https://sellingpartnerapi-fe.amazon.com"};
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const digits=x=>typeof x==="string"&&/^[1-9]\d{0,29}$/.test(x);
const token=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const sku=s=>typeof s==="string"&&/^[A-Za-z0-9._-]{1,80}$/.test(s);
function bounded(x,depth=0){if(depth>12)fail("Attribute nesting limit.");if(Array.isArray(x)){if(x.length>100)fail("Attribute array too long.");x.forEach(y=>bounded(y,depth+1));}else if(obj(x)){if(Object.keys(x).length>100)fail("Too many attributes.");for(const [k,v] of Object.entries(x)){if(!/^[A-Za-z0-9_-]{1,100}$/.test(k)||["__proto__","constructor","prototype"].includes(k))fail("Invalid attribute key.");bounded(v,depth+1);}}else if(typeof x==="string"&&x.length>10000||typeof x==="number"&&!Number.isFinite(x))fail("Invalid attribute value.");}
const list=s=>s.channelListingCreates??=[];
const products=s=>(s.products||[]).filter(p=>p.published!==false&&p.productType!=="bundle"&&p.productType!=="digital"&&!p.variants?.length);
export function listingCreateView(s,connections){return {channels:channels.map(id=>({id,connected:!!connections[id]})),products:products(s).map(p=>({id:p.id,name:p.name,sku:p.sku||"buildzy-"+s.id+"-"+p.id})),jobs:list(s).filter(j=>connections[j.channel]===j.connection).map(({connection,payload,...j})=>({...j,productType:payload.productType||payload.category_id}))};}
export function configureListingCreate(s,b,connections){
 if(b.action==="queue"){
  const channel=b.channel,connection=connections[channel],p=products(s).find(x=>x.id===b.productId),body=b.payload;
  if(!channels.includes(channel)||!connection||!p||b.confirm!==true||!obj(body)||JSON.stringify(body).length>30000)fail("Choose connected channel, single-SKU product and valid listing details.");
  bounded(body);const key=p.sku||"buildzy-"+s.id+"-"+p.id;if(!sku(key))fail("Product SKU must be a valid provider SKU.");
  if(list(s).length>=100||list(s).some(j=>j.channel===channel&&j.sku===key&&j.status!=="Cancelled"))fail("An existing submission or review for this SKU must be resolved externally.",409);
  let payload;
  if(channel==="amazon"){
   if(!token(body.productType)||!obj(body.attributes))fail("Enter Amazon product type and category attributes.");
   const a=structuredClone(body.attributes);
   // No arbitrary fulfillment channels, variation relationships or quantity.
   for(const k of ["fulfillment_availability","merchant_shipping_group","parentage_level","child_parent_sku_relationship","variation_theme"])if(Object.hasOwn(a,k))fail("Remove fulfillment/variation attributes; initial stock is managed by Buildzy.");
   a.fulfillment_availability=[{fulfillment_channel_code:"DEFAULT",quantity:0}];
   payload={productType:body.productType,requirements:"LISTING",attributes:a};
  }else{
   if(!digits(body.category_id)||!Array.isArray(body.main_images)||!body.main_images.length||body.main_images.length>9||body.main_images.some(x=>!obj(x)||typeof x.uri!=="string"||!/^tos-[A-Za-z0-9/_-]{1,300}$/.test(x.uri))||!Array.isArray(body.skus)||body.skus.length!==1)fail("Specify category, TikTok-uploaded image URIs and one SKU.");
   const row=body.skus[0];if(!obj(row)||!Array.isArray(row.inventory)||row.inventory.length!==1||!digits(row.inventory[0].warehouse_id)||!obj(row.price)||!(/^\d{1,9}(?:\.\d{1,2})?$/.test(row.price.amount||""))||Number(row.price.amount)<=0||!/^[A-Z]{3}$/.test(row.price.currency||""))fail("Enter exact TikTok warehouse and price.");
   // Allow category-required fields but not caller-controlled sale/backorder,
   // cross-platform, virtual bundle, SKU/stock or publish mode.
   const allowed=["category_id","category_version","brand_id","main_images","product_attributes","package_dimensions","package_weight","certifications","size_chart","manufacturer_ids","responsible_person_ids","product_compliance"];
   payload=Object.fromEntries(allowed.filter(k=>Object.hasOwn(body,k)).map(k=>[k,body[k]]));
   payload.title=String(p.name||"").slice(0,255);payload.description="<p>"+String(p.description||p.name||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").slice(0,10000)+"</p>";
   payload.save_mode="AS_DRAFT";payload.external_product_id=String(p.id);payload.skus=[{seller_sku:key,external_sku_id:String(p.id),price:{amount:row.price.amount,currency:row.price.currency},inventory:[{warehouse_id:row.inventory[0].warehouse_id,quantity:0}]}];
  }
  list(s).push({id:crypto.randomUUID(),channel,connection,productId:p.id,productVersion:p.version,sku:key,payload,status:"Queued",createdAt:new Date().toISOString()});
 }else if(b.action==="cancel"){const j=list(s).find(x=>x.id===b.id&&x.connection===connections[x.channel]);if(!j||j.status!=="Queued")fail("Only unsent submissions can be cancelled.",409);j.status="Cancelled";}
 else fail("Unknown listing action.");
 return listingCreateView(s,connections);
}
export function nextListingCreate(s,connections){return list(s).find(j=>j.status==="Queued"&&connections[j.channel]===j.connection)||null;}
export function reserveListingCreate(s,expected,connections){const j=nextListingCreate(s,connections);if(!j||JSON.stringify(j)!==JSON.stringify(expected))return null;j.status="Sending";j.attemptAt=new Date().toISOString();return structuredClone(j);}
export function listingCreateValid(s,a,connection){const j=list(s).find(x=>x.id===a.id),p=products(s).find(x=>x.id===a.productId);return !!j&&j.status==="Sending"&&j.attemptAt===a.attemptAt&&j.connection===connection&&!!p&&p.version===j.productVersion&&(p.sku||"buildzy-"+s.id+"-"+p.id)===j.sku;}
export function finishListingCreate(s,a,result){const j=list(s).find(x=>x.id===a.id&&x.connection===a.connection&&x.status==="Sending"&&x.attemptAt===a.attemptAt);if(j){j.status=result.status;j.reference=result.reference||"";j.issues=result.issues||[];}}
export async function executeListingCreate(c,a,guard,fetcher=fetch){
 if(a.channel==="amazon"){
  if(!Object.hasOwn(hosts,c.region))return {status:"Review"};const access=await amazonToken(c,fetcher),u=new URL(hosts[c.region]+"/listings/2021-08-01/items/"+encodeURIComponent(c.sellerId)+"/"+encodeURIComponent(a.sku));u.searchParams.set("marketplaceIds",c.marketplaceId);
  const opts={redirect:"manual",signal:AbortSignal.timeout(12000),headers:{"x-amz-access-token":access,"User-Agent":"Buildzy/1.0","Content-Type":"application/json"}};
  // Check for an existing listing first. Never use PUT to replace one.
  const existing=await fetcher(u.href,opts);if(existing.status!==404)return {status:"Review",issues:["Existing listing or unavailable identity check"]};
  u.searchParams.set("mode","VALIDATION_PREVIEW");const body=JSON.stringify(a.payload),preview=await fetcher(u.href,{...opts,method:"PUT",body});if(!preview.ok)return {status:"Review"};const v=await preview.json(),issues=(v.issues||[]).slice(0,20).map(x=>String(x.code||"")+" "+String(x.message||"").slice(0,200));if(v.sku!==a.sku||v.status!=="VALID"||(v.issues||[]).some(x=>x.severity==="ERROR")||!await guard())return {status:"Review",issues};
  u.searchParams.delete("mode");const r=await fetcher(u.href,{...opts,method:"PUT",body});if(!r.ok)return {status:"Review"};const x=await r.json();return x.sku===a.sku&&x.status==="ACCEPTED"&&typeof x.submissionId==="string"?{status:"Accepted",reference:x.submissionId,issues}:{status:"Review",issues};
 }
 if(a.channel==="tiktok"){
  if(!await guard())return {status:"Review"};const r=await tiktokRequest(c,"/product/202309/products",a.payload,fetcher);const d=r.data;return digits(d?.product_id)&&d.skus?.length===1&&d.skus[0].seller_sku===a.sku?{status:"Draft created",reference:d.product_id}:{status:"Review"};
 }
 return {status:"Review"};
}
