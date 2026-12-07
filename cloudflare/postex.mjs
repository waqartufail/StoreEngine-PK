const enc=new TextEncoder(),dec=new TextDecoder();
function fail(message,status=400){throw Object.assign(Error(message),{status});}
async function key(env){
 if(typeof env.POSTEX_ENCRYPTION_SECRET!=="string"||env.POSTEX_ENCRYPTION_SECRET.length<32)fail("Courier encryption secret is not configured.",503);
 return crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",enc.encode(env.POSTEX_ENCRYPTION_SECRET)),"AES-GCM",false,["encrypt","decrypt"]);
}
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export async function sealToken(env,shopId,token){
 if(typeof token!=="string"||!/^[\x21-\x7e]{1,4096}$/.test(token))fail("Enter a valid PostEx token.");
 const iv=crypto.getRandomValues(new Uint8Array(12));
 return {iv:b64(iv),cipher:b64(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode("postex:"+shopId)},await key(env),enc.encode(token)))};
}
export async function openToken(env,shop){
 if(!shop.postExSecret)fail("PostEx token not configured.",409);
 return dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(shop.postExSecret.iv),additionalData:enc.encode("postex:"+shop.id)},await key(env),bytes(shop.postExSecret.cipher)));
}
export function bookingPayload(shop,o){
 const courier=shop.config.couriers.find(c=>c.name==="PostEx"&&c.enabled);
 const phone=String(o.phone||"").replace(/\D/g,"").replace(/^0092/,"0").replace(/^92/,"0");
 if(!courier?.pickupCode||!/^03\d{9}$/.test(phone))fail("Configure pickup code and a valid Pakistani mobile number.",409);
 const items=o.items.filter(i=>i.productType!=="digital");
 if(!items.length)fail("No physical items to ship.",409);
 return {cityName:o.city,customerName:o.customerName,customerPhone:phone,deliveryAddress:o.address,invoiceDivision:1,invoicePayment:o.isCod?o.total:0,items:items.reduce((n,i)=>n+i.quantity,0),orderDetail:items.map(i=>i.productName+" x "+i.quantity).join(", "),orderRefNumber:"NW-"+shop.id+"-"+o.id,orderType:"Normal",transactionNotes:"",pickupAddressCode:courier.pickupCode};
}
export async function createBooking(token,payload,fetcher=fetch){
 const response=await fetcher("https://api.postex.pk/services/integration/api/order/v3/create-order",{method:"POST",headers:{token,"Content-Type":"application/json"},body:JSON.stringify(payload),redirect:"manual",signal:AbortSignal.timeout(12000)});
 if(!response.ok)return null;
 const data=await response.json(),n=data?.dist?.trackingNumber;
 return String(data.statusCode)==="200"&&typeof n==="string"&&n.trim()&&n.length<=120?n.trim():null;
}

 // Read-only tracking. Preserve provider status separately from merchant order state.
export async function trackPostEx(token,tracking,fetcher=fetch){
 if(typeof tracking!=="string"||!/^[-A-Za-z0-9]{1,120}$/.test(tracking))fail("Invalid tracking number.");
 const response=await fetcher("https://api.postex.pk/services/integration/api/order/v1/track-order/"+encodeURIComponent(tracking),{headers:{token},redirect:"manual",signal:AbortSignal.timeout(12000)});
 if(!response.ok)fail("Courier tracking unavailable.",502);
 const data=await response.json(),row=data?.dist;
 if(String(data?.statusCode)!=="200"||row?.trackingNumber!==tracking)fail("Tracking identity mismatch.",409);
 const status=row.transactionStatus||row.transactionStatusMessage;
 if(typeof status!=="string"||!status.trim()||status.length>160)fail("Tracking status unavailable.",502);
 return {status:status.trim()};
}
