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

export function metaCheckoutSettings(s){const x=s.metaCheckout||{};return {enabled:x.enabled!==false,showNotice:x.showNotice===true,revision:x.revision||0};}
export function configureMetaCheckout(s,b){const old=metaCheckoutSettings(s);if(b.revision!==old.revision||typeof b.enabled!=="boolean"||typeof b.showNotice!=="boolean")throw Object.assign(Error("Meta checkout settings changed or invalid."),{status:409});s.metaCheckout={enabled:b.enabled,showNotice:b.showNotice,revision:old.revision+1};return metaCheckoutSettings(s);}
export function metaCampaignLink(storeUrl,source,campaignName="",product=""){if(!["facebook","instagram","meta"].includes(source)||campaignName&&!campaign(campaignName))throw Error("Choose source and a campaign of up to 80 letters, digits, dots, dashes or underscores.");const u=new URL(metaCatalogLink(storeUrl));if(source!=="meta")u.searchParams.set("utm_source",source);else u.searchParams.delete("utm_source");u.searchParams.set("utm_medium","social");if(campaignName)u.searchParams.set("utm_campaign",campaignName);else u.searchParams.delete("utm_campaign");if(product)u.searchParams.set("product",String(product));return u.href;}
const minor=n=>Number.isFinite(n)&&n>=0&&Number.isSafeInteger(Math.round(n*100))?Math.round(n*100):0;
export function metaOrderReport(s,filters={}){
 const validDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
 const {from="",to="",source="",campaign:filterCampaign="",status="",page=1}=filters;
 if(from&&!validDate(from)||to&&!validDate(to)||from&&to&&from>to||source&&!sources.has(source)||filterCampaign&&!campaign(filterCampaign)||status&&!["Pending","Confirmed","Processing","Shipped","Delivered","Cancelled"].includes(status)||!Number.isSafeInteger(page)||page<1||page>100000)throw Object.assign(Error("Invalid report filters."),{status:400});
 const rows=(s.orders||[]).flatMap(o=>{const x=normalizeSocialAttribution(o.socialAttribution);if(!x||o.source==="Manual"||typeof o.createdAt!=="string"||!Number.isFinite(Date.parse(o.createdAt)))return [];const date=new Date(Date.parse(o.createdAt)+5*3600000).toISOString().slice(0,10);if(from&&date<from||to&&date>to||source&&source!==x.source||filterCampaign&&filterCampaign!==x.campaign||status&&status!==o.status)return [];return [{id:o.id,orderNumber:o.orderNumber||String(o.id),date,source:x.source,campaign:x.campaign,method:x.method,status:o.status,paymentVerified:o.paymentVerified===true,environment:o.gatewayPayment?.environment==="sandbox"?"sandbox":"standard",totalMinor:minor(o.total),units:(o.items||[]).reduce((n,i)=>n+(Number.isSafeInteger(i.quantity)&&i.quantity>0?i.quantity:0),0)}];}).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 const empty=()=>({orders:0,cancelled:0,units:0,grossMinor:0,verifiedMinor:0,sandboxOrders:0});
 const totals=empty(),bySource={},byCampaign={};
 const add=(r,o)=>{r.orders++;if(o.environment==="sandbox")r.sandboxOrders++;if(o.status==="Cancelled"){r.cancelled++;return;}r.units+=o.units;if(o.environment!=="sandbox"){r.grossMinor+=o.totalMinor;if(o.paymentVerified)r.verifiedMinor+=o.totalMinor;}};
 for(const o of rows){add(totals,o);add(bySource[o.source]??=empty(),o);const k=o.source+" / "+(o.campaign||"(none)");add(byCampaign[k]??=empty(),o);}
 return {currency:"PKR",timezone:"Asia/Karachi",totals,bySource,byCampaign:Object.entries(byCampaign).map(([name,values])=>({name,...values})).sort((a,b)=>b.orders-a.orders),rows:rows.slice((page-1)*50,page*50),count:rows.length,page,pageSize:50,pages:Math.max(1,Math.ceil(rows.length/50))};
}
