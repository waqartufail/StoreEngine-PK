// Merchant-maintained external order ledger. No payment, stock, customer PII,
// carrier or provider writes. Amounts are exact integer minor units.
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const supported=["amazon","tiktok","daraz","ebay","meta","google"];
const states=["Pending","Ready","Shipped","Delivered","Cancelled","Returned"];
const clean=(v,n)=>typeof v==="string"&&v.trim().length<=n&&!/[\x00-\x1f\x7f]/.test(v)?v.trim():"";
const amount=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e11;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const currencies=["PKR","USD","GBP","EUR","AED","SAR","CAD","AUD"];
function validate(shop,b){const channel=clean(b.channel,100),externalId=clean(b.externalId,100);if(!supported.includes(channel)&&!(shop.channelRequests||[]).some(x=>x.id===channel&&x.status!=="Withdrawn"))fail("Choose a configured channel from the directory.");
 if(!externalId||!date(b.date)||!states.includes(b.status)||!currencies.includes(b.currency)||!amount(b.sales)||!amount(b.fees)||!amount(b.shipping)||!amount(b.refunds)||b.refunds>b.sales||!(b.cost===null||amount(b.cost)))fail("Check order ID, date, currency, status and non-negative minor-unit amounts.");
 const carrier=clean(b.carrier??"",80),tracking=clean(b.tracking??"",120);if((b.carrier&&!carrier)||(b.tracking&&!tracking))fail("Check carrier and tracking reference.");
 return {channel,externalId,date:b.date,status:b.status,currency:b.currency,sales:b.sales,fees:b.fees,shipping:b.shipping,refunds:b.refunds,cost:b.cost,carrier,tracking};
}
export function channelOrderView(shop){
 const orders=shop.channelOrders||[],groups=new Map();
 for(const o of orders){const key=o.channel+"\0"+o.currency;const g=groups.get(key)||{channel:o.channel,currency:o.currency,orders:0,cancelled:0,sales:0,fees:0,shipping:0,refunds:0,cost:0,missingCost:0,net:0,profit:0};g.orders++;if(o.status==="Cancelled"){g.cancelled++;groups.set(key,g);continue;}g.sales+=o.sales;g.fees+=o.fees;g.shipping+=o.shipping;g.refunds+=o.refunds;g.net+=o.sales-o.fees-o.shipping-o.refunds;if(o.cost===null)g.missingCost++;else g.cost+=o.cost;groups.set(key,g);}
 const reconciliation=shop.channelReconciliation||[];return {orders:[...orders].sort((a,b)=>b.date.localeCompare(a.date)),summary:[...groups.values()].map(g=>({...g,profit:g.missingCost?null:g.net-g.cost})),channels:[...supported.map(id=>({id,name:id})),...(shop.channelRequests||[]).filter(x=>x.status!=="Withdrawn").map(x=>({id:x.id,name:x.name}))],inventory:{mapped:reconciliation.length,observed:reconciliation.filter(r=>r.evidence).length,automatic:reconciliation.filter(r=>r.autoCheck===true).length,differences:reconciliation.filter(r=>r.evidence&&r.evidence.difference!==0).length}};
}
export function channelOrdersAction(shop,method,b){
 if(method==="GET")return channelOrderView(shop);const list=shop.channelOrders??=[];
 if(b.action==="import"){
  if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>100)fail("Import 1–100 rows at a time.");
  const seen=new Set(),newRows=[];for(const input of b.rows){const row=validate(shop,input),key=row.channel+"\0"+row.externalId;if(seen.has(key))fail("Duplicate external order in import.");seen.add(key);if(list.some(o=>o.channel===row.channel&&o.externalId===row.externalId))continue;newRows.push({...row,id:crypto.randomUUID(),revision:1,source:"Merchant import",updatedAt:new Date().toISOString()});}
  if(list.length+newRows.length>2000)fail("External order record limit reached.",409);list.push(...newRows);return {...channelOrderView(shop),imported:newRows.length,skipped:b.rows.length-newRows.length};
 }
 if(b.action==="edit"){const o=list.find(x=>x.id===b.id);if(!o||b.revision!==o.revision)fail("Order changed. Refresh.",409);const next=validate(shop,{...o,...b.order,channel:o.channel,externalId:o.externalId});Object.assign(o,next,{revision:o.revision+1,updatedAt:new Date().toISOString()});return channelOrderView(shop);}
 fail("Unknown channel order action.");
}
export function nextAutoMapping(shop,now=Date.now()){
 return (shop.channelReconciliation||[]).filter(r=>r.autoCheck===true&&(!r.lastAttemptAt||now-Date.parse(r.lastAttemptAt)>=3600000)).sort((a,b)=>String(a.lastAttemptAt||"").localeCompare(String(b.lastAttemptAt||"")))[0]||null;
}
export function configureAutoCheck(shop,id,enabled,revision){
 const r=shop.channelReconciliation?.find(x=>x.id===id);if(!r||typeof enabled!=="boolean")fail("Mapping unavailable.",404);if(enabled&&(!revision||revision!==r.connectionRevision))fail("Reconnect the mapping first.",409);r.autoCheck=enabled;return {enabled};
}
export function markAutoAttempt(shop,expected,now=new Date().toISOString()){
 const r=shop.channelReconciliation?.find(x=>x.id===expected.id);if(!r||!r.autoCheck||JSON.stringify(r)!==JSON.stringify(expected))return null;r.lastAttemptAt=now;r.autoStatus="Checking";return structuredClone(r);
}
export function finishAutoAttempt(shop,expected,status){const r=shop.channelReconciliation?.find(x=>x.id===expected.id);if(r&&r.lastAttemptAt===expected.lastAttemptAt&&r.connectionRevision===expected.connectionRevision&&r.autoCheck)r.autoStatus=status;}

// Read-back evidence is separate from merchant financial data. Never interpret
// unprovided revenue, fees or payment status as zero or as paid.
export function providerOrderView(shop,revision){const rows=(shop.amazonOrderObservations||[]).filter(r=>revision&&r.connectionRevision===revision).map(({connectionRevision,...r})=>r);return {rows,connected:!!revision};}
export function saveProviderOrderObservations(shop,revision,result){
 if(!revision||!Array.isArray(result.rows)||result.rows.length>25)fail("Invalid provider observation.",502);
 const all=(shop.amazonOrderObservations||[]).filter(x=>x.connectionRevision===revision);
 const byId=new Map(all.map(x=>[x.externalId,x]));for(const row of result.rows){const prior=byId.get(row.externalId);if(!prior||Date.parse(prior.updatedAt)<=Date.parse(row.updatedAt))byId.set(row.externalId,{...row,connectionRevision:revision,observedAt:new Date().toISOString()});}
 shop.amazonOrderObservations=[...byId.values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,500);
 return {...providerOrderView(shop,revision),received:result.rows.length,more:result.more===true};
}
