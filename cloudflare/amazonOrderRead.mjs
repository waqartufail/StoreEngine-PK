// Amazon Orders v2026-01-01. Do not request buyer or recipient PII.
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const hosts={na:"https://sellingpartnerapi-na.amazon.com",eu:"https://sellingpartnerapi-eu.amazon.com",fe:"https://sellingpartnerapi-fe.amazon.com"};
const opts=()=>({redirect:"manual",signal:AbortSignal.timeout(12000)});
const safe=(s,n=150)=>typeof s==="string"?s.slice(0,n):"";
const orderId=s=>typeof s==="string"&&/^\d{3}-\d{7}-\d{7}$/.test(s);
const iso=s=>typeof s==="string"&&Number.isFinite(Date.parse(s))?new Date(s).toISOString():null;
const statusSet=new Set(["INVOICE_UNCONFIRMED","PENDING_AVAILABILITY","PENDING","UNSHIPPED","PARTIALLY_SHIPPED","SHIPPED","CANCELLED","UNFULFILLABLE"]);
export function projectOrder(o,c,expected){
 if(!orderId(o?.orderId)||expected&&o.orderId!==expected||o.salesChannel?.marketplaceId!==c.marketplaceId||o.salesChannel?.channelName!=="AMAZON"||!iso(o.createdTime)||!iso(o.lastUpdatedTime)||!Array.isArray(o.orderItems))fail("Amazon order identity or schema mismatch.",502);
 const status=o.fulfillment?.fulfillmentStatus;
 return {externalId:o.orderId,marketplaceId:c.marketplaceId,createdAt:iso(o.createdTime),updatedAt:iso(o.lastUpdatedTime),status:statusSet.has(status)?status:"Unknown",fulfilledBy:["AMAZON","MERCHANT"].includes(o.fulfillment?.fulfilledBy)?o.fulfillment.fulfilledBy:"Unknown",programs:Array.isArray(o.programs)?o.programs.slice(0,30).map(x=>safe(x,80)):[],itemsTruncated:o.orderItems.length>100,items:o.orderItems.slice(0,100).map(x=>({id:safe(x.orderItemId),sku:safe(x.product?.sellerSku),quantity:Number.isSafeInteger(x.quantityOrdered)&&x.quantityOrdered>=0?x.quantityOrdered:null,programs:Array.isArray(x.programs)?x.programs.slice(0,20).map(y=>safe(y,80)):[]})),packagesTruncated:Array.isArray(o.packages)&&o.packages.length>30,packages:(Array.isArray(o.packages)?o.packages:[]).slice(0,30).map(x=>({id:safe(x.packageReferenceId),carrier:safe(x.carrier,80),tracking:safe(x.trackingNumber,120),status:safe(x.packageStatus?.status,80)}))};
}
export async function amazonOrderRead(c,b,fetcher=fetch,now=Date.now()){
 if(!Object.hasOwn(hosts,c.region)||typeof c.marketplaceId!=="string")fail("Invalid Amazon connection.");
 const single=b.action==="lookup",incremental=b.action==="incremental",days=b.days??7;
 if(single?!orderId(b.externalId):incremental?(!iso(b.after)||!iso(b.before)||Date.parse(b.after)>=Date.parse(b.before)||Date.parse(b.before)>now-120000||Date.parse(b.before)-Date.parse(b.after)>31*86400000||b.page!=null&&(typeof b.page!=="string"||!b.page||b.page.length>8000)):b.action!=="recent"||!Number.isInteger(days)||days<1||days>30)fail("Enter a valid Amazon order ID or 1–30 day search window.");
 const a=await fetcher("https://api.amazon.com/auth/o2/token",{...opts(),method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"refresh_token",refresh_token:c.refreshToken,client_id:c.clientId,client_secret:c.clientSecret})});
 if(!a.ok)fail("Amazon authentication failed.",502);const token=(await a.json()).access_token;
 if(typeof token!=="string"||!token||token.length>8000||!/^[\x21-\x7e]+$/.test(token))fail("Amazon authentication failed.",502);
 const u=new URL(hosts[c.region]+"/orders/2026-01-01/orders"+(single?"/"+encodeURIComponent(b.externalId):""));u.searchParams.set("includedData","FULFILLMENT,PACKAGES");
 if(!single){u.searchParams.set("marketplaceIds",c.marketplaceId);u.searchParams.set(incremental?"lastUpdatedAfter":"createdAfter",incremental?b.after:new Date(now-days*86400000).toISOString());u.searchParams.set(incremental?"lastUpdatedBefore":"createdBefore",incremental?b.before:new Date(now-180000).toISOString());u.searchParams.set("maxResultsPerPage","25");if(incremental&&b.page)u.searchParams.set("paginationToken",b.page);}
 const res=await fetcher(u.href,{...opts(),headers:{"x-amz-access-token":token,"User-Agent":"Buildzy/1.0",Accept:"application/json"}});
 if(!res.ok)fail("Amazon order lookup failed (HTTP "+res.status+").",502);const body=await res.json();
 if(single)return {rows:[projectOrder(body.order,c,b.externalId)],more:false};
 if(!Array.isArray(body.orders)||body.orders.length>25)fail("Unexpected Amazon order response.",502);
 const page=body.pagination?.nextToken??null;if(page!==null&&(typeof page!=="string"||!page||page.length>8000))fail("Invalid Amazon pagination token.",502);return {rows:body.orders.map(x=>projectOrder(x,c)),more:!!page,...(incremental?{nextPage:page}:{})};
}
