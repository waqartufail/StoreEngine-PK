import {openToken,sealToken} from "./postex.mjs";
const fail=m=>{throw Object.assign(Error(m),{status:409});};
export const oauthCouriers=["fedex","ups"];
export const courierId=name=>String(name||"").trim().toLowerCase();
const secret=v=>typeof v==="string"&&/^[\x21-\x7e]{1,1024}$/.test(v);
export function oauthTrackingView(shop,id){const p=shop.courierTracking?.[id];return {id,enabled:!!p?.enabled,configured:!!p?.clientVault&&!!p?.secretVault,environment:p?.environment||"sandbox"};}
export async function saveOauthTracking(shop,env,id,b){if(!oauthCouriers.includes(id)||typeof b.enabled!=="boolean"||!["sandbox","live"].includes(b.environment))fail("Invalid courier tracking configuration");let prior=shop.courierTracking?.[id];if(prior?.environment!==b.environment)prior=null;let clientVault=prior?.clientVault,secretVault=prior?.secretVault;
 if(b.clientId||b.clientSecret){if(!secret(b.clientId)||!secret(b.clientSecret))fail("Enter both OAuth credentials");clientVault=await sealToken(env,shop.id+":"+id+":client",b.clientId);secretVault=await sealToken(env,shop.id+":"+id+":secret",b.clientSecret);}
 if(b.clear===true){clientVault=undefined;secretVault=undefined;}if(b.enabled&&(!clientVault||!secretVault))fail("Save credentials first");
 shop.courierTracking={...shop.courierTracking,[id]:{environment:b.environment,enabled:b.enabled,clientVault,secretVault}};return oauthTrackingView(shop,id);}
async function call(url,opts,fetcher){const r=await fetcher(url,{...opts,redirect:"manual",signal:AbortSignal.timeout(12000)});if(!r.ok)fail("Courier tracking unavailable");return r.json();}
export async function trackOAuthCourier(id,c,tracking,environment,fetcher=fetch){
 if(!oauthCouriers.includes(id)||!["sandbox","live"].includes(environment)||typeof tracking!=="string"||!/^[-A-Za-z0-9]{1,120}$/.test(tracking)||!secret(c.clientId)||!secret(c.clientSecret))fail("Invalid courier identity");
 const live=environment==="live",base=id==="fedex"?(live?"https://apis.fedex.com":"https://apis-sandbox.fedex.com"):(live?"https://onlinetools.ups.com":"https://wwwcie.ups.com"),form=new URLSearchParams({grant_type:"client_credentials"});
 if(id==="fedex"){form.set("client_id",c.clientId);form.set("client_secret",c.clientSecret);}
 const tok=await call(base+(id==="fedex"?"/oauth/token":"/security/v1/oauth/token"),{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",...(id==="ups"?{Authorization:"Basic "+btoa(c.clientId+":"+c.clientSecret)}:{})},body:form.toString()},fetcher);
 if(typeof tok.access_token!=="string"||!tok.access_token)fail("Courier authorization unavailable");
 const headers={Authorization:"Bearer "+tok.access_token,Accept:"application/json"};let rows,status;
 if(id==="fedex"){const data=await call(base+"/track/v1/trackingnumbers",{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({includeDetailedScans:false,trackingInfo:[{trackingNumberInfo:{trackingNumber:tracking}}]})},fetcher);rows=(data.output?.completeTrackResults||[]).flatMap(r=>r.trackResults||[]);if(rows.length!==1||rows[0].error||rows[0].trackingNumberInfo?.trackingNumber!==tracking)fail("FedEx tracking identity ambiguous");status=rows[0].latestStatusDetail?.code;}
 else {const data=await call(base+"/api/track/v1/details/"+encodeURIComponent(tracking)+"?locale=en_US&returnSignature=false&returnMilestones=false",{method:"GET",headers:{...headers,transId:crypto.randomUUID(),transactionSrc:"Buildzy"}},fetcher);rows=(data.trackResponse?.shipment||[]).flatMap(r=>r.package||[]);if(rows.length!==1||rows[0].trackingNumber!==tracking)fail("UPS tracking identity ambiguous");status=rows[0].currentStatus?.code;}
 if(typeof status!=="string"||!status.trim()||status.length>160)fail("Courier status missing");const known=id==="fedex"?{DL:"delivered",IT:"in transit",OD:"out for delivery",PU:"picked up"}:{D:"delivered",I:"in transit",O:"out for delivery",P:"picked up"};return {status:known[status.trim().toUpperCase()]||status.trim()};
}
export async function trackConfiguredOAuth(id,env,shop,tracking,fetcher){const p=shop.courierTracking?.[id];if(!p?.enabled||!p.clientVault||!p.secretVault)fail("Courier tracking not configured");const c={clientId:await openToken(env,{id:shop.id+":"+id+":client",postExSecret:p.clientVault}),clientSecret:await openToken(env,{id:shop.id+":"+id+":secret",postExSecret:p.secretVault})};return trackOAuthCourier(id,c,tracking,p.environment,fetcher);}
