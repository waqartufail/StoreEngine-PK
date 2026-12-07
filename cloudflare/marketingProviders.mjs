// Tenant-scoped provider credentials, encrypted with a domain-separated key.
const enc=new TextEncoder(),dec=new TextDecoder();
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const providers={email:"resend",sms:"vonage"};
const b64=v=>btoa(String.fromCharCode(...new Uint8Array(v)));
const bytes=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
async function key(env){const secret=env.MARKETING_ENCRYPTION_SECRET||env.PAYMENT_ENCRYPTION_SECRET;if(typeof secret!=="string"||secret.length<32)fail("Marketing credential encryption is not configured.",503);return crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",enc.encode("buildzy:marketing:v1:"+secret)),"AES-GCM",false,["encrypt","decrypt"]);}
const aad=(id,channel)=>enc.encode(JSON.stringify(["marketing",String(id),channel,providers[channel]]));
function validate(channel,token,from){if(!Object.hasOwn(providers,channel)||typeof token!=="string"||!/^[-\x21-\x7e]{1,4096}$/.test(token)||typeof from!=="string"||from.length>200||/[\r\n]/.test(from)||!(channel==="email"?/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(from):/^[A-Za-z0-9+][A-Za-z0-9+ ]{0,15}$/.test(from)))fail("Enter valid provider credentials and sender.");}
export function marketingProviderView(shop,env){return Object.fromEntries(Object.keys(providers).map(channel=>{const p=shop.marketingProviders?.[channel];const legacy=channel==="email"?!!(env.MARKETING_EMAIL_TOKEN&&env.MARKETING_EMAIL_FROM):!!(env.MARKETING_SMS_TOKEN&&env.MARKETING_SMS_FROM);return [channel,{provider:providers[channel],source:p?"merchant":legacy?"platform":"none",enabled:p?!!p.enabled:legacy,configured:p?!!p.vault:legacy,from:p?.from||"",revision:p?.revision||"legacy"}];}));}
export async function saveMarketingProvider(shop,env,b){
 const channel=b.channel;if(!Object.hasOwn(providers,channel)||typeof b.enabled!=="boolean")fail("Invalid marketing provider.");
 shop.marketingProviders??={};const old=shop.marketingProviders[channel];
 if(b.clear===true){shop.marketingProviders[channel]={enabled:false,from:"",revision:crypto.randomUUID()};return marketingProviderView(shop,env);}
 let vault=old?.vault,from=old?.from;
 if(b.token){from=String(b.from||"").trim();validate(channel,b.token,from);const iv=crypto.getRandomValues(new Uint8Array(12));vault={iv:b64(iv),cipher:b64(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad(shop.id,channel)},await key(env),enc.encode(b.token)))};}
 else if(b.from&&b.from!==from)fail("Re-enter the token when changing sender.");
 if(b.enabled&&!vault)fail("Save merchant credentials first.");
 shop.marketingProviders[channel]={enabled:b.enabled,from:from||"",vault,revision:crypto.randomUUID()};return marketingProviderView(shop,env);
}
export async function marketingCredentials(shop,env,channel){
 const p=shop.marketingProviders?.[channel];
 if(!p){const token=channel==="email"?env.MARKETING_EMAIL_TOKEN:env.MARKETING_SMS_TOKEN,from=channel==="email"?env.MARKETING_EMAIL_FROM:env.MARKETING_SMS_FROM;return token&&from?{token,from,revision:"legacy"}:null;}
 if(!p.enabled||!p.vault)return null;
 const token=dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(p.vault.iv),additionalData:aad(shop.id,channel)},await key(env),bytes(p.vault.cipher)));
 return {token,from:p.from,revision:p.revision};
}
