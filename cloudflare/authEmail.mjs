import {ensureSchema} from "./staticCache.mjs";
import {brandLogoPng,brandLogoContentId} from "../checkout-service/authEmailLogo.mjs";
import {defaultResetTemplate,validEmail,validateTemplate,renderResetTemplate,upgradeDefaultLogo} from "../checkout-service/authEmailTemplate.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export const genericResetMessage="If this email is associated with an eligible account, a password reset link will be sent. Check your inbox and spam folder.";
export function emailEnvironment(env){
 for(const name of ["dev","qa"])if(env.FIREBASE_PROJECT_ID==="buildzy-"+name&&env.PAGES_ORIGIN==="https://storeengine-"+name+"-web.pages.dev")return name;
 return "";
}
const checkEnv=env=>{const name=emailEnvironment(env);if(!name)fail("Email management is unavailable in this environment.",404);return name;};
async function init(db){await ensureSchema(db,"auth_email_config",()=>db.prepare("CREATE TABLE IF NOT EXISTS auth_email_config (environment TEXT PRIMARY KEY, config TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1)").run());}
function providerConfig(v){
 const both=v.firebaseEnabled===true&&v.resendEnabled===true;
 const firebaseEnabled=v.firebaseEnabled===true&&(!both||v.primaryProvider!=="resend"),resendEnabled=(typeof v.resendEnabled==="boolean"?v.resendEnabled:v.enabled===true)&&!firebaseEnabled;
 const primaryProvider=firebaseEnabled&&resendEnabled?(v.primaryProvider==="resend"?"resend":"firebase"):firebaseEnabled?"firebase":resendEnabled?"resend":"none";
 return { ...validateTemplate({...v,enabled:resendEnabled}),enabled:firebaseEnabled||resendEnabled,firebaseEnabled,resendEnabled,primaryProvider, firebaseSyncStatus:["synced","failed","pending"].includes(v.firebaseSyncStatus)?v.firebaseSyncStatus:"pending", firebaseSyncError:typeof v.firebaseSyncError==="string"?v.firebaseSyncError.slice(0,200):"" };
}
function providerStatus(env,c){const firebaseConfigured=!!serviceAccount(env),resendConfigured=firebaseConfigured&&!!env.BUILDZY_AUTH_EMAIL_API_KEY;return {...c,provider:c.primaryProvider==="firebase"?"Firebase":c.primaryProvider==="resend"?"Resend":"Disabled",configured:firebaseConfigured||resendConfigured,firebaseConfigured,resendConfigured};}
export function firebaseTemplate(c,environment){return {senderDisplayName:c.senderName,subject:c.subject.replaceAll("%ENVIRONMENT%",environment.toUpperCase()).replaceAll("%APP_NAME%","Buildzy"),body:c.html.replace(/<img\b[^>]*>/gi,"").replaceAll("%ENVIRONMENT%",environment.toUpperCase()).replaceAll("%APP_NAME%","Buildzy"),bodyFormat:"HTML"};}
async function syncFirebase(env,c,fetcher=fetch){
 const accessToken=await token(env,fetcher),url="https://identitytoolkit.googleapis.com/admin/v2/projects/"+encodeURIComponent(env.FIREBASE_PROJECT_ID)+"/config";
 const template=firebaseTemplate(c,emailEnvironment(env)),headers={Authorization:"Bearer "+accessToken,"Content-Type":"application/json"};
 const mask=["subject","body","bodyFormat","senderDisplayName"].map(k=>"notification.sendEmail.resetPasswordTemplate."+k).join(",");
 const r=await fetcher(url+"?updateMask="+encodeURIComponent(mask),{method:"PATCH",headers,body:JSON.stringify({notification:{sendEmail:{resetPasswordTemplate:template}}}),signal:AbortSignal.timeout(8000)});
 diagnostic(env,"FIREBASE_TEMPLATE_SYNC",{status:r.status,ok:r.ok});
 if(!r.ok){const e=await r.json().catch(()=>({}));const message=String(e.error?.message||"");const reason=/smtp/i.test(message)?"SMTP configuration restriction":/read.only|immutable/i.test(message)?"Read-only template field":/permission/i.test(message)?"Permission denied":/invalid|argument/i.test(message)?"Invalid template configuration":"Provider rejected template";diagnostic(env,"FIREBASE_TEMPLATE_REJECTION",{status:r.status,reason});fail("HTTP "+r.status+": "+reason,409);}
 const result=await r.json().catch(()=>({})),actual=result.notification?.sendEmail?.resetPasswordTemplate;
 if(!actual||actual.body!==template.body||actual.subject!==template.subject)fail("Firebase did not confirm the saved template.",409);
}
async function read(env){const name=checkEnv(env);await init(env.DB);const row=await env.DB.prepare("SELECT config,revision FROM auth_email_config WHERE environment=?").bind(name).first();return row?{...providerConfig(upgradeDefaultLogo(JSON.parse(row.config))),revision:row.revision}:{...providerConfig(defaultResetTemplate),revision:0};}
function serviceAccount(env){
 try{const sa=JSON.parse(env.BUILDZY_AUTH_FIREBASE_SERVICE_ACCOUNT||"");if(sa.project_id!==env.FIREBASE_PROJECT_ID||!validEmail(sa.client_email)||!sa.private_key?.startsWith("-----BEGIN PRIVATE KEY-----"))return null;return sa;}catch{return null;}
}
export async function authEmailSettings(env,method,b={}){
 const environment=checkEnv(env),current=await read(env),ready=!!serviceAccount(env)&&!!env.BUILDZY_AUTH_EMAIL_API_KEY;
 if(method==="PUT"){
  if(b.firebaseEnabled===true&&b.resendEnabled===true)fail("Enable only one email provider at a time.");
  const config=providerConfig(b);
  if(config.resendEnabled&&!ready)fail("Configure Firebase service account and email provider secrets before enabling delivery.",409);
  if(b.revision!==current.revision)fail("Email template changed. Refresh before saving.",409);
  if(config.firebaseEnabled&&!serviceAccount(env))fail("Configure Firebase service account secrets first.",409);
  config.firebaseSyncStatus=current.firebaseSyncStatus;config.firebaseSyncError=current.firebaseSyncError;
  if(config.html!==current.html||config.subject!==current.subject||config.senderName!==current.senderName){config.firebaseSyncStatus="pending";config.firebaseSyncError="";}
  if(config.firebaseEnabled&&b.syncTemplate===true){try{await syncFirebase(env,config);config.firebaseSyncStatus="synced";config.firebaseSyncError="";}catch(e){config.firebaseSyncStatus="failed";config.firebaseSyncError=e.status===409?e.message:"Firebase synchronization unavailable";}}
  const db=env.DB;
  const result=await db.prepare("INSERT INTO auth_email_config(environment,config,revision) VALUES(?,?,1) ON CONFLICT(environment) DO UPDATE SET config=excluded.config,revision=auth_email_config.revision+1 WHERE auth_email_config.revision=?").bind(environment,JSON.stringify(config),current.revision).run();
  if(result.meta?.changes!==1)fail("Email template changed. Refresh before saving.",409);
  return providerStatus(env,{...config,revision:current.revision+1,environment});
 }
 return providerStatus(env,{...current,environment});
}
const diagnostic=(env,stage,details={})=>{if(emailEnvironment(env)==="dev")console.info("BUILDZY_AUTH_EMAIL",JSON.stringify({stage,...details}));};
const enc=new TextEncoder();
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
async function token(env,fetcher){
 const sa=serviceAccount(env);if(!sa)throw Error("Service account unavailable");
 const now=Math.floor(Date.now()/1000),aud="https://oauth2.googleapis.com/token";
 const header=b64(enc.encode(JSON.stringify({alg:"RS256",typ:"JWT"}))),claims=b64(enc.encode(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/identitytoolkit",aud,iat:now,exp:now+300})));
 const keyBytes=Uint8Array.from(atob(sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"")),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey("pkcs8",keyBytes,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const unsigned=header+"."+claims,signature=b64(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,enc.encode(unsigned))));
 const response=await fetcher(aud,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:unsigned+"."+signature}),signal:AbortSignal.timeout(5000)});
 const data=await response.json().catch(()=>({}));diagnostic(env,"FIREBASE_OAUTH_RESPONSE",{status:response.status,ok:response.ok,hasToken:typeof data.access_token==="string"});if(!response.ok||typeof data.access_token!=="string")throw Error("Firebase authorization failed");return data.access_token;
}
export async function generateResetLink(env,email,fetcher=fetch){
 checkEnv(env);const accessToken=await token(env,fetcher);
 const r=await fetcher("https://identitytoolkit.googleapis.com/v1/projects/"+encodeURIComponent(env.FIREBASE_PROJECT_ID)+"/accounts:sendOobCode",{method:"POST",headers:{"Authorization":"Bearer "+accessToken,"Content-Type":"application/json"},body:JSON.stringify({requestType:"PASSWORD_RESET",email,returnOobLink:true}),signal:AbortSignal.timeout(7000)});
 const data=await r.json().catch(()=>({}));diagnostic(env,"FIREBASE_RESET_RESPONSE",{status:r.status,ok:r.ok,hasCode:typeof data.oobCode==="string",hasLink:typeof data.oobLink==="string"});if(!r.ok)throw Error("Firebase link unavailable");
 if(data.email&&String(data.email).toLowerCase()!==email.toLowerCase())throw Error("Firebase recipient mismatch");
 let code=data.oobCode;
 if(!code&&typeof data.oobLink==="string"){const source=new URL(data.oobLink);if(source.searchParams.get("mode")!=="resetPassword")throw Error("Unexpected Firebase action");code=source.searchParams.get("oobCode");}
 if(typeof code!=="string"||!/^[-_A-Za-z0-9]{8,2048}$/.test(code))throw Error("Missing Firebase reset code");
 const link=new URL("/password-reset",env.PAGES_ORIGIN);link.searchParams.set("mode","resetPassword");link.searchParams.set("oobCode",code);return link.href;
}
export async function deliverResetEmail(env,email,{fetcher=fetch,generate=generateResetLink}={}){
 const environment=checkEnv(env);let stage="CONFIG_LOAD";diagnostic(env,"RESET_REQUEST_RECEIVED");
 try{
 const config=await read(env),firebaseReady=!!serviceAccount(env),resendReady=!!env.BUILDZY_AUTH_EMAIL_API_KEY;
 diagnostic(env,"EMAIL_CONFIG_LOADED",{enabled:config.enabled,provider:config.primaryProvider,firebaseReady,resendReady,revision:config.revision});
 if(!config.enabled||!firebaseReady||(config.primaryProvider==="resend"&&!resendReady)){diagnostic(env,"RESET_SKIPPED");return {message:genericResetMessage};}
 if(config.primaryProvider==="firebase"){
  stage="FIREBASE_DELIVERY";const accessToken=await token(env,fetcher);
  const r=await fetcher("https://identitytoolkit.googleapis.com/v1/projects/"+encodeURIComponent(env.FIREBASE_PROJECT_ID)+"/accounts:sendOobCode",{method:"POST",headers:{Authorization:"Bearer "+accessToken,"Content-Type":"application/json"},body:JSON.stringify({requestType:"PASSWORD_RESET",email,returnOobLink:false}),signal:AbortSignal.timeout(7000)});
  diagnostic(env,"FIREBASE_DELIVERY_RESPONSE",{status:r.status,ok:r.ok});if(!r.ok){const data=await r.json().catch(()=>({}));const raw=String(data.error?.message||"");const code=raw.match(/^[A-Z][A-Z0-9_]{2,80}(?=\s|:|$)/)?.[0]||"UNCLASSIFIED";const status=String(data.error?.status||"");diagnostic(env,"FIREBASE_DELIVERY_REJECTION",{httpStatus:r.status,code,providerStatus:/^[A-Z_]{1,60}$/.test(status)?status:"UNKNOWN"});throw Error("Firebase delivery rejected");}return {message:genericResetMessage};
 }
 stage="FIREBASE_LINK";
  const link=await generate(env,email,fetcher),parsed=new URL(link);
  if(parsed.origin!==env.PAGES_ORIGIN||parsed.pathname!=="/password-reset"||parsed.searchParams.get("mode")!=="resetPassword"||!parsed.searchParams.get("oobCode"))throw Error("Invalid reset destination");
  diagnostic(env,"RESET_LINK_GENERATED");stage="TEMPLATE_RENDER";
  const content=renderResetTemplate({...config,enabled:config.resendEnabled},{email,link,environment});stage="RESEND_SUBMISSION";diagnostic(env,"RESEND_REQUEST_STARTED");
  const response=await fetcher("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.BUILDZY_AUTH_EMAIL_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:config.senderName+" <"+config.senderEmail+">",to:[email],subject:content.subject,html:content.html,...(content.html.includes("cid:"+brandLogoContentId)?{attachments:[{filename:"buildzy-logo.png",content:brandLogoPng,content_type:"image/png",content_id:brandLogoContentId}]}:{})}),signal:AbortSignal.timeout(8000)});
  diagnostic(env,"RESEND_RESPONSE",{status:response.status,ok:response.ok});
  if(!response.ok){
   const error=await response.json().catch(()=>({}));
   const name=typeof error?.name==="string"&&/^[a-z_]{1,64}$/.test(error.name)?error.name:"unknown";
   const message=typeof error?.message==="string"?error.message.toLowerCase():"";
   const reason=/testing emails|only send.*your own|verify a domain/.test(message)?"testing_sender_restriction":/domain.*not verified|verify.*domain/.test(message)?"domain_not_verified":/api key|permission|restricted/.test(message)?"api_key_permission":/sender|from address/.test(message)?"sender_restriction":"unclassified";
   diagnostic(env,"RESEND_REJECTION",{status:response.status,name,reason});
   throw Error("Email provider unavailable");
  }
 }catch{diagnostic(env,"RESET_PROCESS_FAILED",{stage});console.warn("Buildzy authentication email request not delivered.");}
 return {message:genericResetMessage};
}
