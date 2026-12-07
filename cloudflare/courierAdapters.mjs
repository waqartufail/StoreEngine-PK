// Reviewed adapters only. Unsupported providers never receive traffic.
import {openToken,bookingPayload,createBooking,trackPostEx} from "./postex.mjs";
export const courierCatalog=Object.freeze([
 {id:"postex",name:"PostEx",countries:["PK"],capabilities:["booking","tracking"],status:"implemented"},
 ...[["dhl","DHL Express"],["fedex","FedEx"],["ups","UPS"],["aramex","Aramex"],["tcs","TCS"],["leopards","Leopards"]].map(([id,name])=>({id,name,countries:[],capabilities:[],status:"adapter-required"}))
]);
export function courierAdapter(name,env,fetcher=fetch){
 const id=String(name||"").toLowerCase();if(id!=="postex")throw Object.assign(Error("Courier adapter not implemented."),{status:409});
 return {id,prepare:(shop,order)=>{if(order.country&&order.country!=="PK")throw Error("International PostEx booking not supported.");return bookingPayload(shop,order);},book:async(shop,payload)=>createBooking(await openToken(env,shop),payload,fetcher),track:async(shop,tracking)=>trackPostEx(await openToken(env,shop),tracking,fetcher)};
}
