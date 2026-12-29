// Reviewed adapters only. Unsupported providers never receive traffic.
import {configuredAramex} from "./aramexRecovery.mjs";
import {oauthCouriers,trackConfiguredOAuth} from "./courierRecoveryReads.mjs";
import {openToken,sealToken,bookingPayload,createBooking,trackPostEx} from "./postex.mjs";
export const courierCatalog=Object.freeze([
 {id:"postex",name:"PostEx",countries:["PK"],capabilities:["booking","tracking"],status:"implemented"},
 {id:"dhl",name:"DHL Express",countries:[],capabilities:["tracking"],status:"tracking-implemented"},
 {id:"fedex",name:"FedEx",countries:[],capabilities:["tracking"],status:"tracking-implemented"},
 {id:"ups",name:"UPS",countries:[],capabilities:["tracking"],status:"tracking-implemented"},
 {id:"aramex",name:"Aramex",countries:[],capabilities:["tracking"],status:"tracking-implemented"},
 ...[["tcs","TCS"],["leopards","Leopards"]].map(([id,name])=>({id,name,countries:[],capabilities:[],status:"adapter-required"}))
]);
export function courierAdapter(name,env,fetcher=fetch){
 const id=String(name||"").trim().toLowerCase();if(id==="aramex")return {id,track:(shop,tracking)=>configuredAramex(env,shop,tracking,fetcher)};if(oauthCouriers.includes(id))return {id,track:(shop,tracking)=>trackConfiguredOAuth(id,env,shop,tracking,fetcher)};if(["dhl","dhl express"].includes(id))return {id:"dhl",track:async(shop,tracking)=>{if(!shop.dhlTracking?.enabled||!shop.dhlTracking.vault)throw Error("DHL tracking not configured.");const key=await openToken(env,{id:shop.id+":dhl",postExSecret:shop.dhlTracking.vault});return trackDhl(key,tracking,shop.dhlTracking.environment,fetcher);}};if(id!=="postex")throw Object.assign(Error("Courier adapter not implemented."),{status:409});
 return {id,prepare:(shop,order)=>{if(order.country&&order.country!=="PK")throw Error("International PostEx booking not supported.");return bookingPayload(shop,order);},book:async(shop,payload)=>createBooking(await openToken(env,shop),payload,fetcher),track:async(shop,tracking)=>trackPostEx(await openToken(env,shop),tracking,fetcher)};
}

export const trackingSupported=name=>["postex","dhl","dhl express","aramex",...oauthCouriers].includes(String(name||"").trim().toLowerCase());
export function dhlTrackingView(shop){return {enabled:!!shop.dhlTracking?.enabled,configured:!!shop.dhlTracking?.vault,environment:shop.dhlTracking?.environment||"sandbox"};}
export async function saveDhlTracking(shop,env,b){
 if(typeof b.enabled!=="boolean"||!["sandbox","live"].includes(b.environment))throw Object.assign(Error("Check DHL configuration."),{status:400});
 const old=shop.dhlTracking;let vault=old?.environment===b.environment?old.vault:undefined;
 if(b.token)vault=await sealToken(env,shop.id+":dhl",b.token);
 if(b.clear===true)vault=undefined;
 if(b.enabled&&!vault)throw Object.assign(Error("Save DHL tracking API key first."),{status:400});
 shop.dhlTracking={environment:b.environment,enabled:b.enabled,vault};return dhlTrackingView(shop);
}
export async function trackDhl(key,tracking,environment,fetcher=fetch){
 if(typeof tracking!=="string"||!/^[A-Za-z0-9-]{1,120}$/.test(tracking)||!["sandbox","live"].includes(environment))throw Error("Invalid DHL tracking request.");
 const u=new URL(environment==="sandbox"?"https://api-test.dhl.com/track/shipments":"https://api-eu.dhl.com/track/shipments");u.searchParams.set("trackingNumber",tracking);u.searchParams.set("language","en");
 const response=await fetcher(u.href,{headers:{"DHL-API-Key":key,Accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error("DHL tracking lookup unavailable.");
 const data=await response.json(),rows=Array.isArray(data?.shipments)?data.shipments.filter(s=>s.id===tracking):[];
 if(rows.length!==1)throw Error("DHL shipment identity mismatch.");
 const status=rows[0].status?.statusCode;
 if(typeof status!=="string"||!status.trim()||status.length>160)throw Error("DHL status unavailable.");
 return {status:status.trim()};
}
