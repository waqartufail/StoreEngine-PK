// Commercial package limits, independent of provider/region eligibility.
export const builtinChannels=["daraz","meta","google","amazon","tiktok","ebay"];
export const tierLimits={Launch:{gateways:1,channels:1,customChannels:false,staff:0},Momentum:{gateways:3,channels:3,customChannels:false,staff:3},Scale:{gateways:6,channels:6,customChannels:false,staff:10},Apex:{gateways:null,channels:6,customChannels:true,staff:null}};
export function planLimits(name){return tierLimits[name]||null;}
export function defaultChannelAllowed(name,channel){const l=planLimits(name);return !l||builtinChannels.slice(0,l.channels).includes(channel)||l.customChannels&&["custom","new"].includes(channel);}
export function assertGatewayCapacity(shop,rows,old){const limit=planLimits(shop?.plan)?.gateways;if(limit!=null&&!old&&rows.filter(r=>!r.removedAt).length>=limit)throw Object.assign(Error("Your "+shop.plan+" plan includes "+limit+" payment gateway configuration(s). Remove an unused configuration or upgrade your plan."),{status:409,code:"PACKAGE_GATEWAY_LIMIT"});}
export function channelAllowedByGrants(grants,channel){return grants?.["navigation.channel-"+(builtinChannels.includes(channel)?channel:"custom")]!==false&&grants?.channels!==false&&grants?.["channels.marketplaces"]!==false&&grants?.["navigation.commerceChannels"]!==false;}
export function channelFromSection(section){return section.startsWith("amazon-")?"amazon":section.startsWith("daraz-")?"daraz":section.startsWith("tiktok-")?"tiktok":section.startsWith("ebay-")?"ebay":section.startsWith("meta-")?"meta":["google-merchant","google-catalog-sync"].includes(section)?"google":null;}

export function staffSeats(shop,rows=shop?.staffAccess?.staff||[]){const limit=planLimits(shop?.plan)?.staff??null,used=rows.filter(r=>r.status!=="Revoked").length;return {limit,used,remaining:limit==null?null:Math.max(0,limit-used),atLimit:limit!=null&&used>=limit};}
export function assertStaffSeat(shop,rows,existing){if(existing&&existing.status!=="Revoked")return;const q=staffSeats(shop,rows);if(q.atLimit)throw Object.assign(Error("Your "+shop.plan+" plan allows "+q.limit+" additional staff account(s). Revoke an unused account or upgrade your plan."),{status:409,code:"PACKAGE_STAFF_LIMIT"});}
export function staffSeatEntitled(shop,row,rows=shop?.staffAccess?.staff||[]){const limit=staffSeats(shop,rows).limit;if(limit==null)return true;return rows.filter(r=>r.status!=="Revoked").slice(0,limit).some(r=>r.id===row?.id);}

// Current tier determines complimentary domain access; purchased licenses survive tier changes.
export function domainIncluded(shop,legacySelfService=false){return ["Scale","Apex"].includes(shop?.plan)||(!planLimits(shop?.plan)&&legacySelfService);}
export function domainEntitled(shop,legacySelfService=false){return domainIncluded(shop,legacySelfService)||shop?.domainAddon?.license?.status==="Approved";}
