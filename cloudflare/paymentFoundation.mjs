import {gatewayConfigurationAllowed} from "../checkout-service/globalMarkets.mjs";
import {paymentAdapter,supportedModes} from "./paymentAdapters.mjs";
import {adapterId,catalogEntry} from "../checkout-service/paymentCatalog.mjs";
import {sandboxMethods,sandboxAvailable,providerCheckoutMode} from "./sandboxPayments.mjs";
// Merchant credentials are encrypted; platform encryption key stays in Worker secrets.
export function gatewayConfig(state,shop,method,body){
 const target=shop||state;
 if(shop&&!gatewayConfigurationAllowed(state,shop,"safepay")){if(method==="PUT")throw Object.assign(Error("Safepay is not enabled for your business country."),{status:409});return {configurationAllowed:false,enabled:false,connectionStatus:"Unavailable for business country"};}
 if(method==="PUT"){
  if(!["sandbox","live"].includes(body.environment)||typeof body.requestedEnabled!=="boolean")throw Object.assign(Error("Check gateway configuration."),{status:400});
  target.gatewayConfig={provider:"Safepay",environment:body.environment,requestedEnabled:body.requestedEnabled};
 }
 return {...(target.gatewayConfig||{provider:"Safepay",environment:"sandbox",requestedEnabled:false}),enabled:false,connectionStatus:"Adapter pending"};
}
export function paymentHistory(state,shop){
 if(shop)return shop.orders.map(o=>({id:o.id,createdAt:o.createdAt,purpose:"Order",method:o.paymentMethod,adapterId:o.gatewayPayment?.adapterId,amount:o.total,status:o.giftCardId?"Gift card paid":o.paymentVerified?(o.gatewayPayment?"Verified by Safepay (Sandbox)":"Verified manually"):o.isCod?"COD — collection not verified":"Pending verification",reference:o.paymentReference||"",orderStatus:o.status,refunded:(o.refunds||[]).reduce((n,r)=>n+r.amount,0)}));
 return state.stores.flatMap(s=>s.requestedPayment?[{id:s.id,store:s.name,purpose:s.requestedPlan||"Subscription",createdAt:s.requestedPayment.requestedAt,method:s.requestedPayment.label,adapterId:state.paymentProviders?.find(p=>"custom-"+p.id===s.requestedPayment.method)?.adapterId||s.requestedPayment.method,amount:s.requestedFee,status:"Submitted — not gateway verified",reference:s.requestedPayment.reference||""}]:[]);
}

// Registry holds non-secret integration specifications. No merchant-provided URL
// is fetched by this service. Only reviewed server adapters may execute payments.
const authTypes=["Bearer Token","API Key","Basic Authentication","OAuth 2.0","HMAC Signature"];
function registryError(message,status=400){throw Object.assign(Error(message),{status});}
function endpoint(value){if(!value)return "";try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.search||u.hash||value.length>500||u.port||!u.hostname.includes("."))throw Error();return u.href;}catch{registryError("Use an HTTPS API endpoint without credentials, query or fragment.");}}
function field(value,max){if(typeof value!=="string"||value.length>max)registryError("Invalid provider field.");return value.trim();}
const credentialEncoder=new TextEncoder();
async function sealPaymentCredentials(env,scope,id,environment,credentials){
 const secret=env?.PAYMENT_ENCRYPTION_SECRET;
 if(typeof secret!=="string"||secret.length<32)registryError("Platform payment encryption is not configured.",503);
 const key=await crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",credentialEncoder.encode(secret)),"AES-GCM",false,["encrypt"]);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:credentialEncoder.encode(JSON.stringify([scope,id,environment]))},key,credentialEncoder.encode(JSON.stringify(credentials)));
 const b64=v=>btoa(String.fromCharCode(...new Uint8Array(v)));
 return {iv:b64(iv),cipher:b64(cipher)};
}
export async function openPaymentCredentials(shop,p,env){
 if(!p.credentialVault)registryError("Save credentials first.",409);
 const secret=env.PAYMENT_ENCRYPTION_SECRET;
 if(typeof secret!=="string"||secret.length<32)registryError("Platform payment encryption is not configured.",503);
 const key=await crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",credentialEncoder.encode(secret)),"AES-GCM",false,["decrypt"]);
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 let credentials;
 try{credentials=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(p.credentialVault.iv),additionalData:credentialEncoder.encode(JSON.stringify([shop?String(shop.id):"platform",p.id,p.environment]))},key,bytes(p.credentialVault.cipher))));}catch{registryError("Cannot decrypt credentials. Re-enter credentials.",409);}
 return credentials;
}
export async function testPaymentProvider(state,shop,body,env,fetcher=fetch){
 const p=(shop||state).paymentProviders?.find(x=>x.id===body.id);
 if(!p||p.removedAt||shop&&!gatewayConfigurationAllowed(state,shop,adapterId(p))||adapterId(p)!=="safepay")registryError("Connection test requires an implemented adapter.",400);
 const credentials=await openPaymentCredentials(shop,p,env);
 await paymentAdapter(p,credentials,fetcher).testConnection();
 return {authenticated:true,environment:p.environment,checkedAt:new Date().toISOString(),message:"Secret key authenticated. Full checkout and capture verification require a Sandbox payment test."};
}
import {assertGatewayCapacity} from "../checkout-service/tierLimits.mjs";
export async function paymentProviders(state,shop,method,body,env){
 const target=shop||state;
 const rows=target.paymentProviders||[];
 if(method==="GET"){const enabled=new Set(shop&&env?sandboxMethods(shop,env,state).map(p=>p.providerId):[]);return rows.filter(r=>!r.removedAt).map(({credentialVault,...r})=>({...r,adapterId:adapterId(r),checkoutMode:providerCheckoutMode(r),adapterStatus:catalogEntry(adapterId(r))?.status||"review-required",supportedCheckoutModes:shop?supportedModes(r,env):[],capabilities:catalogEntry(adapterId(r))?.capabilities||[],configurationAllowed:!shop||gatewayConfigurationAllowed(state,shop,adapterId(r)),credentialsConfigured:!!credentialVault,enabled:enabled.has(r.id),connectionStatus:shop&&!gatewayConfigurationAllowed(state,shop,adapterId(r))?"Disabled by Executive for this country":enabled.has(r.id)?"DEV Sandbox enabled":credentialVault?"Credentials saved — inactive":"Credentials required"}));}
 if(method==="PUT"){
  if(body.action==="remove"){if(typeof body.id!=="string"||!body.id)registryError("Select a payment gateway.");const existing=rows.find(r=>r.id===body.id);if(existing&&!existing.removedAt&&body.updatedAt!==undefined&&existing.updatedAt!==body.updatedAt)registryError("Gateway changed. Reload before removing it.",409);if(!shop&&state.stores?.some(s=>(s.subscriptionPayments?.some(p=>p.providerId===body.id&&["creating","pending","review"].includes(p.status))||s.subscriptionRenewal?.contract?.providerId===body.id&&!["Cancelled","Ended"].includes(s.subscriptionRenewal.contract.status))))registryError("Resolve pending subscription payments before removing this gateway.",409);if(existing&&!existing.removedAt){const referenced=!!shop&&(shop.sandboxPayments?.some(x=>x.providerId===body.id)||shop.orders?.some(x=>x.gatewayPayment?.providerId===body.id));target.paymentProviders=referenced?rows.map(r=>r.id===body.id?{...r,requestedEnabled:false,removedAt:new Date().toISOString()}:r):rows.filter(r=>r.id!==body.id);if(shop)shop.version=(shop.version||0)+1;}return paymentProviders(state,shop,"GET",{},env);}
  if(body.action!=="save"||!["sandbox","live"].includes(body.environment)||!authTypes.includes(body.auth)||typeof body.requestedEnabled!=="boolean")registryError("Check provider configuration.");
  const id=body.id||crypto.randomUUID(),old=rows.find(r=>r.id===id);
  if(old&&!old.removedAt&&body.updatedAt!==undefined&&old.updatedAt!==body.updatedAt)registryError("Gateway changed. Reload before saving.",409);
  if(body.id&&(!old||old.removedAt))registryError("Provider unavailable.",404);
  if(old&&!shop&&state.stores?.some(s=>(s.subscriptionPayments?.some(p=>p.providerId===id&&["creating","pending","review"].includes(p.status))||s.subscriptionRenewal?.contract?.providerId===id&&!["Cancelled","Ended"].includes(s.subscriptionRenewal.contract.status))))registryError("Resolve pending subscription payments before changing this gateway.",409);
  if(!old&&rows.filter(r=>!r.removedAt).length>=30)registryError("Maximum 30 integration specifications.",409);
  const name=field(body.name,64);if(!name||rows.some(r=>!r.removedAt&&r.id!==id&&r.name.toLowerCase()===name.toLowerCase()))registryError("Enter a unique provider name.");
  const chosenAdapter=body.adapterId??(old?adapterId(old):adapterId({name}));
  if(!catalogEntry(chosenAdapter))registryError("Unknown payment adapter.");
  if(old&&adapterId(old)!==chosenAdapter)registryError("Create a new configuration to change adapters.",409);
  if(shop&&!gatewayConfigurationAllowed(state,shop,chosenAdapter)&&(!old||body.requestedEnabled))registryError("This gateway is not enabled by Executive for your business country.",409);
  const checkoutMode=body.checkoutMode??old?.checkoutMode??"hosted";
  if(!["hosted","embedded"].includes(checkoutMode))registryError("Select Hosted or Embedded checkout.");
  const mapping={};
  for(const k of ["amount","currency","orderReference","transactionId","status","paidAmount","paidCurrency","paidReference"]) {
   const v=field(body.mapping?.[k]||"",120);
   if(v&&!/^[A-Za-z_][A-Za-z0-9_-]*(\.[A-Za-z_][A-Za-z0-9_-]*)*$/.test(v))registryError("Use simple dot-separated mapping fields.");
   mapping[k]=v;
  }
  if(old&&shop?.sandboxPayments?.some(p=>p.providerId===id&&["creating","pending","review"].includes(p.status))&&(body.environment!==old.environment||name!==old.name||body.credentials!==undefined||body.clearCredentials===true))registryError("Resolve pending sandbox payments before changing provider credentials or identity.",409);
  let credentialVault=old?.environment===body.environment?old.credentialVault:undefined;
  if(body.credentials!==undefined){const v=body.credentials;if(!v||typeof v!=="object"||Array.isArray(v))registryError("Invalid credentials.");const credentials={};for(const k of ["apiKey","secretKey","webhookSecret"]){if(v[k]!==undefined&&v[k]!==""){if(typeof v[k]!=="string"||! /^[\x21-\x7e]{1,2048}$/.test(v[k]))registryError("Invalid credential format.");credentials[k]=v[k];}}if(!credentials.apiKey||!credentials.secretKey)registryError("Enter both API key and secret key.");credentialVault=await sealPaymentCredentials(env,shop?String(shop.id):"platform",id,body.environment,credentials);}
  if(body.clearCredentials===true)credentialVault=undefined;
  const merchantAccountId=field(body.merchantAccountId??old?.merchantAccountId??"",80);if(merchantAccountId&&!/^[A-Za-z0-9_-]+$/.test(merchantAccountId))registryError("Invalid merchant account ID.");
  const connectionVerifiedAt=old&&old.environment===body.environment&&body.credentials===undefined&&body.clearCredentials!==true&&String(old.merchantAccountId||"")===merchantAccountId?old.connectionVerifiedAt:null;
  const record={connectionVerifiedAt,credentialVault,id,name,...(merchantAccountId?{merchantAccountId}:{}),adapterId:chosenAdapter,environment:body.environment,auth:body.auth,checkoutMode,requestedEnabled:body.requestedEnabled,createUrl:endpoint(body.createUrl),verifyUrl:endpoint(body.verifyUrl),refundUrl:endpoint(body.refundUrl),mapping,updatedAt:new Date(Math.max(Date.now(),(Date.parse(old?.updatedAt)||0)+1)).toISOString()};
  if(shop)assertGatewayCapacity(shop,rows,old);
  target.paymentProviders=[...rows.filter(r=>r.id!==id),record];if(shop)shop.version=(shop.version||0)+1;
  return paymentProviders(state,shop,"GET",{},env);
 }
 registryError("Unavailable.",404);
}

// Read-only reconciliation view; external settlement confirmation is not inferred.
export function reconciliation(shop){
 const rows=shop.orders.filter(o=>!o.isCod&&!o.giftCardId).map(o=>({orderId:o.id,method:o.paymentMethod,reference:o.paymentReference||"",expected:o.total,verified:!!o.paymentVerified,refunded:(o.refunds||[]).reduce((n,r)=>n+Number(r.amount||0),0),status:o.status,gatewayVerified:!!o.gatewayPayment&&!!o.paymentVerified}));
 const counts=new Map();for(const r of rows){if(r.reference){const k=r.method+":"+r.reference.trim().toLowerCase();counts.set(k,(counts.get(k)||0)+1);}}
 return rows.map(r=>({...r,duplicateReference:!!r.reference&&counts.get(r.method+":"+r.reference.trim().toLowerCase())>1,settlementStatus:"Not reconciled with provider"}));
}
