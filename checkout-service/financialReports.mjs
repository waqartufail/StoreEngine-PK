import {configureAccounting} from "./accountingPolicy.mjs";
import {configureSettlement} from "./settlementAccounting.mjs";
import {configureExpenseEvidence} from "./automaticExpenses.mjs";
// Store-scoped reporting, monetary arithmetic in integer paisa.
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const minor=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&Number.isSafeInteger(Math.round(v*100))?Math.round(v*100):null;
const val=v=>minor(v)??0;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const day=v=>{const n=Date.parse(v);return Number.isFinite(n)?new Date(n+5*3600000).toISOString().slice(0,10):"";};
const categories=["Courier","Payment fees","Operating","Marketing","Other"];
const testOrder=o=>o.gatewayPayment?.environment==="sandbox"||o.paymentEnvironment==="sandbox";
export function snapshotCost(shop,items){
 const byId=new Map(shop.products.map(p=>[p.id,p]));
 return items.map(i=>{
  const parts=i.bundleComponents||[{productId:i.productId??i.id,quantity:i.quantity}];
  let sum=0;
  for(const p of parts){const cost=minor(byId.get(p.productId)?.costPrice);if(cost===null||cost===0||!Number.isSafeInteger(p.quantity)||p.quantity<1)return null;sum+=cost*p.quantity;}
  return Number.isSafeInteger(sum)?sum:null;
 });
}
function range(query){const today=day(new Date().toISOString()),from=query.get("from")||today.slice(0,7)+"-01",to=query.get("to")||today,group=query.get("group")||"day";if(!date(from)||!date(to)||from>to||Date.parse(to)-Date.parse(from)>366*86400000||!["day","month","year"].includes(group))fail("Choose a valid reporting range of up to 367 days.");return {from,to,group};}
const inRange=(d,r)=>d&&d>=r.from&&d<=r.to;
const bucket=(d,g)=>d.slice(0,g==="year"?4:g==="month"?7:10);
const row=()=>({orders:0,cancelled:0,gross:0,productDiscount:0,discounts:0,shipping:0,tax:0,refunds:0,netOrderValue:0,confirmedPaymentValue:0,deliveredCodValue:0,cogs:0,unknownCostOrders:0,commission:0});
function add(t,o,snapshot){t.orders++;const subtotal=val(o.subtotal),gross=(o.items||[]).reduce((n,i)=>n+val(i.listPrice??i.unitPrice)*(i.quantity||0),0),discount=val(o.couponDiscount)+val(o.newsletterDiscount)+val(o.loyaltyDiscount),shipping=val(o.shipping),tax=val(o.tax),refunds=(o.refunds||[]).reduce((n,r)=>n+val(r.amount),0);t.gross+=Math.max(gross,subtotal);t.productDiscount+=Math.max(0,gross-subtotal);t.discounts+=discount;t.shipping+=shipping;t.tax+=Math.max(0,tax-(o.pos?.returns||[]).reduce((n,r)=>n+(Number.isSafeInteger(r.taxRefund)?r.taxRefund:0),0));t.refunds+=refunds;t.netOrderValue+=val(o.total)-refunds;
 if(o.paymentVerified)t.confirmedPaymentValue+=val(o.total)-refunds;else if(o.isCod&&o.status==="Delivered")t.deliveredCodValue+=val(o.total)-refunds;
 t.commission+=val(o.affiliateCommission);
 if(!Array.isArray(snapshot)||snapshot.length!==(o.items||[]).length||!snapshot.length||snapshot.some(x=>!Number.isSafeInteger(x)||x<0)){t.unknownCostOrders++;return;}
 let cost=snapshot.reduce((n,x)=>n+x,0);for(const r of o.returns||[]){if(r.status==="Received"&&r.restocked&&Number.isInteger(r.line)&&o.items[r.line]?.quantity>0&&Number.isSafeInteger(r.quantity))cost-=Math.round(snapshot[r.line]*r.quantity/o.items[r.line].quantity);}t.cogs+=Math.max(0,cost);
}
export function financialReport(shop,query){
 const status=query.get("status")||"";
 if(status&&!["Pending","Confirmed","Processing","Shipped","Delivered","Cancelled"].includes(status))fail("Unknown order status.");
 const r=range(query),totals=row(),groups=new Map(),review=[];let sandboxExcluded=0;
 for(const o of shop.orders||[]){if(status&&o.status!==status)continue;const d=day(o.createdAt);if(!inRange(d,r))continue;if(testOrder(o)){sandboxExcluded++;continue;}const key=bucket(d,r.group);if(!groups.has(key))groups.set(key,row());const g=groups.get(key);if(o.status==="Cancelled"){totals.cancelled++;g.cancelled++;continue;}const costs=shop.reportCosts?.[String(o.id)];add(totals,o,costs);add(g,o,costs);if(!Array.isArray(costs)||costs.length!==o.items?.length||!costs.length||costs.some(x=>!Number.isSafeInteger(x)||x<0))review.push({id:o.id,number:o.orderNumber||String(o.id),date:d,items:(o.items||[]).map((i,n)=>({name:i.productName,quantity:i.quantity,cost:costs?.[n]??null}))});}
 const expenses=(shop.reportExpenses||[]).filter(x=>inRange(x.date,r)),expenseTotal=expenses.reduce((n,x)=>n+x.amount,0),expenseGroups=Object.fromEntries(categories.map(c=>[c,expenses.filter(x=>x.category===c).reduce((n,x)=>n+x.amount,0)]));
 const netExTax=totals.netOrderValue-totals.tax;const grossProfit=totals.unknownCostOrders?null:netExTax-totals.cogs;
 return {...r,status,currency:"PKR",basis:"Order-date cohort; refunds to date; booked order value, not settled revenue",totals:{...totals,netExTax,grossProfit,expenseTotal,expenseGroups,estimatedProfit:grossProfit===null?null:grossProfit-totals.commission-expenseTotal},series:[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([period,x])=>({period,...x})),expenses,review:review.slice(0,100),sandboxExcluded};
}
export function changeFinancialReport(shop,b){
 if(["accountingSettings","accountingOverlap"].includes(b.action))return configureAccounting(shop,b);
 if(b.action==="settlementSettings"||b.action==="settlementStatement")return configureSettlement(shop,{...b,action:b.action==="settlementSettings"?"settings":"statement"});
 if(b.action==="automaticExpenseSettings"||b.action==="automaticExpenseStatement")return configureExpenseEvidence(shop,{...b,action:b.action==="automaticExpenseSettings"?"settings":"statement"});
 if(b.action==="cost"){const o=(shop.orders||[]).find(o=>o.id===b.orderId);if(!o||testOrder(o)||o.status==="Cancelled")fail("Order unavailable.",404);if(!Array.isArray(b.costs)||b.costs.length!==o.items?.length||b.costs.some(x=>minor(x)===null))fail("Enter confirmed line costs in PKR.");if(b.confirm!==true)fail("Confirm historical cost correction.");(shop.reportCosts??={})[String(o.id)]=b.costs.map(minor);return {saved:true};}
 const rows=shop.reportExpenses??=[];
 if(b.action==="removeExpense"){if(typeof b.id!=="string")fail("Select expense.");shop.reportExpenses=rows.filter(x=>x.id!==b.id);return {saved:true};}
 if(b.action!=="expense"||!date(b.date)||!categories.includes(b.category)||minor(b.amount)===null||minor(b.amount)<=0||typeof b.note!=="string"||!b.note.trim()||b.note.length>160)fail("Enter expense date, category, positive amount and description.");
 if(rows.length>=2000)fail("Expense record limit reached.",409);
 if(typeof b.id!=="string"||!/^[a-f0-9-]{36}$/i.test(b.id))fail("Invalid expense reference.");const prior=rows.find(x=>x.id===b.id);if(prior){if(prior.amount!==minor(b.amount)||prior.date!==b.date||prior.category!==b.category||prior.note!==b.note.trim())fail("Expense reference already used.",409);return {saved:true};}
 rows.push({id:b.id,date:b.date,category:b.category,amount:minor(b.amount),note:b.note.trim()});return {saved:true};
}
