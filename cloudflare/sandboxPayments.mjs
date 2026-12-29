import {gatewayConfigurationAllowed} from "../checkout-service/globalMarkets.mjs";
import {adapterCapture,executableProvider,sandboxRuntime} from "./paymentAdapters.mjs";
import {safepayOrderReference} from "./safepayEvidence.mjs";
import {adapterId,catalogEntry,checkoutMode,gatewaySupportsMarket} from "../checkout-service/paymentCatalog.mjs";
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
export const sandboxAvailable=sandboxRuntime;
// Only the canonical DEV origin or this store's registered active HTTPS domain may receive a payment return.
export function sandboxCheckoutOrigin(shop,env,origin){
 if(!sandboxAvailable(env))return "";
 if(origin===env.PAGES_ORIGIN)return origin;
 const addon=shop?.domainAddon,regional=(addon?.regionalDomains||[]).find(r=>r.status==="Active"&&!r.cleanedAt&&origin==="https://"+r.hostname),domain=regional||addon?.domain;
 if(domain?.status!=="Active"||!(env.CUSTOM_DOMAIN_SELF_SERVICE==="true"||addon.license?.status==="Approved")||typeof domain.hostname!=="string"||!domain.hostname)return "";
 try{const expected=new URL("https://"+domain.hostname);if(expected.host!==domain.hostname||expected.pathname!=="/"||expected.username||expected.password||expected.search||expected.hash)return "";return origin===expected.origin?origin:"";}catch{return "";}
}
export const sandboxName=p=>p.name+" (Sandbox)";
export const providerCheckoutMode=checkoutMode;
export function sandboxMethods(shop,env,state={}){
 if(!sandboxAvailable(env))return [];
 return (shop.paymentProviders||[]).filter(p=>gatewayConfigurationAllowed(state,shop,adapterId(p))&&executableProvider(p,env)&&!shop.config.payments.some(x=>x.name===sandboxName(p))).map(p=>({name:sandboxName(p),kind:"gateway",providerId:p.id,adapterId:adapterId(p),countries:catalogEntry(adapterId(p)).countries,currencies:catalogEntry(adapterId(p)).currencies,checkoutMode:providerCheckoutMode(p),enabled:true,details:"Test payment on "+p.name+". No real charge."}));
}
export function sandboxQuote(shop,state,input,provider,checkout,prepare=()=>{}){
 const copy=structuredClone(shop),working={...state,stores:state.stores.map(s=>s.id===shop.id?copy:s)};
 const original=copy.config.payments;
 copy.config.payments=[...original,{name:sandboxName(provider),enabled:true,kind:"online",marketGateway:true}];
 prepare(copy,input);
 const placed=checkout(copy,working,{...input,paymentMethod:sandboxName(provider),paymentReference:"Sandbox verification pending"});
 copy.config.payments=original;
 return {copy,working,placed};
}
export function beginSandboxPayment(shop,state,input,provider,access,checkout,prepare){
 if(!/^[a-f0-9-]{36}$/i.test(access||"")||!gatewaySupportsMarket(adapterId(provider),input.country,"PKR")||input.giftCardCode||input.expectedTotal<=0)fail("Sandbox checkout supports positive PKR orders without gift cards.",400);
 shop.sandboxPayments??=[];
 const prior=shop.sandboxPayments.find(p=>p.id===input.requestId);
 if(prior){if(prior.access!==access||prior.providerId!==provider.id)fail("Payment request unavailable.",404);return {session:prior,created:false};}
 if(shop.orders.some(o=>o.requestId===input.requestId))fail("Order already exists.");
 if(shop.sandboxPayments.filter(p=>p.status==="creating"||p.status==="pending").length>=50)fail("Too many pending sandbox payments.",429);
 if(shop.sandboxPayments.length>=200)fail("Sandbox payment history is full.",409);
 const {placed}=sandboxQuote(shop,state,input,provider,checkout,prepare);
 const amount=Math.round(placed.total*100);
 if(!Number.isSafeInteger(amount)||amount<=0)fail("Invalid sandbox amount.",400);
 const session={id:input.requestId,access,storeId:String(shop.id),providerId:provider.id,adapterId:adapterId(provider),environment:"sandbox",checkoutMode:providerCheckoutMode(provider),amount,currency:"PKR",status:"creating",input,createdAt:new Date().toISOString()};
 shop.sandboxPayments.push(session);return {session,created:true};
}
export function findSandboxPayment(shop,id,access){
 const p=shop.sandboxPayments?.find(p=>p.id===id);
 if(!p||p.access!==access)fail("Payment request unavailable.",404);
 return p;
}
// A hosted return may lose browser storage. Match the exact existing store payment
// and tracker, but do not disclose receipt/customer data without the original access key.
export function findSandboxReturn(shop,id,tracker){
 if(typeof tracker!=="string"||!/^track_[a-zA-Z0-9-]{1,100}$/.test(tracker))fail("Payment request unavailable.",404);
 const p=shop.sandboxPayments?.find(p=>p.id===id&&p.transactionId===tracker);
 if(!p)fail("Payment request unavailable.",404);
 return p;
}
export function finishSandboxPayment(shop,state,session,provider,data,checkout,prepare,event,apiKey){
 if(session.status==="paid"||session.status==="review")return session;
 if(session.status!=="pending")return session;
 const evidence=adapterCapture(provider,session,data,apiKey,event);
 if(!evidence)return session;
 // Run checkout against a private clone: a failed inventory/price check must not partially modify the store.
 let result;
 try{if(shop.orders.some(o=>o.requestId===session.id))fail("Order reference already used.");result=sandboxQuote(shop,state,session.input,provider,checkout,prepare);if(Math.round(result.placed.total*100)!==session.amount)fail("Order total changed.");}catch{session.status="review";session.captureId=evidence.captureId;session.verifiedAt=new Date().toISOString();delete session.input;return session;}
 const {copy,working,placed}=result;
 placed.paymentVerified=true;placed.paymentReference=session.transactionId;placed.gatewayPayment={providerId:provider.id,adapterId:adapterId(provider),environment:"sandbox",tracker:session.transactionId,captureId:evidence.captureId};
 const completed=copy.sandboxPayments.find(p=>p.id===session.id);completed.status="paid";completed.captureId=evidence.captureId;completed.orderId=placed.id;completed.verifiedAt=new Date().toISOString();delete completed.input;
 state.stores[state.stores.findIndex(s=>s.id===shop.id)]=copy;state.nextOrder=working.nextOrder;
 return completed;
}
export function sandboxStatus(shop,session,allowReceipt=true){
 const order=allowReceipt&&session.status==="paid"?shop.orders.find(o=>o.id===session.orderId):null;
 return {status:session.status,order:order?Object.fromEntries(["id","orderNumber","createdAt","status","address","city","items","total","shipping","tax","country","fulfillment","subtotal","newsletterDiscount","couponDiscount","couponCode","loyaltyDiscount","loyaltyPoints","paymentMethod","trackingCode","giftCardAmount"].map(k=>[k,order[k]])):null};
}

// Resume an existing embedded tracker only before card authentication has begun.
// A browser access key and trusted storefront origin are also required by the caller.
export function canResumeEmbedded(session,data,merchant){
 const t=data?.tracker&&typeof data.tracker==="object"?data.tracker:data;
 const client=typeof t?.client==="string"?t.client:t?.client?.api_key;
 const ref=safepayOrderReference(t);
 const quote=t?.purchase_totals?.quote_amount;
 const next=t?.next_actions?.[t.intent]?.kind;
 return session?.checkoutMode==="embedded"&&session.status==="pending"&&!session.embeddedSubmitted&&!!merchant&&client===merchant&&t?.token===session.transactionId&&t.environment==="sandbox"&&t.state==="TRACKER_STARTED"&&t.mode==="payment"&&ref===session.id&&quote?.amount===session.amount&&quote?.currency===session.currency&&["PAYER_AUTH_SETUP","GENERATE_CAPTURE_CONTEXT"].includes(next)&&!t.charge?.capture?.token&&!t.charge?.authorization?.token&&!t.charge?.auth?.token;
}
