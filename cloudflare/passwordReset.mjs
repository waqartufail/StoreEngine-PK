import {actorKey,initSecurity} from "./portalSecurity.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export function resetInput(body){
 const code=body?.code;
 if(typeof code!=="string"||code.length<8||code.length>2048||!/^[-_A-Za-z0-9]+$/.test(code))fail("Invalid or expired password reset link.");
 if(body.action==="verify")return {code};
 if(body.action!=="complete")fail("Invalid reset action.");
 const password=body.password,confirmation=body.confirmation;
 if(typeof password!=="string"||password.length<12||password.length>128)fail("Choose a password between 12 and 128 characters.");
 if(password!==confirmation)fail("Passwords do not match.");
 return {code,password};
}
async function providerReset(env,code,password){
 if(!env.FIREBASE_API_KEY)fail("Password recovery is unavailable.",503);
 let response;
 try{response=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:resetPassword?key="+encodeURIComponent(env.FIREBASE_API_KEY),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({oobCode:code,...(password===undefined?{}:{newPassword:password})}),signal:AbortSignal.timeout(12000)});}catch{fail("Authentication service is unreachable. Try again.",503);}
 const result=await response.json().catch(()=>({}));
 if(!response.ok){if(response.status===429)fail("Too many reset requests. Try again later.",429);if(response.status>=500)fail("Authentication service is temporarily unavailable.",503);if(String(result.error?.message||"").includes("WEAK_PASSWORD"))fail("Choose a stronger password.");fail("Invalid or expired password reset link.");}
 if(typeof result.email!=="string"||!result.email.trim()||(result.requestType&&result.requestType!=="PASSWORD_RESET"))fail("Invalid password reset response.",502);
 return result.email.trim().toLowerCase();
}
function targets(state,email){
 const out=[];
 if([state.executive,...(state.executives||[])].some(x=>x?.email?.toLowerCase()===email))out.push({role:"executive",version:email,actor:actorKey("executive",null,email)});
 for(const shop of state.stores||[]){
  if(shop.email?.toLowerCase()===email)out.push({role:"admin",store:shop.id,actor:"admin:"+shop.id});
  for(const staff of shop.staffAccess?.staff||[])if(staff.email?.toLowerCase()===email&&typeof staff.id==="string"&&/^[a-f0-9-]{36}$/.test(staff.id))out.push({role:"admin",store:shop.id,staff:staff.id,actor:"admin:"+shop.id+":staff:"+staff.id});
 }
 return out;
}
async function revoke(db,actors){
 if(!actors.length)return;
 await initSecurity(db);
 const writes=[];
 for(const a of actors){
  if(a.role==="executive")writes.push(db.prepare("DELETE FROM auth_sessions WHERE role='executive' AND session_version=?").bind(a.version));
  else if(a.staff)writes.push(db.prepare("DELETE FROM auth_sessions WHERE role='admin' AND store_id=? AND session_version LIKE ?").bind(a.store,"staff:"+a.staff+":%"));
  else writes.push(db.prepare("DELETE FROM auth_sessions WHERE role='admin' AND store_id=? AND CAST(session_version AS TEXT) NOT LIKE 'staff:%'").bind(a.store));
  writes.push(db.prepare("DELETE FROM portal_mfa_challenge WHERE actor=?").bind(a.actor),db.prepare("DELETE FROM portal_mfa_session WHERE actor=?").bind(a.actor),db.prepare("DELETE FROM portal_trusted_session WHERE device_digest IN (SELECT digest FROM portal_trusted_device WHERE actor=?)").bind(a.actor),db.prepare("DELETE FROM portal_trusted_device WHERE actor=?").bind(a.actor));
 }
 await db.batch(writes);
}
export async function portalPasswordReset(env,state,body){
 const {code,password}=resetInput(body);
 const email=await providerReset(env,code);
 if(password===undefined)return {valid:true};
 // The provider, not a caller-supplied email, identifies the account. Revoke
 // existing sessions before the irreversible provider mutation and again after
 // completion; never store passwords or reset codes in Buildzy.
 const actors=targets(state,email);
 await revoke(env.DB,actors);
 const completedEmail=await providerReset(env,code,password);
 if(completedEmail!==email)fail("Password reset response could not be verified.",502);
 await revoke(env.DB,actors);
 return {complete:true};
}
