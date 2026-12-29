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
export const reportSources={orders:{dimensions,metrics},products:{dimensions:["none","day","month","year","product","status","country","payment","source","customerType"],metrics:["units","merchandiseValue"]},expenses:{dimensions:["none","day","month","year","category"],metrics:["expenseCount","expenseTotal"]}};
function sortedRows(rows,def){const key=def.sortBy,sign=def.sortDirection==="desc"?-1:1;return rows.sort((a,b)=>{const x=a[key],y=b[key];if(x==null||y==null)return x==null?(y==null?0:1):-1;return sign*(typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y)))||a.group.localeCompare(b.group);});}
export function validateDefinition(b){
 if(!b||typeof b!=="object")fail("Invalid report definition.");
 const dataSource=b.dataSource??"orders";if(!Object.hasOwn(reportSources,dataSource))fail("Unsupported report data source.");
 const schema=reportSources[dataSource];
 const name=typeof b.name==="string"?b.name.trim():"";if(!name||name.length>80)fail("Enter report name (1–80 characters).");
 if(!schema.dimensions.includes(b.dimension)||!Array.isArray(b.metrics)||!b.metrics.length||b.metrics.length>schema.metrics.length||new Set(b.metrics).size!==b.metrics.length||b.metrics.some(x=>!schema.metrics.includes(x)))fail("Select supported dimension and metrics.");
 const status=b.status||"All",customerType=b.customerType||"All",country=b.country||"",payment=b.payment||"";if(!statuses.includes(status)||!["All","New","Returning","Unknown"].includes(customerType)||typeof country!=="string"||country&&!/^[A-Z]{2}$/.test(country)||typeof payment!=="string"||payment.length>100)fail("Invalid report filters.");
 const range=reportRange(new URLSearchParams({from:b.from||"",to:b.to||""}));const sortBy=b.sortBy??"group",sortDirection=b.sortDirection??"asc",category=b.category??"",product=b.product??"",attribution=b.attribution??"All";
 if(!["group",...b.metrics].includes(sortBy)||!["asc","desc"].includes(sortDirection)||typeof category!=="string"||category.length>80||typeof product!=="string"||product.length>160||!["All","Manual","Affiliate","Social","Unattributed"].includes(attribution))fail("Invalid report sorting or source filters.");
 const formulas=b.formulas??[];if(!Array.isArray(formulas)||formulas.length>5||formulas.some(f=>!f||typeof f.name!=="string"||!f.name.trim()||f.name.length>50||!b.metrics.includes(f.left)||!b.metrics.includes(f.right)||!["+","-","*","/"].includes(f.operator)))fail("Choose valid calculated fields using selected metrics (maximum 5).");
 const schedule=b.schedule??"off";if(!["off","daily","weekly","monthly"].includes(schedule))fail("Invalid report schedule.");
 const chart=b.chart??"bar";if(!["none","bar","line"].includes(chart))fail("Invalid chart type.");
 if(b.pinned!==undefined&&typeof b.pinned!=="boolean")fail("Invalid dashboard pin.");
 return {pinned:b.pinned===true,formulas:formulas.map(f=>({name:f.name.trim(),left:f.left,right:f.right,operator:f.operator})),schedule,chart,name,dataSource,dimension:b.dimension,metrics:b.metrics.slice(),status,customerType,country,payment,category,product,attribution,sortBy,sortDirection,...range};
}
const freshRow=()=>({orders:0,gross:0,discounts:0,refunds:0,shipping:0,tax:0,net:0,units:0,ids:new Set()});
function accumulate(r,o){const subtotal=minor(o.subtotal),gross=(o.items||[]).reduce((n,i)=>n+minor(i.listPrice??i.unitPrice)*(Number.isSafeInteger(i.quantity)?i.quantity:0),0);r.orders++;r.gross+=Math.max(gross,subtotal);r.discounts+=Math.max(0,gross-subtotal)+minor(o.couponDiscount)+minor(o.newsletterDiscount)+minor(o.loyaltyDiscount);r.refunds+=(o.refunds||[]).reduce((n,x)=>n+minor(x.amount),0);r.shipping+=minor(o.shipping);r.tax+=minor(o.tax);r.net+=net(o);r.units+=(o.items||[]).reduce((n,i)=>n+(Number.isSafeInteger(i.quantity)?i.quantity:0),0);const id=identity(o);if(id)r.ids.add(id);}
function project(r,selected){const {ids,...rest}=r;return Object.fromEntries(selected.map(k=>[k,k==="customers"?ids.size:k==="aov"?(r.orders?Math.round(r.net/r.orders):null):rest[k]]));}
const countMetrics=new Set(["orders","customers","units","expenseCount"]);
function calculated(row,formulas){return formulas.map(f=>{const a=row[f.left],b=row[f.right];if(a==null||b==null)return null;const x=countMetrics.has(f.left)?a:a/100,y=countMetrics.has(f.right)?b:b/100;const v=f.operator==="+"?x+y:f.operator==="-"?x-y:f.operator==="*"?x*y:y===0?null:x/y;return Number.isFinite(v)?v:null;});}
export function customReport(shop,b){const result=baseReport(shop,b);const formulas=result.definition.formulas;return {...result,rows:result.rows.map(r=>({...r,calculated:calculated(r,formulas)})),total:{...result.total,calculated:calculated(result.total,formulas)}};}
function baseReport(shop,b){
 const def=validateDefinition(b);if(def.dataSource!=="orders")return detailReport(shop,def);
 const all=ordered(shop),first=identityHistory(all),groups=new Map(),total=freshRow();
 for(const o of all){const d=day(o.createdAt),type=segment(o,first),country=o.country||"PK",payment=String(o.paymentMethod||"Unknown").slice(0,100);if(d<def.from||d>def.to||def.status!=="All"&&o.status!==def.status||def.customerType!=="All"&&type!==def.customerType||def.country&&country!==def.country||def.payment&&payment!==def.payment||def.attribution!=="All"&&source(o)!==def.attribution)continue;
 const key=({none:"Total",day:d,month:d.slice(0,7),year:d.slice(0,4),status:o.status||"Unknown",country,payment,source:source(o),customerType:type})[def.dimension];if(!groups.has(key)){if(groups.size>=5000)fail("Too many report groups. Narrow filters or date range.",422);groups.set(key,freshRow());}accumulate(groups.get(key),o);accumulate(total,o);}
 return {definition:def,rows:sortedRows([...groups].map(([group,r])=>({group,...project(r,def.metrics)})),def),total:project(total,def.metrics),basis:"Order-date cohort; non-cancelled, non-sandbox orders; refunds to date; customers are distinct recognized identities, not additive across groups."};
}
function detailReport(shop,def){
 const groups=new Map(),total=Object.fromEntries(def.metrics.map(k=>[k,0]));
 const add=(key,values)=>{if(!groups.has(key)&&groups.size>=5000)fail("Too many report groups. Narrow filters or date range.",422);const row=groups.get(key)||{group:key,...Object.fromEntries(def.metrics.map(k=>[k,0]))};for(const k of def.metrics){row[k]+=values[k];total[k]+=values[k];}groups.set(key,row);};
 const bucket=(d,extra)=>({none:"Total",day:d,month:d.slice(0,7),year:d.slice(0,4),...extra})[def.dimension];
 if(def.dataSource==="expenses"){
 for(const e of shop.reportExpenses||[]){const d=e.date;if(typeof d!=="string"||d<def.from||d>def.to||def.category&&e.category!==def.category||!Number.isSafeInteger(e.amount)||e.amount<0)continue;add(bucket(d,{category:e.category||"Unknown"}),{expenseCount:1,expenseTotal:e.amount});}
 }else{
 const all=ordered(shop),first=identityHistory(all);
 for(const o of all){const d=day(o.createdAt),type=segment(o,first),country=o.country||"PK",payment=String(o.paymentMethod||"Unknown").slice(0,100);
 if(d<def.from||d>def.to||def.status!=="All"&&o.status!==def.status||def.customerType!=="All"&&type!==def.customerType||def.country&&country!==def.country||def.payment&&payment!==def.payment||def.attribution!=="All"&&source(o)!==def.attribution)continue;
 for(const i of o.items||[]){const product=String(i.productName||i.productId||i.id||"Unknown");if(def.product&&!product.toLowerCase().includes(def.product.toLowerCase()))continue;const qty=Number.isSafeInteger(i.quantity)&&i.quantity>0?i.quantity:0;add(bucket(d,{product,status:o.status||"Unknown",country,payment,source:source(o),customerType:type}),{units:qty,merchandiseValue:minor(i.unitPrice)*qty});}
 }}
 return {definition:def,rows:sortedRows([...groups.values()],def),total,basis:def.dataSource==="expenses"?"Recorded expense date; stored expense amounts in minor currency units.":"Order line merchandise value before order-level discounts and refunds; non-cancelled, non-sandbox orders; grouped by recorded product name."};
}
export function savedReports(shop){return (shop.customReports||[]).map(x=>({...x}));}
export function changeSavedReport(shop,b){
 const rows=shop.customReports??=[];if(typeof b.id!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.id))fail("Invalid report ID.");
 const index=rows.findIndex(r=>r.id===b.id),prior=rows[index];
 if(b.action==="remove"){if(!prior)return savedReports(shop);if(b.version!==prior.version)fail("Report changed. Reload first.",409);rows.splice(index,1);shop.customReportSnapshots=(shop.customReportSnapshots||[]).filter(s=>s.reportId!==b.id);shop.customReportHistory=(shop.customReportHistory||[]).filter(s=>s.reportId!==b.id);return savedReports(shop);}
 if(b.action!=="save")fail("Choose a report action.");
 if(prior&&b.version!==prior.version||!prior&&b.version!==0)fail("Report changed. Reload first.",409);
 if(!prior&&rows.length>=50)fail("Saved report limit reached (50).",409);
 const def=validateDefinition(b.definition);if(rows.some(r=>r.id!==b.id&&r.definition.name.toLowerCase()===def.name.toLowerCase()))fail("A report with this name already exists.",409);
 if(def.pinned&&rows.filter(r=>r.id!==b.id&&r.definition.pinned).length>=6)fail("Pin at most six reports.",409);
 const record={id:b.id,version:(prior?.version||0)+1,definition:def,updatedAt:new Date().toISOString()};if(prior)rows[index]=record;else rows.push(record);return savedReports(shop);
}

export function schedulePeriod(frequency,now=Date.now()){
 const local=new Date(now+18000000),end=new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())),start=new Date(end);
 if(frequency==="daily")start.setUTCDate(start.getUTCDate()-1);
 else if(frequency==="weekly"){end.setUTCDate(end.getUTCDate()-(end.getUTCDay()+6)%7);start.setTime(end.getTime());start.setUTCDate(start.getUTCDate()-7);}
 else if(frequency==="monthly"){end.setUTCDate(1);start.setTime(end.getTime());start.setUTCMonth(start.getUTCMonth()-1);}
 else return null;
 end.setUTCDate(end.getUTCDate()-1);return {from:start.toISOString().slice(0,10),to:end.toISOString().slice(0,10)};
}
export function nextScheduledReport(shop,now=Date.now()){
 for(const r of shop.customReports||[]){const range=schedulePeriod(r.definition.schedule,now);if(range&&r.lastScheduledTo!==range.to)return {record:r,range};}return null;
}
export function generateScheduledReport(shop,now=Date.now()){
 const next=nextScheduledReport(shop,now);if(!next)return false;
 const {record,range}=next,result=customReport(shop,{...record.definition,...range}),limit=100;
 const snapshot={reportId:record.id,version:record.version,from:range.from,to:range.to,generatedAt:new Date(now).toISOString(),result:{...result,rows:result.rows.slice(0,limit)},truncated:result.rows.length>limit};
 const rows=(shop.customReportSnapshots||[]).filter(s=>s.reportId!==record.id||s.version!==record.version||s.to!==range.to);
 shop.customReportSnapshots=[snapshot,...rows].slice(0,10);record.lastScheduledTo=range.to;recordReportRun(shop,result,record,"Scheduled",now);return true;
}
export function scheduledSnapshots(shop){return (shop.customReportSnapshots||[]).filter(s=>(shop.customReports||[]).some(r=>r.id===s.reportId));}

export function recordReportRun(shop,result,record=null,kind="Manual",now=Date.now()){
 const entry={id:crypto.randomUUID(),reportId:record?.id??null,version:record?.version??null,name:result.definition.name,kind,from:result.definition.from,to:result.definition.to,generatedAt:new Date(now).toISOString(),rowCount:result.rows.length,result:{...result,rows:result.rows.slice(0,100)},truncated:result.rows.length>100};
 shop.customReportHistory=[entry,...(shop.customReportHistory||[])].slice(0,20);return entry;
}
export function runSavedOrDraftReport(shop,b,now=Date.now()){
 let record=null,definition=b;
 if(b.savedId!==undefined&&b.savedId!==null){record=(shop.customReports||[]).find(r=>r.id===b.savedId);if(!record)fail("Saved report unavailable.",404);if(record.version!==b.savedVersion)fail("Report changed. Reload first.",409);definition=record.definition;}
 const result=customReport(shop,definition);recordReportRun(shop,result,record,"Manual",now);return result;
}
export function reportHistory(shop){return (shop.customReportHistory||[]).map(({result,...entry})=>entry);}
export function reportHistoryResult(shop,id){const entry=(shop.customReportHistory||[]).find(r=>r.id===id);if(!entry)fail("Report history unavailable.",404);return {result:entry.result,truncated:entry.truncated,rowCount:entry.rowCount};}
export function dashboardReports(shop){return (shop.customReports||[]).filter(r=>r.definition.pinned).slice(0,6).map(r=>{const h=(shop.customReportHistory||[]).find(x=>x.reportId===r.id&&x.version===r.version);return {id:r.id,name:r.definition.name,metrics:r.definition.metrics,from:h?.from??r.definition.from,to:h?.to??r.definition.to,total:h?.result.total??null,generatedAt:h?.generatedAt??null};});}
