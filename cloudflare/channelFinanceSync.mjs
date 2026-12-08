import {tiktokRequest} from "./tiktokWrites.mjs";
import {ebayFinanceHeaders} from "./marketplaceAdapters.mjs";
import {amazonFinancialRead} from "./amazonChannelSync.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const channels=["amazon","tiktok","ebay"];
const decimal=v=>typeof v==="string"&&/^-?\d{1,12}(?:\.\d{1,6})?$/.test(v)?v:null;
const safe=(x,n=150)=>typeof x==="string"?x.slice(0,n):"";
const config=(s,ch)=>((s.channelFinanceSync??={})[ch]??={enabled:false,connection:"",revision:0,entries:[]});
function observations(s,ch,conn){return ch==="amazon"?(s.amazonOrderObservations||[]).filter(o=>o.connectionRevision===conn):(s.otherOrderSync?.[ch]?.connection===conn?s.otherOrderSync[ch].rows:[]);}
export function financeSyncView(s,connections){return {channels:channels.map(channel=>{const c=s.channelFinanceSync?.[channel];return {channel,connected:!!connections[channel],enabled:!!c?.enabled,reconnect:!!c?.enabled&&c.connection!==connections[channel],revision:c?.revision||0,entries:c&&connections[channel]&&c.connection===connections[channel]?(c.entries||[]).map(({page,staged,...e})=>({...e,more:!!page})):[]};})};}
export function configureFinanceSync(s,b,connections){if(!channels.includes(b.channel)||typeof b.enabled!=="boolean")fail("Choose a finance channel.");const c=config(s,b.channel),conn=connections[b.channel];if(c.revision!==b.revision)fail("Settings changed. Refresh.",409);if(b.enabled&&(!conn||b.confirm!==true))fail("Confirm scheduled financial retrieval.",409);if(c.connection!==conn)c.entries=[];c.enabled=b.enabled;c.connection=conn||"";c.revision++;return financeSyncView(s,connections);}
export async function readTikTokFinance(c,externalId,fetcher=fetch){
 if(!/^[1-9]\d{0,29}$/.test(externalId))fail("Invalid order ID.");
 const d=(await tiktokRequest(c,"/finance/202501/orders/"+externalId+"/statement_transactions",null,fetcher)).data;
 if(d?.order_id!==externalId||!/^[A-Z]{3}$/.test(d.currency||"")||!Array.isArray(d.sku_transactions)||d.sku_transactions.length>200)fail("Settlement identity requires review.",502);
 const amounts=Object.fromEntries(["revenue_amount","fee_and_tax_amount","shipping_cost_amount","settlement_amount"].map(k=>[k,decimal(d[k])]));
 if(Object.values(amounts).some(v=>v===null))fail("Settlement amount schema requires review.",502);
 return {currency:d.currency,...amounts,lines:d.sku_transactions.map(x=>({sku:safe(x.sku_id),statement:safe(x.statement_id),quantity:safe(x.quantity),settlement:decimal(x.settlement_amount),revenue:decimal(x.revenue_amount),refund:decimal(x.revenue_breakdown?.refund_subtotal_before_discount_amount),feeTax:decimal(x.fee_tax_amount),shipping:decimal(x.shipping_cost_amount)}))};
}
export function nextFinanceSync(s,connections,now=Date.now()){
 const out=[];
 for(const channel of channels){const c=s.channelFinanceSync?.[channel],conn=connections[channel];if(!c?.enabled||!conn||c.connection!==conn)continue;const entries=new Map(c.entries.map(e=>[e.externalId,e]));
  for(const o of observations(s,channel,conn)){if(!o.externalId||!Number.isFinite(Date.parse(o.createdAt))||now-Date.parse(o.createdAt)>90*86400000)continue;
   if(!["SHIPPED","PARTIALLY_SHIPPED","CANCELLED","DELIVERED","COMPLETED","IN_TRANSIT","FULFILLED","IN_PROGRESS"].includes(o.status))continue;
   const old=entries.get(o.externalId);if(!old&&c.entries.length>=200)continue;
   if(old?.lastAttempt&&now-Date.parse(old.lastAttempt)<(old.page?300000:24*3600000))continue;
   out.push({channel,connection:conn,revision:c.revision,externalId:o.externalId,page:old?.page??null,lastAttempt:old?.lastAttempt||""});
  }
 }return out.sort((a,b)=>a.lastAttempt.localeCompare(b.lastAttempt))[0]||null;
}
export function reserveFinanceSync(s,a,connections,now=new Date().toISOString()){const n=nextFinanceSync(s,connections,Date.parse(now));if(!n||JSON.stringify(n)!==JSON.stringify(a))return null;const c=config(s,a.channel);let e=c.entries.find(x=>x.externalId===a.externalId);if(!e){e={externalId:a.externalId};c.entries.push(e);}e.lastAttempt=now;e.status="Reading";return {...a,attemptAt:now};}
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
export async function executeFinanceSync(c,a,fetcher=fetch){return a.channel==="amazon"?amazonFinancialRead(c,{externalId:a.externalId,page:a.page},fetcher):a.channel==="ebay"?readEbayFinance(c,a,fetcher):readTikTokFinance(c,a.externalId,fetcher);}
export function finishFinanceSync(s,a,result){
 const c=s.channelFinanceSync?.[a.channel],e=c?.entries.find(x=>x.externalId===a.externalId);if(!c?.enabled||c.connection!==a.connection||c.revision!==a.revision||!e||e.lastAttempt!==a.attemptAt)return;
 if(!result){e.status="Review";return;}
 if(a.channel==="amazon"||a.channel==="ebay"){
  const tx=new Map((a.page?e.staged||[]:[]).map(x=>[x.id,x]));for(const x of result.rows)tx.set(x.id,x);
  if(tx.size>500||result.nextPage&&result.nextPage===a.page){e.status="Review";e.page=null;delete e.staged;return;}
  if(result.nextPage){e.staged=[...tx.values()];e.page=result.nextPage;e.status="More pages";return;}
  e.transactions=[...tx.values()];e.page=null;delete e.staged;
 }else e.statement=result;
 e.status="Observed";e.observedAt=new Date().toISOString();
}
