// Provider order observations; never persist buyer PII.
import {processChannelStock} from "./channelStockLedger.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
export const orderChannels=["tiktok","daraz","ebay"];
const safe=(x,n=150)=>typeof x==="string"?x.slice(0,n):"";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x)?x:Number.isSafeInteger(x)&&x>0?String(x):"";
const iso=x=>Number.isFinite(Date.parse(x))?new Date(x).toISOString():null;
const epoch=x=>Number.isSafeInteger(x)&&x>0&&x<4102444800?new Date(x*1000).toISOString():null;
const amount=(v,c)=>typeof c==="string"&&/^[A-Z]{3}$/.test(c)&&/^\d{1,12}(?:\.\d{1,6})?$/.test(String(v))?{amount:String(v),currency:c}:null;
const qty=x=>Number.isSafeInteger(x)&&x>=0?x:null;
const opts=()=>({redirect:"manual",signal:AbortSignal.timeout(12000)});
const enc=new TextEncoder();
const sorted=p=>Object.keys(p).sort().map(k=>k+p[k]).join("");
async function sign(secret,input){const k=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",k,enc.encode(input))),b=>b.toString(16).padStart(2,"0")).join("");}
async function json(r){if(!r.ok)fail("Provider order request failed (HTTP "+r.status+").",502);return r.json();}
function common(o){if(!o.externalId||!o.createdAt||!o.updatedAt||!o.status)fail("Order identity or timestamp requires review.",502);return o;}
export async function readOtherOrders(channel,c,window,fetcher=fetch,now=Date.now()){
 if(!orderChannels.includes(channel)||!iso(window.after)||!iso(window.before)||Date.parse(window.after)>=Date.parse(window.before)||Date.parse(window.before)>now||Date.parse(window.before)-Date.parse(window.after)>31*86400000)fail("Invalid order sync window.");
 if(channel==="tiktok"){
  const path="/order/202309/orders/search",p={app_key:c.appKey,shop_cipher:c.shopCipher,timestamp:String(Math.floor(now/1000)),page_size:"20",sort_field:"update_time",sort_order:"ASC"};
  if(window.page){if(typeof window.page!=="string"||window.page.length>8000)fail("Invalid TikTok continuation.");p.page_token=window.page;}
  const body=JSON.stringify({update_time_ge:Math.floor(Date.parse(window.after)/1000),update_time_lt:Math.floor(Date.parse(window.before)/1000)});
  p.sign=await sign(c.appSecret,c.appSecret+path+sorted(p)+body+c.appSecret);
  const data=await json(await fetcher("https://open-api.tiktokglobalshop.com"+path+"?"+new URLSearchParams(p),{...opts(),method:"POST",headers:{"x-tts-access-token":c.accessToken,"Content-Type":"application/json"},body}));
  if(data.code!==0||!Array.isArray(data.data?.orders)||data.data.orders.length>20)fail("TikTok order schema or authorization mismatch.",502);
  const rows=data.data.orders.map(o=>common({externalId:id(o.id),createdAt:epoch(o.create_time),updatedAt:epoch(o.update_time),status:safe(o.status),shippingType:safe(o.shipping_type),fulfillmentType:safe(o.fulfillment_type),itemsTruncated:!Array.isArray(o.line_items)||o.line_items.length>100,payment:amount(o.payment?.total_amount,o.payment?.currency),items:(Array.isArray(o.line_items)?o.line_items:[]).slice(0,100).map(x=>({id:id(x.id),sku:safe(x.seller_sku),quantity:qty(x.quantity)??1})),carrier:safe(o.shipping_provider),tracking:safe(o.tracking_number),packages:(Array.isArray(o.packages)?o.packages:[]).slice(0,20).map(x=>id(x.id)).filter(Boolean)}));
  const nextPage=data.data.next_page_token||null;if(nextPage!==null&&(typeof nextPage!=="string"||nextPage.length>8000||nextPage===window.page))fail("TikTok continuation requires review.",502);return {rows,nextPage};
 }
 const offset=window.page??0;if(!Number.isSafeInteger(offset)||offset<0||offset>100000)fail("Invalid continuation offset.");
 if(channel==="daraz"){
  const path="/orders/get",p={app_key:c.appKey,access_token:c.accessToken,timestamp:String(now),sign_method:"sha256",update_after:window.after,update_before:window.before,sort_by:"updated_at",sort_direction:"ASC",limit:"20",offset:String(offset)};
  p.sign=(await sign(c.appSecret,path+sorted(p))).toUpperCase();
  const data=await json(await fetcher("https://api.daraz.pk/rest"+path+"?"+new URLSearchParams(p),opts()));
  if(String(data.code)!=="0"||!Array.isArray(data.data?.orders)||data.data.orders.length>20)fail("Daraz order schema or authorization mismatch.",502);
  const rows=data.data.orders.map(o=>common({externalId:id(o.order_id),createdAt:iso(o.created_at),updatedAt:iso(o.updated_at),status:(Array.isArray(o.statuses)?o.statuses.map(x=>safe(x,60)).join(", "):safe(o.status)),payment:amount(o.price,o.currency),items:[],carrier:"",tracking:"",packages:[]}));
  const count=Number(data.data.countTotal);return {rows,nextPage:rows.length===20&&(Number.isFinite(count)?offset+20<count:true)?offset+20:null};
 }
 // eBay credential mode is fixed per connection; sandbox never deducts live stock.
 const u=new URL((c.environment==="production"?"https://api.ebay.com":"https://api.sandbox.ebay.com")+"/sell/fulfillment/v1/order");u.searchParams.set("filter","lastmodifieddate:["+window.after+".."+window.before+"]");u.searchParams.set("limit","20");u.searchParams.set("offset",String(offset));
 const data=await json(await fetcher(u.href,{...opts(),headers:{Authorization:"Bearer "+c.token,Accept:"application/json"}}));
 if(!Array.isArray(data.orders)||data.orders.length>20)fail("eBay order schema mismatch.",502);
 const rows=data.orders.map(o=>common({externalId:id(o.orderId),createdAt:iso(o.creationDate),updatedAt:iso(o.lastModifiedDate),status:safe(o.orderFulfillmentStatus),environment:c.environment==="production"?"production":"sandbox",paymentStatus:safe(o.orderPaymentStatus),cancelState:safe(o.cancelStatus?.cancelState),sellerShipping:Array.isArray(o.fulfillmentStartInstructions)&&o.fulfillmentStartInstructions.length===1&&o.fulfillmentStartInstructions[0].fulfillmentInstructionsType==="SHIP_TO"&&o.fulfillmentStartInstructions[0].ebaySupportedFulfillment===false,itemsTruncated:!Array.isArray(o.lineItems)||o.lineItems.length>100,payment:amount(o.pricingSummary?.total?.value,o.pricingSummary?.total?.currency),items:(Array.isArray(o.lineItems)?o.lineItems:[]).slice(0,100).map(x=>({id:id(x.lineItemId),sku:safe(x.sku),quantity:qty(x.quantity),fulfillmentStatus:safe(x.lineItemFulfillmentStatus)})),carrier:"",tracking:"",packages:[]}));
 return {rows,nextPage:rows.length===20&&Number.isSafeInteger(data.total)&&offset+20<data.total?offset+20:null};
}
const config=(shop,channel)=>((shop.otherOrderSync??={})[channel]??={enabled:false,revision:0,connection:"",cursor:null,window:null,status:"Disabled",lastAttempt:null,rows:[]});
export function otherOrderView(shop,connections){return {channels:orderChannels.map(channel=>{const c=shop.otherOrderSync?.[channel],connection=connections[channel];return {channel,connected:!!connection,enabled:c?.enabled===true,revision:c?.revision||0,status:c?.enabled&&c.connection!==connection?"Reconnect":c?.status||"Disabled",cursor:c?.cursor||null,lastAttempt:c?.lastAttempt||null,more:c?.window?.page!=null,rows:c&&connection&&c.connection===connection?c.rows:[]};})};}
export function configureOtherOrderSync(shop,b,connections,now=Date.now()){if(!orderChannels.includes(b.channel)||typeof b.enabled!=="boolean")fail("Choose a supported order channel.");const c=config(shop,b.channel),connection=connections[b.channel];if(c.revision!==b.revision)fail("Settings changed. Refresh.",409);if(b.enabled&&(!connection||b.confirm!==true))fail("Connect and confirm automatic retrieval.",409);if(c.connection!==connection){c.rows=[];c.window=null;c.cursor=null;c.lastAttempt=null;}if(b.enabled&&!c.cursor)c.cursor=new Date(now-7*86400000).toISOString();c.enabled=b.enabled;c.connection=connection||"";c.revision++;c.status=b.enabled?"Pending":"Disabled";return otherOrderView(shop,connections);}
export function nextOtherOrderSync(shop,connections,now=Date.now()){
 const candidates=orderChannels.flatMap(channel=>{const c=shop.otherOrderSync?.[channel],connection=connections[channel];if(!c?.enabled||!connection||connection!==c.connection||c.lastAttempt&&now-Date.parse(c.lastAttempt)<300000)return [];const window=c.window||{after:c.cursor,before:new Date(Math.min(now-180000,Date.parse(c.cursor)+30*86400000)).toISOString(),page:null};if(Date.parse(window.before)<=Date.parse(window.after))return [];return [{channel,connection,revision:c.revision,window,lastAttempt:c.lastAttempt}];});
 return candidates.sort((a,b)=>String(a.lastAttempt||"").localeCompare(String(b.lastAttempt||"")))[0]||null;
}
export function reserveOtherOrderSync(shop,expected,connections,now=Date.now()){const n=nextOtherOrderSync(shop,connections,now);if(!n||JSON.stringify(n)!==JSON.stringify(expected))return null;const c=config(shop,n.channel);c.window=n.window;c.lastAttempt=new Date(now).toISOString();c.status="Reading";return {...n,attemptAt:c.lastAttempt};}
export function finishOtherOrderSync(shop,a,result){const c=shop.otherOrderSync?.[a.channel];if(!c?.enabled||c.connection!==a.connection||c.revision!==a.revision||c.lastAttempt!==a.attemptAt)return;if(!result||result.nextPage!=null&&result.nextPage===a.window.page){c.status="Review";return;}const rows=new Map(c.rows.map(r=>[r.externalId,r]));for(const r of result.rows){const old=rows.get(r.externalId);if(!old||Date.parse(old.updatedAt)<=Date.parse(r.updatedAt))rows.set(r.externalId,{...(old?.updatedAt===r.updatedAt?old:{}),...r,...(old?.updatedAt===r.updatedAt&&old.detailObservedUpdate===r.updatedAt?{items:old.items,detailPackages:old.detailPackages}:{}),observedAt:new Date().toISOString()});}c.rows=[...rows.values()].sort((x,y)=>y.updatedAt.localeCompare(x.updatedAt)).slice(0,150);if(a.channel!=="daraz")processChannelStock(shop,a.channel,a.connection,result.rows);if(result.nextPage!=null){c.window={...a.window,page:result.nextPage};c.status="More pages";}else{c.cursor=new Date(Math.max(Date.parse(a.window.after)+1000,Date.parse(a.window.before)-120000)).toISOString();c.window=null;c.status="Observed";}}
