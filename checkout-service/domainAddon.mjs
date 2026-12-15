import {domainIncluded,domainEntitled} from "./tierLimits.mjs";
import {reservedRegionalHost,regionalHostRoute} from "./regionalDomains.mjs";
// Paid custom-domain entitlement, separate from the store subscription.
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const feeValid=n=>Number.isFinite(n)&&n>0&&n<=10000000&&Math.round(n*100)/100===n;
export function normalizeHostname(raw,apex=false){
 if(typeof raw!=="string")return "";
 const host=raw.trim().toLowerCase().replace(/\.$/,"");
 // Initial release supports customer subdomains, not apex proxying or wildcards.
 if(host.length>253||!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){1,}[a-z][a-z0-9-]{1,62}$/.test(host)||(!apex&&host.split(".").length<3))return "";
 if(/\.(localhost|local|internal|test|invalid|example)$/.test(host)||/\.(pages\.dev|workers\.dev|github\.io|cloudflare\.com)$/.test(host))return "";
 return host;
}
const record=s=>s.domainAddon||{};
const paymentMethods=methods=>methods.filter(m=>m.enabled);
const publicConfig=state=>({fee:state.domainAddonFee??null});
function removeDomain(s,b){
 const d=record(s),domain=d.domain;
 if(!domain||domain.requestId!==b.requestId)fail("Domain request changed. Refresh.",409);
 const cancel=b.action==="CancelPending";
 if(cancel&&domain.status!=="Pending")fail("Only pending domains can be cancelled.",409);
 if(b.confirm!==true)fail("Confirm domain removal.");
 const now=new Date().toISOString();
 const retire=x=>({hostname:x.hostname,requestId:x.requestId,cloudflareId:x.cloudflareId||x.checkedCloudflareId||null,retiredAt:now,redirect:false});
 const history=[...(d.retiredDomains||[]),retire(domain)];
 if(!cancel&&d.previousActive)history.push(retire(d.previousActive));
 s.domainAddon={...d,domain:cancel?d.previousActive||null:null,previousActive:null,retiredDomains:cancel?history:history.map(x=>({...x,redirect:false}))};
}
export function merchantDomain(state,s,method,b,methods=[],selfService=false){
 selfService=domainIncluded(s,selfService);
 const d=record(s);
 if(method==="GET")return {...publicConfig(state),fee:selfService?0:state.domainAddonFee??null,selfService,license:d.license||null,domain:d.domain||null,previousActive:d.previousActive||null,retiredDomains:d.retiredDomains||[],paymentMethods:paymentMethods(methods)};
 if(method!=="PUT")fail("Unavailable.",404);
 if(b.action==="Purchase"){
  if(selfService)fail("Custom domain configuration does not require a payment request.",409);
  if(d.license?.status==="Approved")fail("This feature is already unlocked.",409);
  if(d.license?.status==="Pending")fail("Payment verification is already pending.",409);
  const fee=state.domainAddonFee;
  if(!feeValid(fee)||b.fee!==fee)fail("The one-time fee is unavailable or has changed. Refresh.",409);
  const pay=paymentMethods(methods).find(m=>m.kind===b.paymentMethod);
  const reference=typeof b.paymentReference==="string"?b.paymentReference.trim():"";
  if(!pay||reference.length<4||reference.length>120)fail("Select a payment method and enter the transaction reference.");
  if(state.stores.some(shop=>{const l=record(shop).license;return l&&["Pending","Approved"].includes(l.status)&&l.method===pay.kind&&l.reference.toLowerCase()===reference.toLowerCase();}))fail("This payment reference is already registered.",409);
  s.domainAddon={...d,license:{status:"Pending",requestId:crypto.randomUUID(),fee,method:pay.kind,label:pay.label,reference,requestedAt:new Date().toISOString()}};
 }else{
  if(!selfService&&d.license?.status!=="Approved")fail("Custom domains are locked until Executive approves payment.",403);
  if(["CancelPending","RestoreDefault"].includes(b.action))removeDomain(s,b);
  else if(["Configure","UpdateHostname"].includes(b.action)){
   if(b.action==="Configure"&&d.domain)fail("Use Update domain to change an existing hostname.",409);
   if(b.action==="UpdateHostname"&&(!d.domain||d.domain.requestId!==b.requestId))fail("Domain request changed. Refresh before updating.",409);
   const host=normalizeHostname(b.hostname);
   if(!host)fail("Enter a valid custom subdomain, such as www.yourshop.com.");
   if(d.domain?.hostname===host)fail("Enter a different hostname.",409);
   if(reservedRegionalHost(state,host)||state.stores.some(shop=>record(shop).domain?.hostname===host||record(shop).previousActive?.hostname===host||(shop.id!==s.id&&(record(shop).retiredDomains||[]).some(old=>old.hostname===host&&!old.cleanedAt&&!old.reclaimedAt))))fail("This hostname is reserved by another store or is already active.",409);
   // A merchant can reclaim its own retired hostname. Disable its old redirect
   // while the new ownership challenge and certificate are verified.
   const retiredDomains=(d.retiredDomains||[]).map(old=>old.hostname===host?{...old,redirect:false,reclaimedAt:new Date().toISOString()}:old);
   if(d.domain){
    if(retiredDomains.filter(x=>!x.cleanedAt&&!x.reclaimedAt).length>=20)fail("Ask Executive to complete previous hostname cleanup before changing again.",409);
    if(d.domain.status!=="Active")retiredDomains.push({hostname:d.domain.hostname,requestId:d.domain.requestId,cloudflareId:d.domain.cloudflareId||d.domain.checkedCloudflareId||null,retiredAt:new Date().toISOString()});
   }
   // New request and challenge invalidate all previous activation/verification.
   s.domainAddon={...d,previousActive:d.domain?.status==="Active"?d.domain:d.previousActive||null,retiredDomains,domain:{hostname:host,status:"Pending",requestId:crypto.randomUUID(),verificationToken:crypto.randomUUID(),requestedAt:new Date().toISOString()}};
  }else fail("Unavailable.",404);
 }
 return merchantDomain(state,s,"GET",{},methods,selfService);
}
export function executiveDomain(state,method,b,verified=null){
 if(method==="GET")return {...publicConfig(state),stores:state.stores.filter(s=>record(s).license||record(s).domain||record(s).retiredDomains?.length).map(s=>({id:s.id,name:s.name,slug:s.slug,license:record(s).license||null,domain:record(s).domain||null,retiredDomains:record(s).retiredDomains||[]}))};
 if(method!=="PUT")fail("Unavailable.",404);
 if(b.action==="Price"){
  if(b.expectedFee!==undefined&&b.expectedFee!==(state.domainAddonFee??null))fail("Domain fee changed. Refresh before saving.",409);
  if(!feeValid(b.fee))fail("Enter a positive one-time PKR fee.");
  state.domainAddonFee=b.fee;
 }else{
  const s=state.stores.find(s=>s.id===b.shopId);
  if(!s)fail("Store unavailable.",404);
  const d=record(s), l=d.license, domain=d.domain;
  if(["Approve","Reject"].includes(b.action)){
   if(l?.status!=="Pending"||l.requestId!==b.requestId)fail("Payment request changed. Refresh.",409);
   if(b.action==="Approve"&&l.method==="domain-test")fail("Historical simulated payment cannot be approved. Reject it and request a real payment.",409);
   if(b.action==="Approve"&&b.confirmPayment!==true)fail("Confirm that payment was received.");
   s.domainAddon={...d,license:{...l,status:b.action==="Approve"?"Approved":"Rejected",reviewedAt:new Date().toISOString()}};
  }else if(["Check","Activate"].includes(b.action)){
   if(!domainEntitled(s)||domain?.status!=="Pending"||domain.requestId!==b.requestId)fail("Domain request changed or license locked.",409);
   // verified is an internal argument from the Worker, never accepted from JSON.
   if(!verified||verified.hostname!==domain.hostname||verified.requestId!==domain.requestId||!verified.cloudflareId)fail("Domain and SSL verification is not configured or incomplete.",409);
   if(b.action==="Check"){
    s.domainAddon={...d,domain:{...domain,checkedAt:new Date().toISOString(),checkedCloudflareId:verified.cloudflareId}};
   }else{
    if(!domain.checkedAt||domain.checkedCloudflareId!==verified.cloudflareId)fail("Check DNS and SSL readiness for this hostname first.",409);
    s.domainAddon={...d,previousActive:null,retiredDomains:[...(d.retiredDomains||[]),...(d.previousActive?[{...d.previousActive,redirect:true,retiredAt:new Date().toISOString()}]:[])],domain:{...domain,status:"Active",cloudflareId:verified.cloudflareId,activatedAt:new Date().toISOString()}};
   }
  }else if(b.action==="Disconnect"){
   removeDomain(s,{...b,confirm:true});
  }else if(b.action==="ConfirmCleanup"){
   if(b.confirmCleanup!==true||!(d.retiredDomains||[]).some(old=>old.requestId===b.requestId))fail("Confirm the retired Cloudflare hostname was removed.",409);
   s.domainAddon={...d,retiredDomains:d.retiredDomains.map(old=>old.requestId===b.requestId?{...old,redirect:false,cleanedAt:new Date().toISOString()}:old)};
  }else fail("Unavailable.",404);
 }
 return executiveDomain(state,"GET",{});
}
export function domainStore(state,hostname,selfService=false){
 return regionalHostRoute(state,hostname,selfService)?.shop||state?.stores?.find(s=>domainEntitled(s,selfService)&&s.domainAddon?.domain?.status==="Active"&&s.domainAddon.domain.hostname===hostname);
}
