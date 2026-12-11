import {revokeMetaOAuth} from "./metaOAuth.mjs";
// Provider-side revocation uses only documented endpoints and stored account credentials.
const token=x=>typeof x==="string"&&x.length>0&&x.length<=8000&&/^[\x21-\x7e]+$/.test(x);
export async function revokeProviderAuthorization(channel,c,fetcher=fetch){
 const manual={status:"Manual provider removal required"};if(channel==="meta")return revokeMetaOAuth(c,fetcher);
 if(channel!=="ebay")return manual;
 if(c?.settings?.authMode!=="refresh"||!token(c.secret?.clientId)||c.secret.clientId.includes(":")||!token(c.secret.clientSecret)||!token(c.secret.refreshToken))return manual;
 const env=c.settings.environment;if(!["production","sandbox"].includes(env))return manual;
 const host=env==="production"?"https://api.ebay.com":"https://api.sandbox.ebay.com";
 const request=async(value,hint)=>{const r=await fetcher(host+"/identity/v1/oauth2/token/revoke",{method:"POST",redirect:"manual",signal:AbortSignal.timeout(12000),headers:{Authorization:"Basic "+btoa(c.secret.clientId+":"+c.secret.clientSecret),"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({token:value,token_type_hint:hint})});return r.status===200;};
 try{if(!await request(c.secret.refreshToken,"refresh_token"))return {status:"Remote revocation unconfirmed"};if(token(c.secret.token)&&!await request(c.secret.token,"access_token"))return {status:"Refresh token revoked; access token unconfirmed"};return {status:"Provider tokens revoked"};}catch{return {status:"Remote revocation unconfirmed"};}
}
export function revocationGuidance(channel,environment){if(channel==="meta")return {url:"https://www.facebook.com/settings?tab=business_tools",instructions:"Remove Buildzy from Meta Business Integrations if remote permission removal is unconfirmed."};if(channel==="amazon")return {url:"https://sellercentral.amazon.com/",instructions:"Open your regional Seller Central, Apps and Services, Manage Your Apps, and disable Buildzy authorization."};if(channel==="tiktok")return {url:"https://seller.tiktokglobalshop.com/",instructions:"Open your regional TikTok Shop Seller Center and remove the authorized Buildzy app."};if(channel==="daraz")return {url:"https://sellercenter.daraz.pk/",instructions:"Open Seller Center, authorized applications, and remove Buildzy access."};if(channel==="ebay")return {url:environment==="sandbox"?"https://www.sandbox.ebay.com/":"https://www.ebay.com/",instructions:"Open your eBay account's third-party application access settings and revoke Buildzy if provider revocation is unconfirmed."};return null;}

// Manual confirmation is merchant evidence, not a verified provider API response.
export function manualRevocationStatus(status){if(!["Manual provider removal required","Remote revocation unconfirmed","Refresh token revoked; access token unconfirmed","Revoking provider authorization"].includes(status))throw Object.assign(Error("No unresolved provider revocation to confirm."),{status:409});return "Merchant confirmed provider removal";}

export function revocationCapability(channel){return {mode:["ebay","meta"].includes(channel)?"automatic-with-fallback":"seller-confirmation",scope:channel==="meta"?"user-app":channel==="ebay"?"token":"seller-app"};}
export function revocationResolved(status){return ["Provider tokens revoked","Merchant confirmed provider removal"].includes(status);}
export function revocationPending(status){return ["Disconnecting local credentials","Revoking provider authorization"].includes(status);}
