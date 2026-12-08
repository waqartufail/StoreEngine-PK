// Explicit merchant mapping of actual marketplace parcels to carrier tracking.
// No synthetic storefront order, booking, or duplicate inventory deduction.
import {amazonWriteView,queueAmazonWrite} from "./amazonWrites.mjs";
import {ebayWriteView,configureEbayWrite} from "./ebaySandboxWrites.mjs";
import {tiktokWriteView,configureTikTokWrite} from "./tiktokWrites.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const channels=["amazon","ebay","tiktok"];
const rows=s=>s.courierFulfillment??=[];
const str=(x,n=120)=>typeof x==="string"&&x.length>0&&x.length<=n&&/^[\x20-\x7e]+$/.test(x);
const track=x=>typeof x==="string"&&/^[A-Za-z0-9-]{1,120}$/.test(x);
const courier=x=>x==="PostEx"?"PostEx":x==="DHL Express"?"DHL Express":"";
const configured=(s,c)=>c==="PostEx"?!!s.postExSecret:c==="DHL Express"&&s.dhlTracking?.enabled&&s.dhlTracking?.environment==="live"&&!!s.dhlTracking.vault;
export function verifiedHandover(c,status){const x=String(status||"").trim().toLowerCase().replace(/\s+/g," ");return c==="PostEx"?["picked up","in transit","out for delivery","delivered"].includes(x):c==="DHL Express"&&["transit","delivered"].includes(x);}
function providerJobs(s,c){return c==="amazon"?s.amazonWrites||[]:c==="ebay"?s.ebaySandboxWrites||[]:s.tiktokWrites||[];}
function options(s,connections,environment){return {amazon:connections.amazon?amazonWriteView(s,connections.amazon).orders:[],ebay:environment==="production"&&connections.ebay?ebayWriteView(s,connections.ebay,environment).orders:[],tiktok:connections.tiktok?tiktokWriteView(s,connections.tiktok).packages:[]};}
export function courierFulfillmentView(s,connections,environment){return {options:options(s,connections,environment),couriers:["PostEx","DHL Express"].map(id=>({id,configured:configured(s,id)})),rows:rows(s).map(({connection,...r})=>({...r,connected:connections[r.channel]===connection,jobStatus:providerJobs(s,r.channel).find(j=>j.id===r.jobId)?.status||null}))};}
function request(r,at){const common={action:"queue",kind:"shipment",confirm:true,tracking:r.tracking,shipDate:at};if(r.channel==="amazon")return {...common,externalId:r.orderId,carrier:r.carrier,carrierName:r.carrierName,service:r.service,lines:r.lines.map(i=>({orderItemId:i.id,quantity:i.quantity}))};if(r.channel==="ebay")return {...common,orderId:r.orderId,carrier:r.carrier,confirmLive:true,lines:r.lines.map(i=>({lineItemId:i.id,quantity:i.quantity}))};return {...common,orderId:r.orderId,packageId:r.packageId,providerId:r.providerId};}
function checkAllocation(s,r,connections,environment){const o=options(s,connections,environment)[r.channel];if(r.channel==="tiktok")return o.some(x=>x.id===r.packageId&&x.orderId===r.orderId);const order=o.find(x=>x.id===r.orderId);return !!order&&r.lines.every(i=>order.items.some(z=>z.id===i.id&&z.quantity>=i.quantity));}
export function configureCourierFulfillment(s,b,connections,environment,now=new Date().toISOString()){
 if(b.action==="cancel"){const r=rows(s).find(x=>x.id===b.id);if(!r||!["Waiting","Review"].includes(r.status)||r.jobId||b.confirm!==true)fail("Only unsubmitted mappings can be disabled.",409);r.status="Cancelled";return courierFulfillmentView(s,connections,environment);}
 if(b.action!=="save"||b.confirm!==true||!channels.includes(b.channel)||!connections[b.channel]||b.channel==="ebay"&&environment!=="production"||!configured(s,courier(b.courier))||!str(b.orderId)||!track(b.tracking))fail("Connect a live courier and marketplace; confirm actual parcel mapping.");
 const r={id:crypto.randomUUID(),channel:b.channel,connection:connections[b.channel],courier:b.courier,tracking:b.tracking,orderId:b.orderId,carrier:b.carrier||"",carrierName:b.carrierName||"",service:b.service||"",packageId:b.packageId||"",providerId:b.providerId||"",lines:[],status:"Waiting",createdAt:now,lastAttempt:null};
 if(r.channel==="tiktok"){if(!/^[0-9]+$/.test(r.packageId)||!/^[0-9]+$/.test(r.providerId))fail("Select exact TikTok package and provider ID.");}
 else{if(!str(r.carrier,50)||r.channel==="amazon"&&(!str(r.service,80)||r.carrier==="Other"&&!str(r.carrierName,80))||!Array.isArray(b.lines)||!b.lines.length||b.lines.length>100||new Set(b.lines.map(i=>i?.id)).size!==b.lines.length||b.lines.some(i=>!i||!str(i.id,150)||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>1000000))fail("Enter carrier code and exact parcel quantities.");r.lines=b.lines.map(i=>({id:i.id,quantity:i.quantity}));}
 if(!checkAllocation(s,r,connections,environment))fail("Marketplace package or remaining units unavailable.",409);
 // A tracking number is bound to one marketplace parcel, not to a customer order guess.
 if(rows(s).length>=200||rows(s).some(x=>x.status!=="Cancelled"&&(x.courier===r.courier&&x.tracking===r.tracking||r.channel==="tiktok"&&x.channel===r.channel&&x.packageId===r.packageId)))fail("Tracking or package already mapped, or mapping limit reached.",409);
 rows(s).push(r);return courierFulfillmentView(s,connections,environment);
}
export function nextCourierFulfillment(s,now=Date.now()){return rows(s).filter(r=>r.status==="Waiting"&&(!r.lastAttempt||now-Date.parse(r.lastAttempt)>=30*60000)).sort((a,b)=>String(a.lastAttempt||"").localeCompare(String(b.lastAttempt||"")))[0]||null;}
export function reserveCourierFulfillment(s,a,connections,environment,at=new Date().toISOString()){const r=nextCourierFulfillment(s,Date.parse(at));if(!r||JSON.stringify(r)!==JSON.stringify(a))return null;if(connections[r.channel]!==r.connection||!configured(s,r.courier)||r.channel==="ebay"&&environment!=="production"){r.status="Review";r.message="Connection changed";return null;}r.lastAttempt=at;r.status="Checking";return structuredClone(r);}
export function finishCourierFulfillment(s,a,result,connections,environment,now=new Date().toISOString()){
 const r=rows(s).find(x=>x.id===a.id&&x.status==="Checking"&&x.lastAttempt===a.lastAttempt);if(!r)return;
 if(connections[r.channel]!==r.connection||!configured(s,r.courier)){r.status="Review";r.message="Connection changed";return;}
 r.courierStatus=typeof result?.status==="string"?result.status.slice(0,160):"";
 if(!result||result.error){r.status="Waiting";r.message="Tracking lookup unavailable";return;}
 if(!verifiedHandover(r.courier,r.courierStatus)){r.status="Waiting";r.message="Awaiting verified carrier handover";return;}
 if(!checkAllocation(s,r,connections,environment)){r.status="Review";r.message="Remaining marketplace allocation changed";return;}
 // The existing provider queue is the single writer; do not call a provider twice.
 // Use observation time, not a fabricated historical handover timestamp.
 const shipDate=now,b=request(r,shipDate);
 try{const before=new Set(providerJobs(s,r.channel).map(j=>j.id));if(r.channel==="amazon")queueAmazonWrite(s,b,r.connection);else if(r.channel==="ebay")configureEbayWrite(s,b,r.connection,environment);else configureTikTokWrite(s,b,r.connection);const j=providerJobs(s,r.channel).find(x=>!before.has(x.id));if(!j)fail("Queue receipt unavailable.");r.jobId=j.id;r.status="Queued";r.verifiedAt=now;r.message="Carrier handover observed; marketplace submission queued";}catch{r.status="Review";r.message="Marketplace queue rejected mapping; review before retry.";}
}
