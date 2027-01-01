import {paceRequests} from "./requestPacing.mjs";
import {coalesceReads,visiblePoll} from "./polling.mjs";
import {exchangeGoogleToken} from "./googleAuthentication.mjs";
import {requestPasswordReset} from "./passwordRecovery.mjs";
import {createOfflineSync,offlineEdit} from "./offlineSync.js";
export function serviceOrigin() {
  // DEV Pages (including its previews) must never use a production API URL
  // from a stale central-config.js or a copied deployment configuration.
  const host = globalThis.location?.hostname || "";
  if (host === "storeengine-dev-web.pages.dev" || host.endsWith(".storeengine-dev-web.pages.dev"))
    return "https://storeengine-api-dev.samar4250.workers.dev";
  if (host === "storeengine-qa-web.pages.dev" || host.endsWith(".storeengine-qa-web.pages.dev"))
    return "https://storeengine-api-qa.samar4250.workers.dev";
  const setting = globalThis.NATUR_WALA_CHECKOUT_ORIGIN?.trim();
  if (!setting) return "";
  const u = new URL(setting);
  if (
    (u.protocol !== "https:" &&
      !(
        u.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(u.hostname)
      )) ||
    u.username ||
    u.password ||
    u.pathname !== "/" ||
    u.search ||
    u.hash
  )
    throw Error("Check the checkout service origin in central-config.js.");
  return u.origin;
}

export function firebaseSettings() {
  const host=globalThis.location?.hostname||"";
  const env=host==="storeengine-dev-web.pages.dev"||host.endsWith(".storeengine-dev-web.pages.dev")?"dev":host==="storeengine-qa-web.pages.dev"||host.endsWith(".storeengine-qa-web.pages.dev")?"qa":globalThis.NW_LOCAL?.authEnvironment;
  if(env==="dev")return {apiKey:"AIzaSyBIjP8X-lth8USuMXf6bNDRpEo-RSln5k4",verify:false};
  if(env==="qa")return {apiKey:"AIzaSyDnFilnEWktOIMZxjI0ykgLldI-5qe1i84",verify:false};
  return {apiKey:globalThis.NATUR_WALA_FIREBASE_API_KEY,verify:true};
}
export function requiresEmailVerification(){return firebaseSettings().verify;}
function firebaseMode() {
  return globalThis.NATUR_WALA_AUTH_MODE === "firebase";
}
export async function firebasePassword(action, email, password) {
  return (await passwordIdentity(action, email, password)).idToken;
}
// Short-lived ECDH keys. Keep the private half server-side. Only the first
// matching request can consume a challenge, including across Worker isolates.
const loginCurve={name:"ECDH",namedCurve:"P-256"};
const loginBytes=text=>new TextEncoder().encode(text);
const loginEncode=value=>btoa(String.fromCharCode(...new Uint8Array(value)));
const loginDecode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
async function loginKey(privateKey,peer,id){
  const publicKey=await crypto.subtle.importKey("raw",loginDecode(peer),loginCurve,false,[]);
  const shared=await crypto.subtle.deriveBits({name:"ECDH",public:publicKey},privateKey,256);
  const material=await crypto.subtle.importKey("raw",shared,"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:loginBytes(id),info:loginBytes("Buildzy login v1")},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function protectedIdentity(email,password){
  const base=requestOrigin(serviceOrigin());
  const temporary="Authentication is temporarily unavailable. Try again later.";
  async function post(path,data){
    const response=await fetch(base+"/api/auth/login-"+path,{method:"POST",credentials:"omit",redirect:"error",
      headers:{"Content-Type":"application/json","X-NW-Request":"portal"},cache:"no-store",body:JSON.stringify(data),signal:AbortSignal.timeout(25000)});
    if(response.status===429)throw Error("Too many sign-in attempts. Try again later.");
    if(!response.ok)throw Error(temporary);
    return response.json();
  }
  const {id,publicKey}=await post("challenge",{});
  if(typeof id!=="string"||id.length!==36||typeof publicKey!=="string")throw Error(temporary);
  const pair=await crypto.subtle.generateKey(loginCurve,false,["deriveBits"]);
  const key=await loginKey(pair.privateKey,publicKey,id);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:loginBytes("request:"+id)},key,loginBytes(JSON.stringify({email:email.trim(),password})));
  const sealed=await post("exchange",{id,publicKey:loginEncode(await crypto.subtle.exportKey("raw",pair.publicKey)),iv:loginEncode(iv),ciphertext:loginEncode(ciphertext)});
  const value=await crypto.subtle.decrypt({name:"AES-GCM",iv:loginDecode(sealed.iv),additionalData:loginBytes("response:"+id)},key,loginDecode(sealed.ciphertext));
  const data=JSON.parse(new TextDecoder().decode(value));
  if(data.error==="rate")throw Error("Too many sign-in attempts. Try again later.");
  if(data.error==="invalid")throw Error("Check your email and password in Firebase Authentication.");
  if(!data.idToken)throw Error(temporary);
  return data;
}
async function passwordIdentity(action, email, password) {
  const apiKey = firebaseSettings().apiKey;
  if (typeof apiKey !== "string" || !apiKey.trim())
    throw Error("Firebase email/password login is not configured.");
  if (typeof email !== "string" || typeof password !== "string")
    throw Error("Enter your email and password.");
  if(action==="signInWithPassword")return protectedIdentity(email,password);
  if(action!=="signUp")throw Error("Unknown authentication operation.");
  if (action === "signUp" && (password.length < 12 || password.length > 128))
    throw Error("Choose a password between 12 and 128 characters.");
  let response;
  try {
    response = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:" + action + "?key=" + encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ email: email.trim(), password, returnSecureToken: true }),
        signal: AbortSignal.timeout(25000),
      }
    );
  } catch {
    throw Error("Firebase Authentication is unreachable. Try again.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.idToken) {
    if (response.status === 429)
      throw Error("Too many sign-in attempts. Try again later.");
    if (response.status === 409 || response.status === 408 || response.status >= 500)
      throw Error("Authentication is temporarily unavailable. Try again later.");
    const errorCode = typeof data?.error?.message === "string" ? data.error.message : "";
    const message = errorCode.includes("EMAIL_EXISTS") ? "This email already has a Firebase account. Sign in or reset its password." :
      errorCode.includes("OPERATION_NOT_ALLOWED") ? "Enable Email/Password in Firebase Authentication." :
      errorCode.includes("TOO_MANY_ATTEMPTS") ? "Too many sign-in attempts. Try again later." :
      "Check your email and password in Firebase Authentication.";
    throw Error(message);
  }
  return { idToken: data.idToken, localId: data.localId };
}
export async function firebaseGoogle(accessToken) {return exchangeGoogleToken(accessToken,{apiKey:firebaseSettings().apiKey,origin:location.origin});}
export async function sendVerificationEmail(idToken) {
  if(!requiresEmailVerification())return;
  try {
    await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=" +
      encodeURIComponent(firebaseSettings().apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestType: "VERIFY_EMAIL", idToken }),
        signal: AbortSignal.timeout(15000),
      }
    );
  } catch { /* The account was created; its verification can be retried in Firebase. */ }
}

export async function sendPasswordReset(email) {
  const host=globalThis.location?.hostname;
  if(["storeengine-dev-web.pages.dev","storeengine-qa-web.pages.dev"].includes(host)){
    const address=typeof email==="string"?email.trim():"";
    if(!address||address.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))throw Error("Enter your registered email address.");
    let response;try{response=await fetch("/api/auth/password-reset",{method:"POST",headers:{"Content-Type":"application/json","X-NW-Request":"portal"},cache:"no-store",credentials:"omit",body:JSON.stringify({email:address}),signal:AbortSignal.timeout(25000)});}catch{throw Error("Authentication service is unreachable. Try again.");}
    const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.message||"Password reset could not be requested. Try again.");return data;
  }
  return requestPasswordReset(email,{apiKey:firebaseSettings().apiKey});
}


export function requestOrigin(origin, hostname=globalThis.location?.hostname||"") {
  const test=hostname==="storeengine-dev-web.pages.dev"||hostname.endsWith(".storeengine-dev-web.pages.dev")?"dev":hostname==="storeengine-qa-web.pages.dev"||hostname.endsWith(".storeengine-qa-web.pages.dev")?"qa":"";
  if(test&&origin==="https://storeengine-api-"+test+".samar4250.workers.dev")return globalThis.location.origin;
  return origin;
}
export function serviceClient(origin, merchant = false) {
  const endpoint=requestOrigin(origin);
  const directory=new URL(".",location.href).pathname;
  const roleKey=role=>"storeengine.session."+directory+"."+origin+"."+role;
  // Keep only the last unfinished identity per creation form in this client.
  // A manual resubmission must authenticate again. Never cache credentials or
  // automatically replay a portal mutation after a lost response.
  const unfinished = new Map();
  async function creationIdentity(path, body) {
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const previous = unfinished.get(path);
    if (previous && previous.email === email) {
      const identity = await passwordIdentity("signInWithPassword", body.email, body.password);
      if (identity.localId !== previous.localId)
        throw Error("Account changed. Please restart registration.");
      return { token: identity.idToken, pending: previous };
    }
    const identity = await passwordIdentity("signUp", body?.email, body?.password);
    const pending = { email, localId: identity.localId };
    if (identity.localId) unfinished.set(path, pending);
    return { token: identity.idToken, pending };
  }
  const sendRequest=async (path, method = "GET", body, offlineId, expectedToken) => {
    if(!firebaseMode()&&method==="POST"&&["/auth/owner/login","/auth/admin/login"].includes(path)&&body?.password!==undefined)
      throw Error("Protected login is unavailable. Check the authentication configuration.");
    if (firebaseMode() && path === "/auth/password-reset" && method === "POST")
      return sendPasswordReset(body?.email);
    // Hosted DEV/QA store uploads are externalized before business mutations.
    if(merchant&&endpoint!==origin&&method!=="GET"&&path!=="/admin/media"&&/^\/admin\/(?:brand|products(?:\/\d+)?|settings|seo\/store|seo\/\d+)$/.test(path)&&body){
      const seen=new Map();
      const convert=async(value,key="")=>{
        if(typeof value==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(value)&&/^(imageUrl|logo|banner|heroImage|image|photo|gallery|images|promoImage|bannerImage)$/i.test(key)){
          if(!seen.has(value))seen.set(value,(await request("/admin/media","POST",{image:value})).url);
          return seen.get(value);
        }
        if(Array.isArray(value)){const out=[];for(const item of value)out.push(await convert(item,key));return out;}
        if(value&&typeof value==="object"){const out={};for(const [k,v] of Object.entries(value))out[k]=await convert(v,k);return out;}
        return value;
      };
      body=await convert(body);
    }
    let verificationToken, loginIdToken, pending;
    if (firebaseMode() && method === "POST") {
      if (["/auth/admin/login", "/auth/owner/login"].includes(path)) {
        loginIdToken = typeof body?.firebaseIdToken==="string"&&body.firebaseIdToken ? body.firebaseIdToken : await firebasePassword("signInWithPassword", body?.email, body?.password);
        body = { firebaseIdToken: loginIdToken,...(path==="/auth/admin/login"?{inviteCode:body?.inviteCode||""}:{}) };
      } else if (path === "/auth/signup") {
        ({ token: verificationToken, pending } = await creationIdentity(path, body));
        body = { name: body.name, adminName: body.adminName, email: body.email, slug: body.slug, businessCountry:body.businessCountry, firebaseIdToken: verificationToken };
      } else if (path === "/owner/executives") {
        ({ token: verificationToken, pending } = await creationIdentity(path, body));
        body = { email: body.email, firebaseIdToken: verificationToken };
      }
    }
    const role=/^\/(?:auth\/)?owner(?:\/|$)/.test(path) ? "owner" : "admin";
    const key=roleKey(role);if(merchant&&method==="POST"&&["/auth/admin/login","/auth/owner/login","/auth/owner/google"].includes(path)){try{body={...body,trustedDevice:localStorage.getItem(key+".trusted")||""};}catch{}}
    const headers = method === "GET" && path!=="/admin/media" ? {} : { "X-NW-Request": "portal" };
    const binary=body instanceof Blob;
    if (body) headers["Content-Type"] = binary ? body.type : "application/json";
    const loginRequest=method==="POST"&&["/auth/admin/login","/auth/owner/login","/auth/owner/google","/auth/admin/mfa","/auth/owner/mfa"].includes(path);
    if (merchant && !loginRequest && !(method==="GET"&&path==="/auth/owner/google") && sessionStorage.getItem(key))
      headers.Authorization = "Bearer " + sessionStorage.getItem(key);
    if(offlineId){if(sessionStorage.getItem(key)!==expectedToken)throw Object.assign(Error("Sign in to the original session."),{status:401});headers["X-Buildzy-Offline-Id"]=offlineId;}
    // Keep the browser deadline beyond the Worker’s bounded AI work. Standard checkout
    // and portal requests retain the original timeout; a POST is never auto-retried.
    const routePath=path.split("?")[0];
    const aiDesign=method==="POST"&&routePath==="/admin/workspace-help"&&["design","revise-design"].includes(body?.mode);
    const aiProbe=method==="POST"&&routePath==="/owner/ai-provider"&&["probe-design","probe-design-pool"].includes(body?.operation);
    const waitMs=binary&&routePath==="/admin/media"?180_000:aiDesign?65_000:aiProbe?45_000:25_000;
    let res;
    try {
      const send=()=>fetch(endpoint + "/api" + path, {
        method,
        headers,
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(waitMs),
        body: binary ? body : body ? JSON.stringify(body) : undefined,
      });
      try{res=await send();}catch(error){if(method!=="GET"||endpoint===origin||error?.name==="TimeoutError"||error?.name==="AbortError")throw error;await new Promise(resolve=>setTimeout(resolve,350));res=await send();}
    } catch (error) {
      const route=path.split("?")[0].replace(/[^a-zA-Z0-9/_-]/g,"").slice(0,100),timeout=error?.name==="TimeoutError"||error?.name==="AbortError";
      throw Object.assign(Error((timeout?"Buildzy API request timed out":"Buildzy API connection failed")+" ("+method+" "+route+"). Check /api/connection-health on this Pages site."),{network:true});
    }
    const result =
      res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok && result?.message?.includes("Verify your Firebase email") && loginIdToken)
      await sendVerificationEmail(loginIdToken);
    if (!res.ok || (!result && res.status !== 204))
      throw Object.assign(
        Error(result?.message || (endpoint!==origin ? "Buildzy API returned an invalid response (HTTP "+res.status+"). Check /api/connection-health." : "The checkout service is unavailable.")),
        { status: res.status, code:result?.code, retryAfter:Number(res.headers?.get?.("Retry-After"))||0, tenantMaintenance:result?.status==="tenant-maintenance", network: !!offlineId && res.ok && !result },
      );
    if (pending && unfinished.get(path) === pending) unfinished.delete(path);
    if (verificationToken) await sendVerificationEmail(verificationToken);
    if (merchant && method==="POST" && ["/auth/admin/login","/auth/owner/login","/auth/owner/google","/auth/admin/mfa","/auth/owner/mfa"].includes(path)&&result?.token)
      {sessionStorage.setItem(key, result.token);if(result.trustedDevice)try{localStorage.setItem(key+".trusted",result.trustedDevice);}catch{}}
    if (merchant && ["/auth/admin/logout","/auth/owner/logout"].includes(path))
      sessionStorage.removeItem(key);
    return result;
  };
  const currentSession=path=>merchant?sessionStorage.getItem(roleKey(/^\/owner(?:\/|$)/.test(path)?"owner":"admin")):null;
  const request=coalesceReads(paceRequests(sendRequest,currentSession),currentSession);
  // Only enable on DEV/QA hosted admin sessions with IndexedDB support.
  if(!merchant||endpoint===origin||typeof indexedDB==="undefined"||typeof window==="undefined")return request;
  const sync=createOfflineSync({endpoint,getToken:()=>sessionStorage.getItem(roleKey("admin")),send:request,notify:(state)=>window.dispatchEvent(new CustomEvent("buildzy-offline-sync",{detail:state}))});
  const flush=()=>sync.flush().catch(()=>{});
  window.addEventListener("online",flush);
  const stop=visiblePoll(()=>sync.flush(),15000,{focus:true});
  const dispose=()=>{stop();window.removeEventListener("online",flush);window.removeEventListener("pagehide",leave);};
  const leave=e=>{if(!e.persisted)dispose();};
  window.addEventListener("pagehide",leave);
  window.NW_OFFLINE_SYNC?.dispose?.();
  sync.dispose=dispose;
  window.NW_OFFLINE_SYNC=sync;
  flush();
  return async(path,method="GET",body)=>{
    if(offlineEdit(path,method,body)&&sessionStorage.getItem(roleKey("admin"))){const saved=await sync.save(path,method,body);if(saved)return saved.result;}
    return request(path,method,body);
  };
}