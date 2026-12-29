// Buildzy server SDK v1.0.0 — Node.js 20+; no third-party dependencies.
import {randomBytes,createHash,createHmac,timingSafeEqual} from "node:crypto";
const origins={dev:"https://storeengine-dev-web.pages.dev",qa:"https://storeengine-qa-web.pages.dev",production:"https://storeenginepk.pages.dev"};
const origin=env=>{if(!Object.hasOwn(origins,env))throw Error("Unknown Buildzy environment.");return origins[env];};
export function createPkce(){const verifier=randomBytes(48).toString("base64url");return {verifier,challenge:createHash("sha256").update(verifier).digest("base64url")};}
export class BuildzyError extends Error{constructor(status,requestId,code){super("Buildzy request failed ("+status+")");this.name="BuildzyError";this.status=status;this.requestId=requestId;this.code=code;}}
async function request(fetcher,url,{method="GET",token,body,timeout=15000}={}){const headers={Accept:"application/json"};if(token)headers.Authorization="Bearer "+token;if(body!==undefined)headers["Content-Type"]="application/json";const r=await fetcher(url,{method,headers,redirect:"error",signal:AbortSignal.timeout(timeout),...(body!==undefined?{body:JSON.stringify(body)}:{})});const data=await r.json().catch(()=>null);if(!r.ok)throw new BuildzyError(r.status,r.headers.get("X-Request-Id"),data?.error?.code||data?.error||null);if(data===null)throw Error("Invalid Buildzy JSON response.");return data;}
export function authorizationUrl({environment="dev",clientId,redirectUri,scopes,state,challenge}){const q=new URLSearchParams({developer_auth:"1",client_id:clientId,redirect_uri:redirectUri,scope:scopes.join(" "),state,response_type:"code",code_challenge:challenge,code_challenge_method:"S256"});return origin(environment)+"/admin.html?"+q.toString()+"#/admin#developerCenter";}
export async function exchangeCode({environment="dev",clientId,code,verifier,redirectUri,fetcher=fetch}){return request(fetcher,origin(environment)+"/api/developer/token",{method:"POST",body:{grant_type:"authorization_code",client_id:clientId,code,code_verifier:verifier,...(redirectUri?{redirect_uri:redirectUri}:{})}});}
export async function refreshToken({environment="dev",clientId,refreshToken,fetcher=fetch}){return request(fetcher,origin(environment)+"/api/developer/token",{method:"POST",body:{grant_type:"refresh_token",client_id:clientId,refresh_token:refreshToken}});}
export async function sandbox(operation,body={},environment="dev",fetcher=fetch){return request(fetcher,origin(environment)+"/api/developer/sandbox",{method:"POST",body:{...body,operation}});}
function id(v){if(!Number.isSafeInteger(v)||v<1)throw Error("Invalid resource ID.");return String(v);}
export class BuildzyClient{
 #base;#token;#fetch;
 constructor({environment="dev",token,fetcher=fetch}){this.#base=origin(environment)+"/api/v1";if(typeof token!=="string"||!new RegExp("^(?:bz|bza)_"+environment+"_[a-f0-9]{64}$").test(token))throw Error("Invalid environment API token.");this.#token=token;this.#fetch=fetcher;}
 #call(path,method="GET",body){return request(this.#fetch,this.#base+path,{method,token:this.#token,body});}
 store(){return this.#call("/store");}
 listProducts(params={}){return this.#call("/products?"+new URLSearchParams(params));}
 product(productId){return this.#call("/products/"+id(productId));}
 createProduct(body){return this.#call("/products","POST",body);}
 updateProduct(productId,body){return this.#call("/products/"+id(productId),"PATCH",body);}
 listInventory(params={}){return this.#call("/inventory?"+new URLSearchParams(params));}
 inventory(productId){return this.#call("/inventory/"+id(productId));}
 updateInventory(productId,body){return this.#call("/inventory/"+id(productId),"PATCH",body);}
 listOrders(params={}){return this.#call("/orders?"+new URLSearchParams(params));}
 order(orderId){return this.#call("/orders/"+id(orderId));}
 quoteOrder(body){return this.#call("/orders/quote","POST",body);}
 createOrder(body){return this.#call("/orders","POST",body);}
 updateOrder(orderId,body){return this.#call("/orders/"+id(orderId),"PATCH",body);}
 listCustomers(params={}){return this.#call("/customers?"+new URLSearchParams(params));}
}
export function verifyWebhook({secret,timestamp,signature,rawBody,now=Math.floor(Date.now()/1000),tolerance=300}){if(typeof secret!=="string"||typeof timestamp!=="string"||!/^\d{1,12}$/.test(timestamp)||typeof signature!=="string"||!/^v1=[a-f0-9]{64}$/.test(signature)||!Number.isSafeInteger(now)||!Number.isSafeInteger(tolerance)||tolerance<0||Math.abs(now-Number(timestamp))>tolerance||!(typeof rawBody==="string"||rawBody instanceof Uint8Array))return false;const expected=createHmac("sha256",secret).update(timestamp+".").update(rawBody).digest();return timingSafeEqual(expected,Buffer.from(signature.slice(3),"hex"));}
