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
