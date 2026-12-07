// No raw SDK payload, card data, or provider tokens are included in customer-facing diagnostics.
export function embeddedStatusMessage(status,stage){
 if(status?.status==="paid")return "Payment verified. Opening order confirmation.";
 if(status?.status==="review")return "Payment captured; merchant review required. Do not pay again.";
 if(status?.status==="failed")return "Payment session failed. Contact the store before paying again.";
 const state=typeof status?.providerState==="string"&&/^TRACKER_[A-Z_]{1,40}$/.test(status.providerState)?status.providerState:"Not reported";
 const action=typeof status?.nextAction==="string"&&/^[A-Z_]{1,60}$/.test(status.nextAction)?status.nextAction:"Not reported";
 return "Payment not yet verified. Stage: "+stage+". Safepay: "+state+" · Next action: "+action+". Do not pay again.";
}
export function embeddedBilling(input){
 const street_1=String(input?.street_1||"").trim(),city=String(input?.city||"").trim(),country=String(input?.country||"").trim().toUpperCase(),state=String(input?.state||"").trim(),postal_code=String(input?.postal_code||"").trim();
 if(!street_1||!city||!state||!postal_code||!/^[A-Z]{2}$/.test(country))return null;
 return {street_1:street_1.slice(0,200),city:city.slice(0,100),country,state:state.slice(0,100),postal_code:postal_code.slice(0,20)};
}

export function embeddedPreparationAllowed({selected,checkout,finalStep,deliveryReady,validBag,preview,busy,pending}){
 return !!(selected&&checkout&&finalStep&&deliveryReady&&validBag&&!preview&&!busy&&!pending);
}

 // Atom configuration must be atomic from the SDK's perspective.
 // Assign properties while detached, then connect once.
export function mountConfiguredAtom(doc,host,tag,props){
 if(host.firstChild)throw Error("Payment component already mounted.");
 const node=doc.createElement(tag);
 Object.assign(node,props);
 host.appendChild(node);
 return node;
}
export function claimAuthentication(claim){
 if(claim.current)return false;
 claim.current=true;
 return true;
}
// Only fixed, allowlisted descriptions. Never show raw provider payloads or tokens.
export function embeddedErrorCategory(data){
 const values=[typeof data==="string"?data:"",data?.errorMessage,data?.message,data?.error?.message,typeof data?.error==="string"?data.error:"",...(Array.isArray(data?.status?.errors)?data.status.errors:[])];
 const message=values.filter(v=>typeof v==="string").join(" ").toLowerCase();
 if(/not authorized|unauthori[sz]ed|forbidden/.test(message)||[401,403].includes(data?.error?.status))return "Authorization rejected";
 if(/operation in progress|being processed/.test(message))return "Operation already in progress";
 if(/could not be authenticated|authentication failed|payer auth.*failed/.test(message))return "Payer authentication failed";
 if(/expired/.test(message))return "Authentication expired";
 if(/timeout|timed out/.test(message))return "Authentication timeout";
 return "No recognized provider error code";
}
