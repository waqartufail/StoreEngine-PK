// Same-tab OAuth return: browser sessionStorage persists across provider redirects.
export const pendingKey="buildzy.marketplace.oauth.pending.v1";
export function captureMarketplaceCallback(href,pending,now=Date.now()){
 if(!pending||typeof pending.state!=="string"||!Number.isFinite(pending.expiresAt)||pending.expiresAt<=now||!["amazon","ebay","tiktok","daraz","meta"].includes(pending.channel))return null;
 let u,c;try{u=new URL(href);c=new URL(pending.callback);}catch{return null;}
 if(u.origin!==c.origin||u.pathname!==c.pathname||u.username||u.password||u.searchParams.getAll("state").length!==1||u.searchParams.get("state")!==pending.state)return null;
 if(u.searchParams.has("error"))return {channel:pending.channel,error:true};
 const field=pending.channel==="amazon"?"spapi_oauth_code":"code";
 if(u.searchParams.getAll(field).length!==1||!u.searchParams.get(field))return null;
 return {channel:pending.channel,callback:u.origin+u.pathname+u.search,region:pending.region,marketplaceId:pending.marketplaceId,shopCipher:pending.shopCipher};
}
