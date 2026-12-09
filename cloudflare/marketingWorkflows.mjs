import {historicOrderId} from "../checkout-service/recoveredIdentity.mjs";
// Separate promotional consent from a one-off checkout reminder.
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export const workflowKinds=["welcome","birthday","winback","firstPurchase","repeatPurchase","vip","reviewRequest","reorder"];
const phoneValid=v=>typeof v==="string"&&/^\+[1-9][0-9]{7,14}$/.test(v);
const dayValid=v=>typeof v==="string"&&/^\d{2}-\d{2}$/.test(v)&&Number(v.slice(0,2))>=1&&Number(v.slice(0,2))<=12&&Number(v.slice(3))>=1&&Number(v.slice(3))<=new Date(Date.UTC(2024,Number(v.slice(0,2)),0)).getUTCDate();
export function preferences(shop,account,user,b,now=Date.now()){
 const old=account.marketing||{},verifiedPhone=phoneValid(user.phone)?user.phone:"";
 if(b.operation==="save"){
  if(typeof b.email!=="boolean"||typeof b.sms!=="boolean"||typeof b.birthday!=="string"||b.birthday&&!dayValid(b.birthday))fail("Check marketing preferences.");
  if(b.sms&&!verifiedPhone)fail("Link and verify a mobile number with Firebase first.");
  account.marketing={email:b.email,sms:b.sms,phone:b.sms?verifiedPhone:"",birthday:b.email?b.birthday:"",emailSince:b.email?(old.email&&old.emailSince||new Date(now).toISOString()):"",updatedAt:new Date(now).toISOString()};
  // Opt-out also applies to the existing newsletter campaign.
  const sub=shop.subscribers?.find(x=>x.email===account.email);
  if(sub){sub.marketingConsent=b.email;sub.unsubscribed=!b.email;}
  else if(b.email){shop.subscribers??=[];shop.subscribers.push({email:account.email,joined:new Date(now).toISOString(),marketingConsent:true,used:false,code:""});}
 }else if(b.operation!=="list")fail("Unknown preference operation.");
 const m=account.marketing||{};
 return {email:m.email??!!shop.subscribers?.some(x=>x.email===account.email&&x.marketingConsent&&!x.unsubscribed),sms:!!m.sms&&m.phone===verifiedPhone,birthday:m.birthday||"",phone:verifiedPhone};
}
const advancedKinds=["firstPurchase","repeatPurchase","vip","reviewRequest","reorder"];
const defaults={firstPurchase:1,repeatPurchase:1,vip:1,reviewRequest:7,reorder:30};
export function workflowSettings(input,previous={},now=Date.now()){
 if(!input||!["welcome","birthday","winback"].every(k=>typeof input[k]?.enabled==="boolean"))fail("Check workflow settings.");
 return Object.fromEntries(workflowKinds.map(k=>{const x=input[k]??previous[k]??{enabled:false,days:defaults[k]||0};if(typeof x.enabled!=="boolean")fail("Invalid workflow state.");const subject=String(x.subject||"").trim(),message=String(x.message||"").trim(),days=Number(x.days??defaults[k]??0),minOrders=Number(x.minOrders??(k==="vip"?5:2)),minSpend=Number(x.minSpend??(k==="vip"?10000:0)),channel=x.channel||"email";
 if(!["email","sms"].includes(channel)||!advancedKinds.includes(k)&&channel!=="email"||x.enabled&&(!subject||subject.length>120||!message||message.length>(channel==="sms"?320:1200))||k==="winback"&&(!Number.isInteger(days)||days<30||days>365)||advancedKinds.includes(k)&&(!Number.isInteger(days)||days<0||days>365)||!Number.isInteger(minOrders)||minOrders<1||minOrders>1000||!Number.isFinite(minSpend)||minSpend<0||minSpend>100000000)fail("Check workflow message, conditions and delay.");
 return [k,{enabled:x.enabled,subject:subject.slice(0,120),message:message.slice(0,1200),days:k==="winback"||advancedKinds.includes(k)?days:0,minOrders,minSpend,channel,startedAt:x.enabled?(previous[k]?.enabled?previous[k].startedAt||new Date(now).toISOString():new Date(now).toISOString()):""}];}));
}
export function optedInSms(shop){return [...new Set((shop.customerAccounts||[]).filter(a=>a.marketing?.sms===true&&phoneValid(a.marketing.phone)).map(a=>a.marketing.phone))];}
export function workflowCandidates(shop,rules,now=Date.now()){
 const result=[],today=new Date(now).toISOString().slice(0,10),dayMs=86400000,ordersByCustomer=new Map();
 for(const o of shop.orders||[]){if(!o.customerUid||o.status!=="Delivered"||!(o.isCod||o.paymentVerified)||o.refunds?.length||o.gatewayPayment?.environment==="sandbox"||o.paymentEnvironment==="sandbox")continue;const list=ordersByCustomer.get(o.customerUid)||[];list.push(o);ordersByCustomer.set(o.customerUid,list);}
 for(const a of shop.customerAccounts||[]){
  const emailAllowed=!!(a.marketing?.email&&a.marketing.emailSince&&shop.subscribers?.some(s=>s.email===a.email&&s.marketingConsent&&!s.unsubscribed)),smsAllowed=a.marketing?.sms===true&&phoneValid(a.marketing.phone);
  if(!emailAllowed&&!smsAllowed)continue;
  const consent=Date.parse(a.marketing?.emailSince),orders=(ordersByCustomer.get(a.uid)||[]).slice().sort((x,y)=>Date.parse(y.deliveredAt||y.updatedAt||y.createdAt)-Date.parse(x.deliveredAt||x.updatedAt||x.createdAt)),latest=orders[0],oldest=orders.at(-1),lifetime=orders.reduce((n,o)=>n+Math.max(0,Number(o.total)||0),0);
  const eventAt=o=>Date.parse(o?.deliveredAt||o?.updatedAt||o?.createdAt),within=(at,days,start)=>Number.isFinite(at)&&at>=start&&now-at>=days*dayMs&&now-at<(days+7)*dayMs;
  for(const kind of workflowKinds){const w=rules?.[kind],start=Date.parse(w?.startedAt),channel=w?.channel||"email";if(!w?.enabled||!Number.isFinite(start)||channel==="email"&&!emailAllowed||channel==="sms"&&!smsAllowed||!["email","sms"].includes(channel))continue;let event="";
   if(kind==="welcome"&&consent>=start&&now-consent<=7*dayMs&&now>=consent)event=a.marketing.emailSince;
   if(kind==="birthday"&&a.marketing.birthday===today.slice(5)&&now>=start)event=today;
   if(kind==="winback"&&latest&&now-eventAt(latest)>=w.days*dayMs&&now-eventAt(latest)<(w.days+7)*dayMs&&now>=start)event=String(historicOrderId(shop,latest));
   if(kind==="firstPurchase"&&oldest&&within(eventAt(oldest),w.days,start))event=String(historicOrderId(shop,oldest));
   if(kind==="repeatPurchase"&&orders.length>=Math.max(2,w.minOrders||2)&&latest&&within(eventAt(latest),w.days,start))event=String(historicOrderId(shop,latest));
   if(kind==="vip"&&orders.length>=(w.minOrders||5)&&lifetime>=(w.minSpend||0)&&latest&&within(eventAt(latest),w.days,start))event="qualification";
   if(kind==="reviewRequest"&&latest&&within(eventAt(latest),w.days,start))event=String(historicOrderId(shop,latest));
   if(kind==="reorder"&&latest&&within(eventAt(latest),w.days,start))event=String(historicOrderId(shop,latest));
   if(advancedKinds.includes(kind)&&event&&kind!=="vip"&&lifetime<(w.minSpend||0))event="";
   if(event)result.push({kind,uid:a.uid,event,channel,recipient:channel==="sms"?a.marketing.phone:a.email,subject:w.subject,message:w.message});
  }
 }return result;
}
export function workflowEligible(shop,rules,job,reference,now=Date.now()){return workflowCandidates(shop,rules,now).some(x=>"workflow:"+x.kind===job.kind&&x.channel===job.channel&&x.recipient===job.recipient&&x.uid+":"+x.event===reference);}
// Campaign creation is atomic: reject unsupported audience sizes rather than silently dropping consented recipients.
export function campaignRecipients(shop,channel){
 if(!["email","sms"].includes(channel))fail("Invalid campaign channel.");
 const rows=channel==="sms"?optedInSms(shop):[...new Set((shop.subscribers||[]).filter(x=>x.marketingConsent===true&&!x.unsubscribed&&typeof x.email==="string"&&x.email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email)).map(x=>x.email))];
 if(rows.length>1000)fail("Campaign exceeds the 1,000 recipient limit. No recipients were queued.",409);return rows;
}
// Rotate over all candidates, keeping each scheduled invocation within Worker limits.
export function workflowWindow(candidates,offset=0,size=200){
 const total=candidates.length;if(!total)return {rows:[],next:0};const start=Number.isSafeInteger(offset)&&offset>=0?offset%total:0;const count=Math.min(size,total);return {rows:Array.from({length:count},(_,i)=>candidates[(start+i)%total]),next:(start+count)%total};
}
