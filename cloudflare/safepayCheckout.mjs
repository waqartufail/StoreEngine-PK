// Safepay Express Checkout server-side transport. Never accepts a merchant-supplied API host.
export function safepayClient(environment,credentials,fetcher=fetch){
 if(!["sandbox","live"].includes(environment)||!credentials?.apiKey||!credentials?.secretKey)throw Error("Invalid Safepay configuration.");
 const host=environment==="sandbox"?"https://sandbox.api.getsafepay.com":"https://api.getsafepay.com";
 async function request(path,body){
  const response=await fetcher(host+path,{method:body===undefined?"GET":"POST",headers:{"X-SFPY-MERCHANT-SECRET":credentials.secretKey,"Content-Type":"application/json","Accept":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Object.assign(Error("Safepay request failed."),{status:502});
  const result=await response.json();
  if(!result?.data||result.status?.errors?.length)throw Object.assign(Error("Invalid Safepay response."),{status:502});
  return result.data;
 }
 return {
  async createTracker(intent){
   if(intent.environment!==environment||intent.status!=="created"||!Number.isSafeInteger(intent.amount)||intent.amount<=0||!/^[A-Z]{3}$/.test(intent.currency))throw Error("Invalid payment intent.");
   const data=await request("/order/payments/v3/",{merchant_api_key:credentials.apiKey,intent:"CYBERSOURCE",mode:"payment",entry_mode:"raw",currency:intent.currency,amount:intent.amount,metadata:{order_id:intent.id},include_fees:false});
   const tracker=data.tracker;
   if(!/^track_[a-zA-Z0-9-]+$/.test(tracker?.token||"")||tracker.purchase_totals?.quote_amount?.amount!==intent.amount||tracker.purchase_totals?.quote_amount?.currency!==intent.currency)throw Error("Safepay tracker mismatch.");
   return tracker.token;
  },
  async createPassport(){const token=await request("/client/passport/v1/token",{});if(typeof token!=="string"||!token)throw Error("Invalid Safepay passport.");return token;},
  async fetchPayment(tracker){if(!/^track_[a-zA-Z0-9-]+$/.test(tracker))throw Error("Invalid tracker.");return request("/reporter/api/v1/payments/"+encodeURIComponent(tracker));}
 };
}

// trustedStoreOrigin must come from server-side store/domain configuration.
export function hostedCheckoutUrl({environment,tracker,passport,successUrl,cancelUrl,trustedStoreOrigin}){
 if(!["sandbox","live"].includes(environment)||!/^track_[a-zA-Z0-9-]+$/.test(tracker)||typeof passport!=="string"||!passport||passport.length>4096)throw Error("Invalid hosted checkout session.");
 const origin=new URL(trustedStoreOrigin);
 if(origin.protocol!=="https:"||origin.username||origin.password||origin.href!==origin.origin+"/")throw Error("Invalid store origin.");
 const callback=value=>{const u=new URL(value);if(u.origin!==origin.origin||u.username||u.password||u.hash)throw Error("Untrusted return URL.");return u.href;};
 const url=new URL("/embedded/",environment==="sandbox"?"https://sandbox.api.getsafepay.com":"https://api.getsafepay.com");
 url.search=new URLSearchParams({tracker,tbt:passport,environment:environment==="live"?"production":"sandbox",source:"hosted",redirect_url:callback(successUrl),cancel_url:callback(cancelUrl)}).toString();
 return url.href;
}
export async function prepareHostedCheckout(client,intent,callbacks){
 // Caller must persist tracker association before exposing the URL to the shopper.
 const tracker=await client.createTracker(intent);
 const passport=await client.createPassport();
 return {tracker,checkoutUrl:hostedCheckoutUrl({...callbacks,environment:intent.environment,tracker,passport})};
}
