// Marketing attribution is an untrusted, descriptive order label, not proof
// of platform identity, payment, commission or entitlement. No click IDs/PII.
const sources=new Set(["facebook","instagram","meta"]);
const aliases={fb:"facebook",facebook:"facebook",ig:"instagram",instagram:"instagram",meta:"meta"};
const campaign=x=>typeof x==="string"&&/^[A-Za-z0-9_.-]{1,80}$/.test(x)?x:"";
export function normalizeSocialAttribution(value){
 if(!value||typeof value!=="object"||!sources.has(value.source)||!["tag","referrer","catalog"].includes(value.method))return null;
 return {source:value.source,method:value.method,campaign:campaign(value.campaign)};
}
export function socialLanding(href,referrer=""){
 let u;try{u=new URL(href);}catch{return null;}
 const source=aliases[String(u.searchParams.get("utm_source")||"").toLowerCase()];
 if(source)return normalizeSocialAttribution({source,method:"tag",campaign:u.searchParams.get("utm_campaign")});
 // Do not let generic shared catalog tags override an actual social referrer.
 let host="";try{host=new URL(referrer).hostname.toLowerCase();}catch{}
 const ref=host==="facebook.com"||host.endsWith(".facebook.com")?"facebook":host==="instagram.com"||host.endsWith(".instagram.com")?"instagram":"";
 if(ref)return normalizeSocialAttribution({source:ref,method:"referrer",campaign:u.searchParams.get("utm_campaign")});
 if(u.searchParams.get("bz_channel")==="meta")return {source:"meta",method:"catalog",campaign:""};
 return null;
}
export function metaCatalogLink(value){const u=new URL(value);if(u.protocol!=="https:")throw Error("HTTPS storefront required.");u.searchParams.set("bz_channel","meta");return u.href;}
export function sessionSocialAttribution({href,referrer,store,allowed,storage,now=Date.now()}){
 if(!store||!storage)return allowed?socialLanding(href,referrer):null;
 const key="buildzy.social-source.v1."+store;
 try{if(!allowed){storage.removeItem(key);return null;}const fresh=socialLanding(href,referrer);
 if(fresh){storage.setItem(key,JSON.stringify({value:fresh,at:now}));return fresh;}
 const old=JSON.parse(storage.getItem(key)||"null");if(old&&Number.isFinite(old.at)&&now>=old.at&&now-old.at<=86400000)return normalizeSocialAttribution(old.value);storage.removeItem(key);return null;
 }catch{return allowed?socialLanding(href,referrer):null;}
}
export function orderSourceLabel(o){return o.source==="Manual"?"Manual":({facebook:"Facebook",instagram:"Instagram",meta:"Meta (unspecified)"})[o.socialAttribution?.source]||"Direct / unknown";}
export function socialOrderTotals(orders){const result={};for(const o of orders){const source=orderSourceLabel(o);const r=result[source]??={orders:0,activeOrders:0,gross:0};r.orders++;if(o.status!=="Cancelled"){r.activeOrders++;if(Number.isFinite(o.total))r.gross+=o.total;}}return result;}
