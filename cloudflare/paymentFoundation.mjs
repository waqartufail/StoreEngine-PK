// Credentials are provisioned as Worker secrets, never stored in the workspace.
export function gatewayConfig(state,shop,method,body){
 const target=shop||state;
 if(method==="PUT"){
  if(!["sandbox","live"].includes(body.environment)||typeof body.requestedEnabled!=="boolean")throw Object.assign(Error("Check gateway configuration."),{status:400});
  target.gatewayConfig={provider:"Safepay",environment:body.environment,requestedEnabled:body.requestedEnabled};
 }
 return {...(target.gatewayConfig||{provider:"Safepay",environment:"sandbox",requestedEnabled:false}),enabled:false,connectionStatus:"Adapter pending"};
}
export function paymentHistory(state,shop){
 if(shop)return shop.orders.map(o=>({id:o.id,createdAt:o.createdAt,purpose:"Order",method:o.paymentMethod,amount:o.total,status:o.giftCardId?"Gift card paid":o.paymentVerified?"Verified manually":o.isCod?"COD — collection not verified":"Pending verification",reference:o.paymentReference||"",orderStatus:o.status,refunded:(o.refunds||[]).reduce((n,r)=>n+r.amount,0)}));
 return state.stores.flatMap(s=>s.requestedPayment?[{id:s.id,store:s.name,purpose:s.requestedPlan||"Subscription",createdAt:s.requestedPayment.requestedAt,method:s.requestedPayment.label,amount:s.requestedFee,status:"Submitted — not gateway verified",reference:s.requestedPayment.reference||""}]:[]);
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
export async function paymentProviders(state,shop,method,body,env){
 const target=shop||state;
 const rows=target.paymentProviders||[];
 if(method==="GET")return rows.map(({credentialVault,...r})=>({...r,credentialsConfigured:!!credentialVault,enabled:false,connectionStatus:credentialVault?"Credentials saved — adapter pending":"Adapter review required"}));
 if(method==="PUT"){
  if(body.action==="remove"){target.paymentProviders=rows.filter(r=>r.id!==body.id);return paymentProviders(state,shop,"GET",{});}
  if(body.action!=="save"||!["sandbox","live"].includes(body.environment)||!authTypes.includes(body.auth)||typeof body.requestedEnabled!=="boolean")registryError("Check provider configuration.");
  const id=body.id||crypto.randomUUID(),old=rows.find(r=>r.id===id);
  if(body.id&&!old)registryError("Provider unavailable.",404);
  if(!old&&rows.length>=30)registryError("Maximum 30 integration specifications.",409);
  const name=field(body.name,64);if(!name||rows.some(r=>r.id!==id&&r.name.toLowerCase()===name.toLowerCase()))registryError("Enter a unique provider name.");
  const mapping={};
  for(const k of ["amount","currency","orderReference","transactionId","status","paidAmount","paidCurrency","paidReference"]) {
   const v=field(body.mapping?.[k]||"",120);
   if(v&&!/^[A-Za-z_][A-Za-z0-9_-]*(\.[A-Za-z_][A-Za-z0-9_-]*)*$/.test(v))registryError("Use simple dot-separated mapping fields.");
   mapping[k]=v;
  }
  let credentialVault=old?.environment===body.environment?old.credentialVault:undefined;
  if(body.credentials!==undefined){const v=body.credentials;if(!v||typeof v!=="object"||Array.isArray(v))registryError("Invalid credentials.");const credentials={};for(const k of ["apiKey","secretKey","webhookSecret"]){if(v[k]!==undefined&&v[k]!==""){if(typeof v[k]!=="string"||! /^[\\x21-\\x7e]{1,2048}$/.test(v[k]))registryError("Invalid credential format.");credentials[k]=v[k];}}if(!credentials.apiKey||!credentials.secretKey)registryError("Enter both API key and secret key.");credentialVault=await sealPaymentCredentials(env,shop?String(shop.id):"platform",id,body.environment,credentials);}
  if(body.clearCredentials===true)credentialVault=undefined;
  const record={credentialVault,id,name,environment:body.environment,auth:body.auth,requestedEnabled:body.requestedEnabled,createUrl:endpoint(body.createUrl),verifyUrl:endpoint(body.verifyUrl),refundUrl:endpoint(body.refundUrl),mapping,updatedAt:new Date().toISOString()};
  target.paymentProviders=[...rows.filter(r=>r.id!==id),record];
  return paymentProviders(state,shop,"GET",{});
 }
 registryError("Unavailable.",404);
}

// Read-only reconciliation view; external settlement confirmation is not inferred.
export function reconciliation(shop){
 const rows=shop.orders.filter(o=>!o.isCod&&!o.giftCardId).map(o=>({orderId:o.id,method:o.paymentMethod,reference:o.paymentReference||"",expected:o.total,verified:!!o.paymentVerified,refunded:(o.refunds||[]).reduce((n,r)=>n+Number(r.amount||0),0),status:o.status}));
 const counts=new Map();for(const r of rows){if(r.reference){const k=r.method+":"+r.reference.trim().toLowerCase();counts.set(k,(counts.get(k)||0)+1);}}
 return rows.map(r=>({...r,duplicateReference:!!r.reference&&counts.get(r.method+":"+r.reference.trim().toLowerCase())>1,settlementStatus:"Not reconciled with provider"}));
}
