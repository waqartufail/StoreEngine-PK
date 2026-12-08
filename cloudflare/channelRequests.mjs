// Custom channels are metadata only. Never execute merchant-supplied URLs,
// solicit credentials, or label an unimplemented adapter as connected.
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const clean=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const supported=new Set(["google","google merchant center","meta","facebook","instagram","facebook & instagram","ebay","amazon","tiktok","tiktok shop","daraz","daraz pakistan"]);
const capabilities=["product feed","inventory","orders","pricing","fulfillment"];
const decisions=["Under review","Planned","Declined"];
const rows=shop=>shop.channelRequests??=[];
export function merchantChannelRequests(shop,method,b={}){
 if(method==="GET")return {rows:shop.channelRequests||[]};
 if(b.action==="add"){
  const name=clean(b.name,80),website=clean(b.website,300),mode=b.mode;
  if(!name||supported.has(name.toLowerCase())||!["manual","request"].includes(mode))fail("Choose a new channel name and setup type.");
  let u;try{u=new URL(website);}catch{fail("Enter the official HTTPS channel website.");}
  if(u.protocol!=="https:"||u.username||u.password||u.search||u.hash||u.port)fail("Use a public HTTPS website URL without query parameters or credentials.");
  if(!Array.isArray(b.capabilities)||b.capabilities.some(x=>!capabilities.includes(x))||!b.capabilities.length)fail("Select at least one requested capability.");
  const list=rows(shop);
  if(list.length>=30)fail("Custom channel limit reached (30).",409);
  if(list.some(x=>x.name.toLowerCase()===name.toLowerCase()&&x.status!=="Withdrawn"))fail("This channel already exists.",409);
  list.push({id:crypto.randomUUID(),name,website:u.href,mode,capabilities:[...new Set(b.capabilities)],status:mode==="manual"?"Manual feed":"Requested",createdAt:new Date().toISOString()});
 }else if(b.action==="withdraw"){
  const r=rows(shop).find(x=>x.id===b.id);if(!r||r.status==="Withdrawn")fail("Channel unavailable.",404);r.status="Withdrawn";
 }else fail("Unknown channel action.");
 return {rows:rows(shop)};
}
export function executiveChannelRequests(state,method,b={}){
 if(method==="PUT"){
  const shop=state.stores.find(s=>s.id===b.storeId),r=shop?.channelRequests?.find(x=>x.id===b.id);
  if(!r||r.mode!=="request"||r.status==="Withdrawn"||!decisions.includes(b.status))fail("Request or decision unavailable.",409);
  r.status=b.status;r.reviewedAt=new Date().toISOString();
 }
 return {rows:state.stores.flatMap(s=>(s.channelRequests||[]).filter(r=>r.mode==="request"&&r.status!=="Withdrawn").map(r=>({...r,storeId:s.id,storeName:s.name})))};
}
