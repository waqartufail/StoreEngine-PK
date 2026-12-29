export const commerceChannels=[{id:"google",name:"Google Merchant Center"},{id:"meta",name:"Facebook & Instagram"},{id:"amazon",name:"Amazon"},{id:"tiktok",name:"TikTok Shop"},{id:"ebay",name:"eBay"},{id:"daraz",name:"Daraz"}];
export const channelTab=id=>"commerceChannels:"+id;
export const channelId=tab=>typeof tab==="string"&&tab.startsWith("commerceChannels:")?tab.slice(17):"";
export const channelMenu=rows=>[...commerceChannels,...(Array.isArray(rows)?rows:[]).filter(r=>r.status!=="Withdrawn"&&typeof r.id==="string"&&r.id&&!commerceChannels.some(c=>c.id===r.id)).map(r=>({...r,custom:true}))];
