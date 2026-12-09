import {saveProviderOrderObservations,providerOrderView} from "./channelOperations.mjs";
import {processChannelStock} from "./channelStockLedger.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const iso=n=>new Date(n).toISOString();
const cfg=shop=>shop.amazonAutoOrders??={enabled:false,revision:0,connection:"",cursor:null,window:null,lastAttempt:null,status:"Disabled"};
export function orderSyncView(shop,connection){const c=shop.amazonAutoOrders||{enabled:false,revision:0,status:"Disabled"};return {enabled:c.enabled,revision:c.revision,status:c.enabled&&c.connection!==connection?"Reconnect":c.status,cursor:c.cursor||null,lastAttempt:c.lastAttempt||null,more:!!c.window?.page,connected:!!connection,orders:providerOrderView(shop,connection).rows.length};}
export function configureOrderSync(shop,b,connection,now=Date.now()){
 const c=cfg(shop);if(c.revision!==b.revision||typeof b.enabled!=="boolean")fail("Settings changed. Refresh.",409);
 if(b.enabled&&(!connection||b.confirm!==true))fail("Connect Amazon and confirm automatic read-only import.",409);
 if(c.connection!==connection){c.cursor=null;c.window=null;c.lastAttempt=null;}
 if(b.enabled&&!c.cursor)c.cursor=iso(now-7*86400000);
 c.enabled=b.enabled;c.connection=connection||"";c.revision++;c.status=b.enabled?"Pending":"Disabled";return orderSyncView(shop,connection);
}
export function nextOrderSync(shop,connection,now=Date.now()){
 const c=shop.amazonAutoOrders;if(!c?.enabled||!connection||c.connection!==connection||c.lastAttempt&&now-Date.parse(c.lastAttempt)<300000)return null;
 const before=Math.min(now-180000,Date.parse(c.cursor)+30*86400000);
 const window=c.window||{after:c.cursor,before:iso(before),page:null};
 if(Date.parse(window.before)<=Date.parse(window.after))return null;
 return {revision:c.revision,connection,window};
}
export function reserveOrderSync(shop,expected,connection,now=Date.now()){
 const next=nextOrderSync(shop,connection,now);if(!next||JSON.stringify(next)!==JSON.stringify(expected))return null;
 const c=cfg(shop);c.window=expected.window;c.lastAttempt=iso(now);c.status="Reading";return {...expected,attemptAt:c.lastAttempt};
}
export function finishOrderSync(shop,attempt,result){
 const c=shop.amazonAutoOrders;if(!c?.enabled||c.connection!==attempt.connection||c.revision!==attempt.revision||c.lastAttempt!==attempt.attemptAt)return;
 if(!result){c.status="Review";return;}
 if(result.nextPage&&result.nextPage===attempt.window.page){c.status="Review";return;}
 saveProviderOrderObservations(shop,attempt.connection,result);
 processChannelStock(shop,"amazon",attempt.connection,result.rows);
 if(result.nextPage){c.window={...attempt.window,page:result.nextPage};c.status="More pages";}
 else{c.cursor=iso(Math.max(Date.parse(attempt.window.after)+1,Date.parse(attempt.window.before)-120000));c.window=null;c.status="Observed";}
}
const hosts={na:"https://sellingpartnerapi-na.amazon.com",eu:"https://sellingpartnerapi-eu.amazon.com",fe:"https://sellingpartnerapi-fe.amazon.com"};
const opt=()=>({redirect:"manual",signal:AbortSignal.timeout(12000)});
export async function amazonToken(c,fetcher=fetch){const r=await fetcher("https://api.amazon.com/auth/o2/token",{...opt(),method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"refresh_token",refresh_token:c.refreshToken,client_id:c.clientId,client_secret:c.clientSecret})});if(!r.ok)fail("Amazon authentication failed.",502);const t=(await r.json()).access_token;if(typeof t!=="string"||!t||t.length>8000||!/^[\x21-\x7e]+$/.test(t))fail("Amazon authentication failed.",502);return t;}
const safe=(v,n=150)=>typeof v==="string"?v.slice(0,n):"";
const money=v=>{if(!v||typeof v.currencyCode!=="string"||!/^[A-Z]{3}$/.test(v.currencyCode)||!/^[-]?\d{1,12}(?:\.\d{1,6})?$/.test(String(v.currencyAmount)))return null;return {currency:v.currencyCode,amount:String(v.currencyAmount)};};
export async function amazonFinancialRead(c,b,fetcher=fetch){
 if(!Object.hasOwn(hosts,c.region)||typeof b.externalId!=="string"||!/^\d{3}-\d{7}-\d{7}$/.test(b.externalId))fail("Choose an Amazon order.");
 const token=await amazonToken(c,fetcher),u=new URL(hosts[c.region]+"/finances/2024-06-19/transactions");u.searchParams.set("marketplaceId",c.marketplaceId);u.searchParams.set("relatedIdentifierName","ORDER_ID");u.searchParams.set("relatedIdentifierValue",b.externalId);
 if(b.page){if(typeof b.page!=="string"||b.page.length>8000)fail("Invalid continuation.");u.searchParams.set("nextToken",b.page);}
 const res=await fetcher(u.href,{...opt(),headers:{"x-amz-access-token":token,"User-Agent":"Buildzy/1.0"}});if(!res.ok)fail("Amazon finance lookup failed (HTTP "+res.status+").",502);const data=(await res.json()).payload;if(!Array.isArray(data?.transactions)||data.transactions.length>200)fail("Unexpected finance response.",502);
 const rows=data.transactions.map(x=>{const meta=x.sellingPartnerMetadata,amount=money(x.totalAmount);if(meta?.sellingPartnerId!==c.sellerId||(meta.marketplaceId||x.marketplaceDetails?.marketplaceId)!==c.marketplaceId||!x.relatedIdentifiers?.some(y=>y.relatedIdentifierName==="ORDER_ID"&&y.relatedIdentifierValue===b.externalId)||!safe(x.transactionId)||!amount||!Number.isFinite(Date.parse(x.postedDate)))fail("Financial transaction identity or amount requires review.",502);const groupIds=(x.relatedIdentifiers||[]).filter(y=>y.relatedIdentifierName==="FINANCIAL_EVENT_GROUP_ID").map(y=>safe(y.relatedIdentifierValue));return {id:safe(x.transactionId),...(groupIds.length===1&&groupIds[0]?{financialEventGroupId:groupIds[0]}:{}),type:safe(x.transactionType),status:safe(x.transactionStatus),postedAt:iso(Date.parse(x.postedDate)),...amount,breakdowns:financeBreakdowns(x.breakdowns)};});
 const nextPage=data.nextToken||null;if(nextPage!==null&&(typeof nextPage!=="string"||nextPage.length>8000||nextPage===b.page))fail("Finance continuation invalid.",502);return {rows,nextPage};
}
export function financeView(shop,connection){return {connected:!!connection,orders:(shop.amazonFinance||[]).filter(r=>r.connection===connection).map(({connection,page,...r})=>({...r,more:!!page}))};}
export function financeRequest(shop,connection,externalId,more){if(!providerOrderView(shop,connection).rows.some(x=>x.externalId===externalId))fail("Import the matching Amazon order first.",409);const prior=(shop.amazonFinance||[]).find(x=>x.externalId===externalId&&x.connection===connection);if(more&&!prior?.page)fail("No further financial page.",409);return {externalId,page:more?prior.page:null,expected:prior?.revision||0};}
export function saveFinance(shop,connection,request,result){const list=shop.amazonFinance??=[],i=list.findIndex(x=>x.externalId===request.externalId&&x.connection===connection),prior=list[i];if((prior?.revision||0)!==request.expected)fail("Finance observation changed. Refresh.",409);
 const tx=new Map((request.page?prior.rows:[]).map(x=>[x.id,x]));for(const r of result.rows)tx.set(r.id,r);if(tx.size>500)fail("Finance result limit reached. Review in Seller Central.",409);
 const row={externalId:request.externalId,connection,revision:request.expected+1,rows:[...tx.values()],page:result.nextPage,observedAt:iso(Date.now())};if(i<0)list.push(row);else list[i]=row;if(list.length>100)list.shift();return financeView(shop,connection);}

function financeBreakdowns(rows,depth=0,budget={n:0}){if(rows==null)return [];if(depth>8||!Array.isArray(rows)||rows.length>100||(budget.n+=rows.length)>1000)fail("Amazon financial breakdown incomplete.",502);return rows.map(y=>{const type=safe(y.breakdownType),amount=money(y.breakdownAmount);if(!type||!amount)fail("Amazon breakdown identity or amount missing.",502);const children=financeBreakdowns(y.breakdowns,depth+1,budget);return {type,money:amount,...(children.length?{children}:{})};});}
