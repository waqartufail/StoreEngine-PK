import {reportRange} from "./performanceReports.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const day=v=>{const n=Date.parse(v);return Number.isFinite(n)?new Date(n+18000000).toISOString().slice(0,10):"";};
const minor=v=>typeof v==="number"&&Number.isFinite(v)?Math.round(v*100):0;
const real=o=>o.status!=="Cancelled"&&o.gatewayPayment?.environment!=="sandbox"&&o.paymentEnvironment!=="sandbox";
const identity=o=>o.customerUid?"uid:"+o.customerUid:typeof o.phone==="string"&&o.phone.replace(/\D/g,"").length>=7?"phone:"+o.phone.replace(/\D/g,""):"";
const net=o=>minor(o.total)-(o.refunds||[]).reduce((n,r)=>n+minor(r.amount),0);
const ratio=(n,d)=>d?n/d:null;
const source=o=>o.source==="Manual"?"Manual":o.affiliateCode?"Affiliate":o.socialAttribution?"Social":"Unattributed";
const ordered=s=>(s.orders||[]).filter(o=>real(o)&&day(o.createdAt)).slice().sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)||Number(a.id)-Number(b.id));
const segment=(o,first)=>{const id=identity(o);return !id?"Unknown":first.get(id)===o?"New":"Returning";};
const identityHistory=all=>{const first=new Map();for(const o of all){const id=identity(o);if(id&&!first.has(id))first.set(id,o);}return first;};
export function retentionReport(shop,query){
 const range=reportRange(query),all=ordered(shop),first=identityHistory(all),groups=new Map(),daily=new Map();let unknownOrders=0,unknownValue=0;
 for(const o of all){const d=day(o.createdAt);if(d<range.from||d>range.to)continue;const id=identity(o);if(!id){unknownOrders++;unknownValue+=net(o);continue;}
 const g=groups.get(id)||{kind:day(first.get(id).createdAt)<range.from?"Returning":"New",orders:0,value:0};g.orders++;g.value+=net(o);groups.set(id,g);
 const r=daily.get(d)||{date:d,newOrders:0,returningOrders:0,newValue:0,returningValue:0};const k=segment(o,first)==="New"?"new":"returning";r[k+"Orders"]++;r[k+"Value"]+=net(o);daily.set(d,r);
 }
 const rows=[...groups.values()],newCustomers=rows.filter(x=>x.kind==="New").length,returningCustomers=rows.length-newCustomers,repeatWithinPeriod=rows.filter(x=>x.orders>1).length;
 const segments=["New","Returning"].map(kind=>{const rs=rows.filter(x=>x.kind===kind);return {kind,customers:rs.length,orders:rs.reduce((n,x)=>n+x.orders,0),value:rs.reduce((n,x)=>n+x.value,0)};});
 return {...range,customers:rows.length,newCustomers,returningCustomers,returningRate:ratio(returningCustomers,rows.length),repeatWithinPeriod,repeatPurchaseRate:ratio(repeatWithinPeriod,rows.length),unknownOrders,unknownValue,segments,daily:[...daily.values()].sort((a,b)=>a.date.localeCompare(b.date))};
}
export const dimensions=["none","day","month","year","status","country","payment","source","customerType"];
export const metrics=["orders","gross","discounts","refunds","shipping","tax","net","aov","customers","units"];
export const statuses=["All","Pending","Confirmed","Processing","Shipped","Delivered"];
export function validateDefinition(b){
 const name=typeof b.name==="string"?b.name.trim():"";if(!name||name.length>80)fail("Enter report name (1–80 characters).");
 if(!dimensions.includes(b.dimension)||!Array.isArray(b.metrics)||!b.metrics.length||b.metrics.length>metrics.length||new Set(b.metrics).size!==b.metrics.length||b.metrics.some(x=>!metrics.includes(x)))fail("Select supported dimension and metrics.");
 const status=b.status||"All",customerType=b.customerType||"All",country=b.country||"",payment=b.payment||"";if(!statuses.includes(status)||!["All","New","Returning","Unknown"].includes(customerType)||typeof country!=="string"||country&&!/^[A-Z]{2}$/.test(country)||typeof payment!=="string"||payment.length>100)fail("Invalid report filters.");
 const range=reportRange(new URLSearchParams({from:b.from||"",to:b.to||""}));return {name,dimension:b.dimension,metrics:b.metrics.slice(),status,customerType,country,payment,...range};
}
const freshRow=()=>({orders:0,gross:0,discounts:0,refunds:0,shipping:0,tax:0,net:0,units:0,ids:new Set()});
function accumulate(r,o){const subtotal=minor(o.subtotal),gross=(o.items||[]).reduce((n,i)=>n+minor(i.listPrice??i.unitPrice)*(Number.isSafeInteger(i.quantity)?i.quantity:0),0);r.orders++;r.gross+=Math.max(gross,subtotal);r.discounts+=Math.max(0,gross-subtotal)+minor(o.couponDiscount)+minor(o.newsletterDiscount)+minor(o.loyaltyDiscount);r.refunds+=(o.refunds||[]).reduce((n,x)=>n+minor(x.amount),0);r.shipping+=minor(o.shipping);r.tax+=minor(o.tax);r.net+=net(o);r.units+=(o.items||[]).reduce((n,i)=>n+(Number.isSafeInteger(i.quantity)?i.quantity:0),0);const id=identity(o);if(id)r.ids.add(id);}
function project(r,selected){const {ids,...rest}=r;return Object.fromEntries(selected.map(k=>[k,k==="customers"?ids.size:k==="aov"?(r.orders?Math.round(r.net/r.orders):null):rest[k]]));}
export function customReport(shop,b){
 const def=validateDefinition(b),all=ordered(shop),first=identityHistory(all),groups=new Map(),total=freshRow();
 for(const o of all){const d=day(o.createdAt),type=segment(o,first),country=o.country||"PK",payment=String(o.paymentMethod||"Unknown").slice(0,100);if(d<def.from||d>def.to||def.status!=="All"&&o.status!==def.status||def.customerType!=="All"&&type!==def.customerType||def.country&&country!==def.country||def.payment&&payment!==def.payment)continue;
 const key=({none:"Total",day:d,month:d.slice(0,7),year:d.slice(0,4),status:o.status||"Unknown",country,payment,source:source(o),customerType:type})[def.dimension];if(!groups.has(key))groups.set(key,freshRow());accumulate(groups.get(key),o);accumulate(total,o);}
 return {definition:def,rows:[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([group,r])=>({group,...project(r,def.metrics)})),total:project(total,def.metrics),basis:"Order-date cohort; non-cancelled, non-sandbox orders; refunds to date; customers are distinct recognized identities, not additive across groups."};
}
export function savedReports(shop){return (shop.customReports||[]).map(x=>({...x}));}
export function changeSavedReport(shop,b){
 const rows=shop.customReports??=[];if(typeof b.id!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.id))fail("Invalid report ID.");
 const index=rows.findIndex(r=>r.id===b.id),prior=rows[index];
 if(b.action==="remove"){if(!prior)return savedReports(shop);if(b.version!==prior.version)fail("Report changed. Reload first.",409);rows.splice(index,1);return savedReports(shop);}
 if(b.action!=="save")fail("Choose a report action.");
 if(prior&&b.version!==prior.version||!prior&&b.version!==0)fail("Report changed. Reload first.",409);
 if(!prior&&rows.length>=50)fail("Saved report limit reached (50).",409);
 const def=validateDefinition(b.definition);if(rows.some(r=>r.id!==b.id&&r.definition.name.toLowerCase()===def.name.toLowerCase()))fail("A report with this name already exists.",409);
 const record={id:b.id,version:(prior?.version||0)+1,definition:def,updatedAt:new Date().toISOString()};if(prior)rows[index]=record;else rows.push(record);return savedReports(shop);
}
