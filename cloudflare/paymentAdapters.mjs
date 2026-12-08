import {adapterId,catalogEntry,checkoutMode} from "../checkout-service/paymentCatalog.mjs";
import {safepayClient,hostedCheckoutUrl} from "./safepayCheckout.mjs";
import {signedSafepayEvent,validateSuccessEvent,safepayTrackerDiagnostic,verifiedSafepayCapture} from "./safepayEvidence.mjs";
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
export const sandboxRuntime=env=>env?.PAGES_ORIGIN==="https://storeengine-dev-web.pages.dev"&&env?.FIREBASE_PROJECT_ID==="buildzy-dev"&&typeof env?.PAYMENT_ENCRYPTION_SECRET==="string"&&env.PAYMENT_ENCRYPTION_SECRET.length>=32;
export function supportedModes(provider,env){
 const item=catalogEntry(adapterId(provider));
 return sandboxRuntime(env)&&provider?.environment==="sandbox"&&item?.status==="sandbox-test"?item.modes:[];
}
export function executableProvider(provider,env){return !!(provider?.requestedEnabled&&!provider.removedAt&&provider.credentialVault&&supportedModes(provider,env).includes(checkoutMode(provider)));}
export function paymentAdapter(provider,credentials,fetcher=fetch){
 const id=adapterId(provider);
 if(id!=="safepay")fail("Payment adapter not implemented.");
 const client=safepayClient(provider.environment,credentials,fetcher);
 return {
  id,
  testConnection:()=>client.createPassport(),
  async createSession(intent){
   // Advanced checkout requires shopper context for enrollment. Sandbox uses
   // provider-generated one-time guests, not fabricated real customer contact details.
   let providerShopperId;
   if(intent.checkoutMode==="embedded"){
    try{providerShopperId=await client.createGuestShopper(intent.input?.country||"PK");}
    catch(e){throw Object.assign(Error("Safepay guest shopper creation failed: "+e.message),{status:502});}
   }
   const transactionId=await client.createTracker({...intent,providerShopperId});
   return {transactionId,providerShopperId};
  },
  fetchStatus:transactionId=>client.fetchPayment(transactionId),
  refund:(transactionId,amount,currency)=>client.refundPayment(transactionId,amount,currency),
  diagnostics:(intent,data)=>safepayTrackerDiagnostic(intent,data,credentials.apiKey),
  verifyCapture:(intent,data)=>verifiedSafepayCapture(intent,data,credentials.apiKey),
  verifyWebhook:async(raw,headers,intent)=>{
   const event=await signedSafepayEvent(raw,headers.get("X-SFPY-SIGNATURE"),credentials.webhookSecret);
   return validateSuccessEvent(intent,event,credentials.apiKey)?event:null;
  },
  async checkoutDescriptor(session,callbacks){
   const passport=await client.createPassport();
   if(session.checkoutMode==="embedded")return {embedded:{provider:id,environment:session.environment,tracker:session.transactionId,authToken:passport,shopperId:session.providerShopperId||"",paymentId:session.id,amount:session.amount,currency:session.currency,billing:{street_1:session.input?.address||"",city:session.input?.city||"",country:session.input?.country||"PK"}}};
   return {checkoutUrl:hostedCheckoutUrl({...callbacks,environment:session.environment,tracker:session.transactionId,passport})};
  }
 };
}
// Verify evidence in the transactional finalizer as well as the read-only status endpoint.
export function adapterCapture(provider,session,data,merchant,event){
 if(adapterId(provider)!=="safepay"||(session.adapterId&&session.adapterId!==adapterId(provider)))fail("Payment adapter mismatch.");
 if(event&&!validateSuccessEvent(session,event,merchant))return null;
 return verifiedSafepayCapture(session,data,merchant);
}
