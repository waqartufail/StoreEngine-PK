// Separate promotional consent from a one-off checkout reminder.
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export const workflowKinds=["welcome","birthday","winback"];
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
export function workflowSettings(input,previous={},now=Date.now()){
 if(!input||!workflowKinds.every(k=>typeof input[k]?.enabled==="boolean"))fail("Check workflow settings.");
 return Object.fromEntries(workflowKinds.map(k=>{const x=input[k],subject=String(x.subject||"").trim(),message=String(x.message||"").trim(),days=Number(x.days||0);if(x.enabled&&(!subject||subject.length>120||!message||message.length>1200)||k==="winback"&&(!Number.isInteger(days)||days<30||days>365))fail("Check workflow message and delay.");return [k,{enabled:x.enabled,subject:subject.slice(0,120),message:message.slice(0,1200),days:k==="winback"?days:0,startedAt:x.enabled?(previous[k]?.enabled?previous[k].startedAt:new Date(now).toISOString()):""}];}));
}
export function optedInSms(shop){return [...new Set((shop.customerAccounts||[]).filter(a=>a.marketing?.sms===true&&phoneValid(a.marketing.phone)).map(a=>a.marketing.phone))];}
export function workflowCandidates(shop,rules,now=Date.now()){
 const result=[],today=new Date(now).toISOString().slice(0,10);
 for(const a of shop.customerAccounts||[]){
  if(!a.marketing?.email||!a.marketing.emailSince||!shop.subscribers?.some(s=>s.email===a.email&&s.marketingConsent&&!s.unsubscribed))continue;
  const consent=Date.parse(a.marketing.emailSince);
  const orders=(shop.orders||[]).filter(o=>o.customerUid===a.uid&&o.status==="Delivered"&&(o.isCod||o.paymentVerified)&&!o.refunds?.length).sort((x,y)=>Date.parse(y.createdAt)-Date.parse(x.createdAt));
  for(const kind of workflowKinds){const w=rules?.[kind],start=Date.parse(w?.startedAt);if(!w?.enabled||!Number.isFinite(start))continue;let event="";
   if(kind==="welcome"&&consent>=start&&now-consent<=7*86400000)event=a.marketing.emailSince;
   if(kind==="birthday"&&a.marketing.birthday===today.slice(5)&&now>=start)event=today;
   if(kind==="winback"&&orders[0]&&now-Date.parse(orders[0].createdAt)>=w.days*86400000&&now-Date.parse(orders[0].createdAt)<(w.days+7)*86400000&&now>=start)event=String(orders[0].id);
   if(event)result.push({kind,uid:a.uid,event,recipient:a.email,subject:w.subject,message:w.message});
  }
 }return result;
}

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
