// New single-SKU seller listings. Start at ZERO stock: merchant must allocate
// stock separately. Category-specific provider attributes are merchant supplied.
import {amazonToken} from "./amazonChannelSync.mjs";
import {tiktokRequest} from "./tiktokWrites.mjs";
import {darazRequest} from "./orderDetails.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const channels=["amazon","tiktok","daraz"],hosts={na:"https://sellingpartnerapi-na.amazon.com",eu:"https://sellingpartnerapi-eu.amazon.com",fe:"https://sellingpartnerapi-fe.amazon.com"};
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const digits=x=>typeof x==="string"&&/^[1-9]\d{0,29}$/.test(x);
const token=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const sku=s=>typeof s==="string"&&/^[A-Za-z0-9._-]{1,80}$/.test(s);
function bounded(x,depth=0){if(depth>12)fail("Attribute nesting limit.");if(Array.isArray(x)){if(x.length>100)fail("Attribute array too long.");x.forEach(y=>bounded(y,depth+1));}else if(obj(x)){if(Object.keys(x).length>100)fail("Too many attributes.");for(const [k,v] of Object.entries(x)){if(!/^[A-Za-z0-9_-]{1,100}$/.test(k)||["__proto__","constructor","prototype"].includes(k))fail("Invalid attribute key.");bounded(v,depth+1);}}else if(typeof x==="string"&&x.length>10000||typeof x==="number"&&!Number.isFinite(x))fail("Invalid attribute value.");}
const list=s=>s.channelListingCreates??=[];
const products=s=>(s.products||[]).filter(p=>p.published!==false&&p.productType!=="bundle"&&p.productType!=="digital");
export function listingCreateView(s,connections){return {channels:channels.map(id=>({id,connected:!!connections[id]})),products:products(s).map(p=>({id:p.id,name:p.name,variants:(p.variants||[]).map(v=>({id:v.id,label:v.label,sku:v.sku||""})),sku:p.sku||"buildzy-"+s.id+"-"+p.id})),jobs:list(s).filter(j=>connections[j.channel]===j.connection).map(({connection,payload,...j})=>({...j,productType:payload.productType||payload.category_id}))};}
export function configureListingCreate(s,b,connections){
 if(b.action==="queue"){
  const channel=b.channel,connection=connections[channel],p=products(s).find(x=>x.id===b.productId),body=b.payload;
  if(!channels.includes(channel)||!connection||!p||b.confirm!==true||!obj(body)||JSON.stringify(body).length>30000)fail("Choose connected channel, single-SKU product and valid listing details.");
  bounded(body);const key=p.sku||"buildzy-"+s.id+"-"+p.id;if(!sku(key))fail("Product SKU must be a valid provider SKU.");
  if(list(s).length>=100||list(s).some(j=>j.channel===channel&&(j.productId===p.id||j.sku===key)&&j.status!=="Cancelled"))fail("An existing submission or review for this SKU must be resolved externally.",409);
  let payload;
  if(channel==="amazon"){
   if(!token(body.productType)||!obj(body.attributes))fail("Enter Amazon product type and category attributes.");
   if(p.variants?.length){
    if(!token(body.marketplaceId)||typeof body.variationTheme!=="string"||!/^[A-Za-z0-9_/. -]{1,100}$/.test(body.variationTheme)||!Array.isArray(body.variants)||body.variants.length!==p.variants.length||body.variants.length>30)fail("Enter marketplace, variation theme and each local variant.");
    const seen=new Set([key]),ids=new Set(),reserved=["fulfillment_availability","merchant_shipping_group","parentage_level","child_parent_sku_relationship","variation_theme"];
    const attrs=(source,parent)=>{if(!obj(source)||reserved.some(k=>Object.hasOwn(source,k)))fail("Remove managed fulfillment and relationship attributes.");const out=structuredClone(source);if(parent&&["purchasable_offer","list_price","fulfillment_availability"].some(k=>Object.hasOwn(out,k)))fail("Parent listing must not contain price or inventory.");out.parentage_level=[{value:parent?"parent":"child",marketplace_id:body.marketplaceId}];out.variation_theme=[{name:body.variationTheme,marketplace_id:body.marketplaceId}];out.child_parent_sku_relationship=[{child_relationship_type:"variation",marketplace_id:body.marketplaceId,...(parent?{}:{parent_sku:key})}];if(!parent)out.fulfillment_availability=[{fulfillment_channel_code:"DEFAULT",quantity:0}];return out;};
    const family=[{sku:key,attributes:attrs(body.attributes,true)},...body.variants.map(row=>{const v=p.variants.find(x=>x.id===row.variantId);if(!v||ids.has(v.id))fail("Select each local variant once.");const k=v.sku||key+"-"+v.id;if(!sku(k)||seen.has(k))fail("Invalid or duplicate child SKU.");ids.add(v.id);seen.add(k);return {sku:k,attributes:attrs(row.attributes,false)};})];
    payload={productType:body.productType,marketplaceId:body.marketplaceId,family};
   }else{
   const a=structuredClone(body.attributes);
   // No arbitrary fulfillment channels, variation relationships or quantity.
   for(const k of ["fulfillment_availability","merchant_shipping_group","parentage_level","child_parent_sku_relationship","variation_theme"])if(Object.hasOwn(a,k))fail("Remove fulfillment/variation attributes; initial stock is managed by Buildzy.");
   a.fulfillment_availability=[{fulfillment_channel_code:"DEFAULT",quantity:0}];
   payload={productType:body.productType,requirements:"LISTING",attributes:a};
   }
  }else if(channel==="daraz"){
   payload=darazCreatePayload(p,key,body);
  }else{
   if(!digits(body.category_id)||!Array.isArray(body.main_images)||!body.main_images.length||body.main_images.length>9||body.main_images.some(x=>!obj(x)||typeof x.uri!=="string"||!/^tos-[A-Za-z0-9/_-]{1,300}$/.test(x.uri))||!Array.isArray(body.skus)||body.skus.length!==(p.variants?.length||1)||body.skus.length>30)fail("Specify category, TikTok-uploaded images and every local SKU (maximum 30).");
   const rows=body.skus;for(const row of rows)if(!obj(row)||!Array.isArray(row.inventory)||row.inventory.length!==1||!digits(row.inventory[0].warehouse_id)||!obj(row.price)||!(/^\d{1,9}(?:\.\d{1,2})?$/.test(row.price.amount||""))||Number(row.price.amount)<=0||!/^[A-Z]{3}$/.test(row.price.currency||""))fail("Enter exact TikTok warehouse and price.");
   // Allow category-required fields but not caller-controlled sale/backorder,
   // cross-platform, virtual bundle, SKU/stock or publish mode.
   const allowed=["category_id","category_version","brand_id","main_images","product_attributes","package_dimensions","package_weight","certifications","size_chart","manufacturer_ids","responsible_person_ids","product_compliance"];
   payload=Object.fromEntries(allowed.filter(k=>Object.hasOwn(body,k)).map(k=>[k,body[k]]));
   payload.title=String(p.name||"").slice(0,255);payload.description="<p>"+String(p.description||p.name||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").slice(0,10000)+"</p>";
   payload.save_mode="AS_DRAFT";payload.external_product_id=String(p.id);const seen=new Set(),ids=new Set(),combinations=new Set();let dimensions=null;
   payload.skus=rows.map(row=>{const variant=p.variants?.length?p.variants.find(v=>v.id===row.variantId):null;
    if(p.variants?.length&&(!variant||ids.has(variant.id)))fail("Choose each local variant exactly once.");
    const sellerSku=variant?(variant.sku||key+"-"+variant.id):key;
    if(!sku(sellerSku)||seen.has(sellerSku))fail("Duplicate or invalid seller SKU.");seen.add(sellerSku);ids.add(variant?.id);
    const result={seller_sku:sellerSku,external_sku_id:variant?String(p.id)+"-"+variant.id:String(p.id),price:{amount:row.price.amount,currency:row.price.currency},inventory:[{warehouse_id:row.inventory[0].warehouse_id,quantity:0}]};
    if(variant){if(!Array.isArray(row.sales_attributes)||!row.sales_attributes.length||row.sales_attributes.length>3)fail("Provide category sales attributes for each variant.");
     const names=new Set();result.sales_attributes=row.sales_attributes.map(x=>{if(!obj(x)||typeof x.name!=="string"||!x.name.trim()||x.name.length>100||names.has(x.name.trim().toLowerCase())||(!digits(x.value_id)&&(typeof x.value_name!=="string"||!x.value_name.trim()||x.value_name.length>100))||(x.id!==undefined&&!digits(x.id)))fail("Invalid or duplicate sales attribute.");names.add(x.name.trim().toLowerCase());return {...(x.id?{id:x.id}:{}),name:x.name.trim(),...(digits(x.value_id)?{value_id:x.value_id}:{value_name:x.value_name.trim()})};});
     const dim=JSON.stringify([...names].sort());if(dimensions!==null&&dim!==dimensions)fail("All variants must share the same sales attribute dimensions.");dimensions=dim;
     const combo=JSON.stringify(result.sales_attributes.map(x=>[x.name.toLowerCase(),x.value_id||x.value_name.toLowerCase()]).sort((a,b)=>a[0].localeCompare(b[0])));if(combinations.has(combo))fail("Duplicate variant combination.");combinations.add(combo);
    }return result;});
  }
  const identities=payload.family?.map(x=>x.sku)||payload.expectedSkus||payload.skus?.map(x=>x.seller_sku)||[key];
  if(list(s).some(j=>j.channel===channel&&j.status!=="Cancelled"&&(j.payload.family?.map(x=>x.sku)||j.payload.expectedSkus||j.payload.skus?.map(x=>x.seller_sku)||[j.sku]).some(k=>identities.includes(k))))fail("A seller SKU is already in another listing submission.",409);
  list(s).push({id:crypto.randomUUID(),channel,connection,productId:p.id,productVersion:p.version,sku:key,payload,status:"Queued",createdAt:new Date().toISOString()});
 }else if(b.action==="publishDraft"){const j=list(s).find(x=>x.id===b.id&&x.channel==="tiktok"&&x.connection===connections.tiktok),p=j&&products(s).find(x=>x.id===j.productId);if(!j||j.status!=="Draft created"||!digits(j.reference)||!p||p.version!==j.productVersion||b.confirm!==true)fail("Choose an unchanged Buildzy-created draft and approve listing audit.",409);j.draftId=j.reference;j.operation="publishDraft";j.status="Queued";
 }else if(b.action==="cancel"){const j=list(s).find(x=>x.id===b.id&&x.connection===connections[x.channel]);if(!j||j.status!=="Queued")fail("Only unsent submissions can be cancelled.",409);j.status=j.operation==="publishDraft"?"Draft created":"Cancelled";if(j.operation==="publishDraft")delete j.operation;}
 else fail("Unknown listing action.");
 return listingCreateView(s,connections);
}
export function darazCreatePayload(p,key,b){
 const scalar=v=>typeof v==="string"&&v.length<=2000&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v),xml=v=>String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/\x27/g,"&apos;"),tag=(k,v)=>"<"+k+">"+xml(v)+"</"+k+">";
 if(!digits(b.category_id)||!obj(b.attributes)||!obj(b.sku_attributes)||!Array.isArray(b.images)||!b.images.length||b.images.length>8||b.images.some(v=>typeof v!=="string"||v.length>1000||!/^https:\/\/[A-Za-z0-9.-]+\/[A-Za-z0-9/?&=._%+-]+$/.test(v))||typeof b.price!=="string"||!/^\d{1,9}(?:\.\d{1,2})?$/.test(b.price)||Number(b.price)<=0)fail("Enter Daraz leaf category, hosted image URLs, attributes and PKR price.");
 const fields=(o,reserved)=>Object.entries(o).map(([k,v])=>{if(!/^[A-Za-z][A-Za-z0-9_]{0,60}$/.test(k)||reserved.some(x=>x.toLowerCase()===k.toLowerCase())||!scalar(v))fail("Invalid or reserved Daraz category attribute: "+k);return tag(k,v);}).join("");
 if(!scalar(b.attributes.brand)||!b.attributes.brand.trim()||!["package_length","package_width","package_height","package_weight","package_content"].every(k=>scalar(b.sku_attributes[k])&&b.sku_attributes[k].trim())||!["package_length","package_width","package_height","package_weight"].every(k=>Number.isFinite(Number(b.sku_attributes[k]))&&Number(b.sku_attributes[k])>0))fail("Actual brand and package measurements/content required.");
 const attributes=tag("name",String(p.name||"").slice(0,250))+tag("short_description",String(p.description||p.name||"").slice(0,2000))+fields(b.attributes,["name","short_description","delivery_option_sof","status","quantity","SellerSku"]);
 const reserved=["SellerSku","quantity","price","special_price","special_from_date","special_to_date","SkuId","ItemId","status","inventory","stock","warehouse"];
 const rows=p.variants?.length?b.variants:[{sku:key,price:b.price,sku_attributes:b.sku_attributes}];
 if(!Array.isArray(rows)||rows.length!==(p.variants?.length||1)||rows.length>30)fail("Provide every variant exactly once (maximum 30).");
 const keys=new Set(),ids=new Set();
 const skus=rows.map(r=>{const v=p.variants?.length?p.variants.find(x=>x.id===r.variantId):null;const k=v?(v.sku||key+"-"+v.id):r.sku;if(p.variants?.length&&(!v||ids.has(v.id))||!sku(k)||keys.has(k)||typeof r.price!=="string"||!/^\d{1,9}(?:\.\d{1,2})?$/.test(r.price)||Number(r.price)<=0||!obj(r.sku_attributes))fail("Invalid or duplicate variant SKU, price or attributes.");ids.add(v?.id);keys.add(k);return "<Sku>"+tag("SellerSku",k)+tag("quantity",0)+tag("price",r.price)+fields({...b.sku_attributes,...r.sku_attributes},reserved)+"</Sku>";}).join("");
 return {category_id:b.category_id,expectedSkus:[...keys],xml:"<?xml version=\"1.0\" encoding=\"UTF-8\"?><Request><Product>"+tag("PrimaryCategory",b.category_id)+"<Images>"+b.images.map(v=>tag("Image",v)).join("")+"</Images><Attributes>"+attributes+"</Attributes><Skus>"+skus+"</Skus></Product></Request>"};
}
export function nextListingCreate(s,connections){return list(s).find(j=>j.status==="Queued"&&connections[j.channel]===j.connection)||null;}
export function reserveListingCreate(s,expected,connections){const j=nextListingCreate(s,connections);if(!j||JSON.stringify(j)!==JSON.stringify(expected))return null;j.status="Sending";j.attemptAt=new Date().toISOString();return structuredClone(j);}
export function listingCreateValid(s,a,connection){const j=list(s).find(x=>x.id===a.id),p=products(s).find(x=>x.id===a.productId);return !!j&&j.status==="Sending"&&j.attemptAt===a.attemptAt&&j.connection===connection&&!!p&&p.version===j.productVersion&&(p.sku||"buildzy-"+s.id+"-"+p.id)===j.sku;}
export function finishListingCreate(s,a,result){const j=list(s).find(x=>x.id===a.id&&x.connection===a.connection&&x.status==="Sending"&&x.attemptAt===a.attemptAt);if(j){j.status=result.status;j.reference=result.reference||"";j.issues=result.issues||[];if(j.payload.family&&result.status==="Accepted"){j.familyReceipts=[...(j.familyReceipts||[]),{sku:j.payload.family[j.familyIndex||0].sku,reference:j.reference}];j.familyIndex=(j.familyIndex||0)+1;if(j.familyIndex<j.payload.family.length)j.status="Queued";}}}
function exactSkuSet(rows,expected){return Array.isArray(rows)&&rows.length===expected.length&&new Set(rows.map(v=>v.seller_sku)).size===rows.length&&rows.every(v=>expected.includes(v.seller_sku));}
export async function executeListingCreate(c,a,guard,fetcher=fetch){
 if(a.channel==="amazon"){
  if(a.payload.family){if(c.marketplaceId!==a.payload.marketplaceId)return {status:"Review"};const item=a.payload.family[a.familyIndex||0];if(!item)return {status:"Review"};a={...a,sku:item.sku,payload:{productType:a.payload.productType,requirements:"LISTING",attributes:item.attributes}};}
  if(!Object.hasOwn(hosts,c.region))return {status:"Review"};const access=await amazonToken(c,fetcher),u=new URL(hosts[c.region]+"/listings/2021-08-01/items/"+encodeURIComponent(c.sellerId)+"/"+encodeURIComponent(a.sku));u.searchParams.set("marketplaceIds",c.marketplaceId);
  const opts={redirect:"manual",signal:AbortSignal.timeout(12000),headers:{"x-amz-access-token":access,"User-Agent":"Buildzy/1.0","Content-Type":"application/json"}};
  // Check for an existing listing first. Never use PUT to replace one.
  const existing=await fetcher(u.href,opts);if(existing.status!==404)return {status:"Review",issues:["Existing listing or unavailable identity check"]};
  u.searchParams.set("mode","VALIDATION_PREVIEW");const body=JSON.stringify(a.payload),preview=await fetcher(u.href,{...opts,method:"PUT",body});if(!preview.ok)return {status:"Review"};const v=await preview.json(),issues=(v.issues||[]).slice(0,20).map(x=>String(x.code||"")+" "+String(x.message||"").slice(0,200));if(v.sku!==a.sku||v.status!=="VALID"||(v.issues||[]).some(x=>x.severity==="ERROR")||!await guard())return {status:"Review",issues};
  u.searchParams.delete("mode");const r=await fetcher(u.href,{...opts,method:"PUT",body});if(!r.ok)return {status:"Review"};const x=await r.json();return x.sku===a.sku&&x.status==="ACCEPTED"&&typeof x.submissionId==="string"?{status:"Accepted",reference:x.submissionId,issues}:{status:"Review",issues};
 }
 if(a.channel==="daraz"){if(!await guard())return {status:"Review"};const r=await darazRequest(c,"/product/create",{payload:a.payload.xml},fetcher,Date.now(),"POST"),x=r.data;return digits(String(x?.item_id||""))&&Array.isArray(x.sku_list)&&x.sku_list.length===(a.payload.expectedSkus||[a.sku]).length&&new Set(x.sku_list.map(v=>v.seller_sku)).size===x.sku_list.length&&x.sku_list.every(v=>(a.payload.expectedSkus||[a.sku]).includes(v.seller_sku)&&digits(String(v.sku_id||"")) )&&new Set(x.sku_list.map(v=>String(v.sku_id))).size===x.sku_list.length?{status:"Accepted",reference:String(x.item_id)}:{status:"Review"};}
 if(a.channel==="tiktok"){
  if(a.operation==="publishDraft"){if(!digits(a.draftId))return {status:"Review"};const p=(await tiktokRequest(c,"/product/202309/products/"+a.draftId,null,fetcher)).data;const expected=(a.payload.skus||[{seller_sku:a.sku}]).map(v=>v.seller_sku);if(p?.id!==a.draftId||p.status!=="DRAFT"||!exactSkuSet(p.skus,expected)||p.skus.some(sk=>!Array.isArray(sk.inventory)||sk.inventory.length!==1||sk.inventory[0].quantity!==0||Number(sk.inventory[0].backorder_quantity||0)!==0)||!await guard())return {status:"Review",reference:a.draftId};const r=await tiktokRequest(c,"/product/202509/products/"+a.draftId+"/partial_edit",{save_mode:"LISTING"},fetcher);return r.data?.product_id===a.draftId&&exactSkuSet(r.data?.skus,expected)?{status:"Submitted for audit",reference:a.draftId}:{status:"Review",reference:a.draftId};}
  if(!await guard())return {status:"Review"};const r=await tiktokRequest(c,"/product/202309/products",a.payload,fetcher);const d=r.data;return digits(d?.product_id)&&exactSkuSet(d.skus,(a.payload.skus||[{seller_sku:a.sku}]).map(v=>v.seller_sku))?{status:"Draft created",reference:d.product_id}:{status:"Review"};
 }
 return {status:"Review"};
}
