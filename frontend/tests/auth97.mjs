import {setup} from "../../cloudflare/canvasFixture.mjs";
import {totp} from "../../cloudflare/portalSecurity.mjs";
import assert from 'node:assert/strict';
const original=global.fetch,clock=Date.now;
const decode=s=>{const full=[...s].map(v=>"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(v).toString(2).padStart(5,"0")).join("");return Uint8Array.from(full.match(/.{8}/g).map(v=>parseInt(v,2)))};
for(const id of ['E2E-R002-T02','E2E-R002-X04','E2E-R002-X03','E2E-R003-X03']){
try{const x=await setup(),{api,executive,env,db}=x;env.PORTAL_MFA_ENCRYPTION_SECRET=crypto.randomUUID();
const post=(path,body,token)=>api(path,"POST",body,token);
const login=()=>x.login("exec","owner"),check=(z,expected,why)=>{console.log("CHECK",id,why,z.code);assert.equal(z.code,expected,why+" got "+z.code+" "+(z.data?.message||""));return z.data};
let detail;
if(id.endsWith('X03')&&id.includes("003")){
const mail=email=>post("/auth/password-reset",{email});for(const value of ["","missing-at"]){check(await mail(value),400,"invalid email")}
for(let i=1;i<=4;i++)check(await mail("executive@example.com"),i===4?429:200,"known "+i);for(let i=1;i<=4;i++)check(await mail("absent@example.com"),i===4?429:200,"unknown "+i);check(await mail("other@example.com"),429,"IP ninth");
let offset=-1;global.fetch=async url=>{assert.ok(String(url).includes('accounts:resetPassword'));return offset<0?Response.json({email:'executive@example.com'}):Response.json({error:{message:"EXPIRED_OOB_CODE"}},{status:400})};for(offset of [-1,0,1]){const z=await post("/auth/password-reset-complete",{action:"verify",code:"synthetic-expiry-token"});check(z,offset<0?200:400,"provider expiry "+offset)}
detail="Empty and invalid email, same known and unknown address limits 2/3/4 and IP limit 7/8/9. Simulated provider code before/at/after expiry. No email sent."}
else if(id.endsWith('X03')){
for(const email of ["","invalid"]){const z=await post("/auth/owner/login",{email});check(z,401,"empty or malformed without provider session")}
const base=Math.floor(clock()/1000);Date.now=()=>base*1000;const old=global.fetch;global.fetch=async()=>Response.json({users:[{localId:"exec",email:"executive@example.com",emailVerified:true}]});
for(const d of [1,0,-1]){const payload=Buffer.from(JSON.stringify({aud:"buildzy-qa",iss:"https://securetoken.google.com/buildzy-qa",exp:base+d,sub:"exec",firebase:{sign_in_provider:"password"}})).toString("base64url");const z=await post('/auth/owner/login',{firebaseIdToken:'fixture.'+payload+'.test-fixture'});check(z,d>0?200:401,"expiration "+d)}
global.fetch=old;const n=(await db.prepare("SELECT count FROM rate_limits WHERE key='executive-login'").first()).count;for(let i=n+1;i<=21;i++){const z=await login();check(z,i===21?429:200,"fallback quota "+i)}detail="Synthetic provider fallback, malformed and missing email without credential, token expiry ±1 second and exact boundary, Executive sign-in quota 19/20/21."}
else{
const session=check(await login(),200,"session B").token;check(await post("/auth/owner/login",{firebaseIdToken:"invalid"}),401,"invalid identity");
const begin=check(await post('/owner/security',{action:'begin'},session),200,"begin");const code=await totp(decode(begin.secret),Math.floor(clock()/30000));const enabled=check(await post('/owner/security',{action:'enable',revision:begin.revision,code},session),200,"enable");assert.equal(enabled.enabled,true);
if(id.endsWith("X04")){for(let i=0;i<2;i++)check(await api("/owner/access","GET",undefined,executive),401,"old session");const pair=await Promise.all([login(),login()]);for(const z of pair){assert.ok(z.data.mfaRequired&&!z.data.token)}assert.notEqual(pair[0].data.challenge,pair[1].data.challenge);detail="Session B enabled MFA, old session revoked on both retries. Two fresh fallback attempts require independent challenges."}
else{const ch=check(await login(),200,"MFA challenge");assert.ok(ch.mfaRequired&&!ch.token);for(let i=0;i<5;i++)check(await post('/auth/owner/mfa',{challenge:ch.challenge,code:"not-a-code"}),401,"invalid verification "+i);const recover=challenge=>post('/auth/owner/mfa',{challenge,code:enabled.recoveryCodes[0]});check(await recover(ch.challenge),401,"exhausted");const fresh=await login();const result=check(await recover(fresh.data.challenge),200,"recovery");check(await api("/owner/access","GET",undefined,result.token),200,"access");check(await recover((await login()).data.challenge),401,"single use");detail="Isolated Executive MFA enrollment, invalid identity rejection, lock after five challenge failures, fresh recovery and single-use enforcement. Challenge lock, not a permanent account lock."}}
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,135)}));process.exitCode=1}finally{global.fetch=original;Date.now=clock}}