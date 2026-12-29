import {darazRequest} from "./orderDetails.mjs";
import {tiktokRequest} from "./tiktokWrites.mjs";
import {ebayFinanceHeaders} from "./marketplaceAdapters.mjs";
import {amazonFinancialRead} from "./amazonChannelSync.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const channels=["amazon","tiktok","ebay","daraz"];
const decimal=v=>typeof v==="string"&&/^-?\d{1,12}(?:\.\d{1,6})?$/.test(v)?v:null;
const safe=(x,n=150)=>typeof x==="string"?x.slice(0,n):"";
const config=(s,ch)=>((s.channelFinanceSync??={})[ch]??={enabled:false,connection:"",revision:0,entries:[]});
function observations(s,ch,conn){return ch==="amazon"?(s.amazonOrderObservations||[]).filter(o=>o.connectionRevision===conn):(conn&&s.otherOrderSync?.[ch]?.connection===conn?s.otherOrderSync[ch].rows||[]:[]);}
export function financeSyncView(s,connections){return {channels:channels.map(channel=>{const c=s.channelFinanceSync?.[channel];return {channel,connected:!!connections[channel],enabled:!!c?.enabled,reconnect:!!c?.enabled&&c.connection!==connections[channel],revision:c?.revision||0,entries:c&&connections[channel]&&c.connection===connections[channel]?(c.entries||[]).map(({page,staged,...e})=>({...e,more:!!page})):[]};})};}
export function configureFinanceSync(s,b,connections){if(!channels.includes(b.channel)||typeof b.enabled!=="boolean")fail("Choose a finance channel.");const c=config(s,b.channel),conn=connections[b.channel];if(c.revision!==b.revision)fail("Settings changed. Refresh.",409);if(b.enabled&&(!conn||b.confirm!==true))fail("Confirm scheduled financial retrieval.",409);if(c.connection!==conn)c.entries=[];c.enabled=b.enabled;c.connection=conn||"";c.revision++;return financeSyncView(s,connections);}
export async function readTikTokFinance(c,externalId,fetcher=fetch){
 if(!/^[1-9]\d{0,29}$/.test(externalId))fail("Invalid order ID.");
 const d=(await tiktokRequest(c,"/finance/202501/orders/"+externalId+"/statement_transactions",null,fetcher)).data;
 if(d?.order_id!==externalId||!/^[A-Z]{3}$/.test(d.currency||"")||!Array.isArray(d.sku_transactions)||d.sku_transactions.length>200)fail("Settlement identity requires review.",502);
 const amounts=Object.fromEntries(["revenue_amount","fee_and_tax_amount","shipping_cost_amount","settlement_amount"].map(k=>[k,decimal(d[k])]));
 if(Object.values(amounts).some(v=>v===null))fail("Settlement amount schema requires review.",502);
 const fee=d.fee_tax_breakdown?.fee,statementId=typeof d.statement_id==="string"?d.statement_id:"",stamp=Number(d.statement_time),postedAt=Number.isSafeInteger(stamp)&&stamp>0&&stamp<4102444800?new Date(stamp*1000).toISOString():"";const feeEvidence=fee&&typeof fee==="object"&&!Array.isArray(fee)&&statementId&&postedAt&&Object.keys(fee).length<=100&&Object.values(fee).every(v=>decimal(v)!==null)?{fees:fee,statementId,postedAt,...(typeof d.payment_id==="string"&&/^[A-Za-z0-9_-]{1,150}$/.test(d.payment_id)?{paymentId:d.payment_id}:{})}:null;
 return {currency:d.currency,...amounts,feeEvidence,lines:d.sku_transactions.map(x=>({sku:safe(x.sku_id),statement:safe(x.statement_id),quantity:safe(x.quantity),settlement:decimal(x.settlement_amount),revenue:decimal(x.revenue_amount),refund:decimal(x.revenue_breakdown?.refund_subtotal_before_discount_amount),feeTax:decimal(x.fee_tax_amount),shipping:decimal(x.shipping_cost_amount)}))};
}
export function nextFinanceSync(s,connections,now=Date.now()){
 const out=[];
 for(const channel of channels){const c=s.channelFinanceSync?.[channel],conn=connections[channel];if(!c?.enabled||!conn||c.connection!==conn)continue;const entries=new Map(c.entries.map(e=>[e.externalId,e]));
  for(const o of observations(s,channel,conn)){if(!o.externalId||!Number.isFinite(Date.parse(o.createdAt))||now-Date.parse(o.createdAt)>90*86400000)continue;
   if(!String(o.status||"").toUpperCase().split(/,\s*/).some(v=>["SHIPPED","PARTIALLY_SHIPPED","CANCELLED","CANCELED","DELIVERED","COMPLETED","IN_TRANSIT","FULFILLED","IN_PROGRESS","RETURNED","FAILED_DELIVERY"].includes(v)))continue;
   const old=entries.get(o.externalId);if(!old&&c.entries.length>=200)continue;
   if(old?.lastAttempt&&now-Date.parse(old.lastAttempt)<(old.page?300000:24*3600000))continue;
   out.push({channel,connection:conn,revision:c.revision,externalId:o.externalId,page:old?.page??null,lastAttempt:old?.lastAttempt||"",...(channel==="daraz"?{start:old?.page?old.start:new Date(Date.parse(o.createdAt)-86400000).toISOString().slice(0,10),end:old?.page?old.end:new Date(now).toISOString().slice(0,10)}:{})});
  }
 }return out.sort((a,b)=>a.lastAttempt.localeCompare(b.lastAttempt))[0]||null;
}
export function reserveFinanceSync(s,a,connections,now=new Date().toISOString()){const n=nextFinanceSync(s,connections,Date.parse(now));if(!n||JSON.stringify(n)!==JSON.stringify(a))return null;const c=config(s,a.channel);let e=c.entries.find(x=>x.externalId===a.externalId);if(!e){e={externalId:a.externalId};c.entries.push(e);}e.lastAttempt=now;if(a.channel==="daraz"){e.start=a.start;e.end=a.end;}e.status="Reading";return {...a,attemptAt:now};}
export async function readEbayFinance(c,a,fetcher=fetch){
 if(c.environment!=="production"||!/^[-A-Za-z0-9]{1,100}$/.test(a.externalId))fail("Production eBay finance account required.",409);
 const offset=a.page??0;if(!Number.isSafeInteger(offset)||offset<0||offset>10000)fail("Invalid transaction continuation.");
 const u=new URL("https://apiz.ebay.com/sell/finances/v1/transaction");u.searchParams.set("filter","orderId:{"+a.externalId+"}");u.searchParams.set("limit","50");u.searchParams.set("offset",String(offset));
 const res=await fetcher(u.href,{redirect:"manual",signal:AbortSignal.timeout(12000),headers:{Authorization:"Bearer "+c.token,Accept:"application/json",...await ebayFinanceHeaders(u.href,c.signing)}});
 if(!res.ok)fail("eBay finance permission or signature requirement needs review.",502);const data=await res.json();
 if(!Array.isArray(data.transactions)||data.transactions.length>50||!Number.isSafeInteger(data.total)||data.total<0)fail("Unexpected eBay transaction response.",502);
 const rows=data.transactions.map(x=>{const v=decimal(x.amount?.value);if(x.orderId!==a.externalId||!safe(x.transactionId)||v===null||Number(v)<0||!["CREDIT","DEBIT"].includes(x.bookingEntry)||!/^[A-Z]{3}$/.test(x.amount?.currency||""))fail("Transaction identity or amount mismatch.",502);return {id:safe(x.transactionId),type:safe(x.transactionType),status:safe(x.transactionStatus),postedAt:safe(x.transactionDate),currency:x.amount.currency,amount:x.bookingEntry==="DEBIT"&&Number(v)!==0?"-"+v:v,bookingEntry:x.bookingEntry,fee:decimal(x.totalFeeAmount?.value),feeCurrency:safe(x.totalFeeAmount?.currency),payoutId:safe(x.payoutId)};});
 if(offset+rows.length<data.total&&!rows.length)fail("Incomplete transaction page.",502);
 return {rows,nextPage:offset+rows.length<data.total?offset+rows.length:null};
}
export async function executeFinanceSync(c,a,fetcher=fetch){return a.channel==="amazon"?amazonFinancialRead(c,{externalId:a.externalId,page:a.page},fetcher):a.channel==="ebay"?readEbayFinance(c,a,fetcher):a.channel==="daraz"?readDarazFinance(c,a,fetcher):readTikTokFinance(c,a.externalId,fetcher);}
export function finishFinanceSync(s,a,result){
 const c=s.channelFinanceSync?.[a.channel],e=c?.entries.find(x=>x.externalId===a.externalId);if(!c?.enabled||c.connection!==a.connection||c.revision!==a.revision||!e||e.lastAttempt!==a.attemptAt)return;
 if(!result){e.status="Review";return;}
 if(a.channel==="amazon"||a.channel==="ebay"||a.channel==="daraz"){
  const tx=new Map((a.page?e.staged||[]:[]).map(x=>[x.id,x]));for(const x of result.rows){if(a.channel==="daraz"&&tx.has(x.id)&&JSON.stringify(tx.get(x.id))!==JSON.stringify(x)){e.status="Review";e.page=null;delete e.staged;return;}tx.set(x.id,x);}
  if(tx.size>500||result.nextPage&&result.nextPage===a.page){e.status="Review";e.page=null;delete e.staged;return;}
  if(result.nextPage){e.staged=[...tx.values()];e.page=result.nextPage;e.status="More pages";return;}
  e.transactions=[...tx.values()];e.page=null;delete e.staged;
 }else e.statement=result;
 e.status="Observed";e.observedAt=new Date().toISOString();
}

const darazId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,120}$/.test(x);
const dateOnly=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const exactAmount=x=>decimal(typeof x==="number"&&Number.isFinite(x)?String(x):x);
// Signed ledger amounts remain separate from bank deposits. Pakistan account is PKR;
// reject an explicit foreign currency and never infer a missing transaction amount.
export async function readDarazFinance(c,a,fetcher=fetch){
 if(!/^[1-9]\d{0,29}$/.test(a.externalId)||!dateOnly(a.start)||!dateOnly(a.end)||Date.parse(a.end)<Date.parse(a.start)||Date.parse(a.end)-Date.parse(a.start)>92*86400000)fail("Invalid Daraz finance window.");
 const offset=a.page??0;if(!Number.isSafeInteger(offset)||offset<0||offset>10000)fail("Invalid Daraz finance continuation.");
 const r=await darazRequest(c,"/finance/transaction/detail/get",{start_time:a.start,end_time:a.end,trade_order_id:a.externalId,limit:"50",offset:String(offset)},fetcher);
 const data=r.data;if(!Array.isArray(data)||data.length>50)fail("Daraz transaction schema needs review.",502);
 const seen=new Set(),rows=data.map(x=>{const id=x.transaction_number,amount=exactAmount(x.amount);if(!darazId(id)||seen.has(id)||String(x.order_no)!==a.externalId||amount===null||x.currency&&x.currency!=="PKR")fail("Daraz transaction identity or amount mismatch.",502);seen.add(id);return {id,type:safe(x.transaction_type),...(x.fee_type!=null?{feeType:safe(String(x.fee_type)),feeName:safe(x.fee_name)}:{}),status:safe(x.paid_status),postedAt:safe(x.transaction_date),currency:"PKR",amount,fee:null,withholding:exactAmount(x.WHT_amount),statement:safe(x.statement),payoutId:safe(x.statement),orderItemId:safe(String(x.orderItem_no??"")),sku:safe(x.seller_sku)};});
 return {rows,nextPage:rows.length===50?offset+50:null};
}
export async function readDarazPayouts(c,createdAfter,fetcher=fetch){
 if(!dateOnly(createdAfter))fail("Choose statement start date.");
 const r=await darazRequest(c,"/finance/payout/status/get",{created_after:createdAfter},fetcher);if(!Array.isArray(r.data)||r.data.length>200)fail("Daraz payout schema needs review.",502);
 const seen=new Set();return r.data.map(x=>{const id=x.statement_number,match=/^(-?\d{1,12}(?:\.\d{1,6})?)\s+PKR$/.exec(String(x.payout||""));if(!darazId(id)||seen.has(id)||!match)fail("Daraz payout identity or currency mismatch.",502);seen.add(id);return {id,amount:match[1],currency:"PKR",status:safe(String(x.paid??"")),createdAt:safe(x.created_at),updatedAt:safe(x.updated_at),opening:exactAmount(x.opening_balance),closing:exactAmount(x.closing_balance),revenue:exactAmount(x.item_revenue),shipping:exactAmount(x.shipment_fee),fees:exactAmount(x.fees_total),refunds:exactAmount(x.refunds)};});
}
export function darazPayoutView(s,connection){const x=s.darazPayouts;return {connected:!!connection,statements:x&&x.connection===connection?x.rows:[],observedAt:x&&x.connection===connection?x.observedAt:null};}
export function saveDarazPayouts(s,connection,rows){if(!connection||!Array.isArray(rows))fail("Invalid Daraz payout observation.");s.darazPayouts={connection,rows,observedAt:new Date().toISOString()};return darazPayoutView(s,connection);}
