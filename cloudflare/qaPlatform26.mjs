import assert from "node:assert/strict"
for(const k of ["T01","T03","X01","X02","X04","X05"]){
const id="EXE-R006-"+k;let detail=""
try{
const {setup}=await import("./onboard-qa.mjs?case="+k)
const x=await setup({},false),t=x.executive,other=(await x.login("exec","owner")).data.token
const p="/owner/payment-providers",get=async token=>{const z=await x.api(p,"GET",undefined,token);assert.equal(z.code,200);return z.data},save=(data,token=t)=>x.api(p,"PUT",data,token)
const secret=crypto.randomUUID(),input={action:"save",name:"QA gateway",adapterId:"safepay",environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"},credentials:{apiKey:crypto.randomUUID(),secretKey:secret,webhookSecret:crypto.randomUUID()}}
let stage=200,requests=0;const original=globalThis.fetch
globalThis.fetch=async(u,o)=>{if(!String(u).includes("/client/passport/v1/token"))return original(u,o)
assert.equal(o.headers['X-SFPY-MERCHANT-SECRET'],secret);requests++
if(stage===0)throw new Error("offline")
await new Promise(done=>setTimeout(done,80))
return Response.json({data:"synthetic-passport"},{status:stage})}
const initial=await get(t);assert.equal(initial.length,0)
if(k==="X02"){for(const patch of [{name:""},{checkoutMode:"bad"},{environment:"wrong"},{credentials:{apiKey:"bad value"}}]){const d=await save({...input,...patch});assert.ok(d.code>=400&&d.code<500,'invalid field '+Object.keys(patch)[0]+' returned '+d.code);assert.deepEqual(await get(t),initial)}}
const post=await save(input);assert.equal(post.code,200,post.data.message)
const first=(await get(other))[0];assert.ok(first.credentialsConfigured);assert.equal(first.checkoutMode,"hosted");assert.ok(!JSON.stringify(first).includes(secret))
const test=()=>x.api(p+"/test","POST",{id:first.id},t)
if(k==="X05"){for(stage of [0,409,429,503]){const r=await test();assert.ok(r.code>=400);assert.ok(!(await get(other))[0].connectionVerifiedAt)}stage=200}
const check=await test();assert.equal(check.code,200,check.data.message);assert.equal(check.data.authenticated,true)
let current=(await get(other))[0];assert.ok(current.connectionVerifiedAt)
assert.equal((await x.api(p)).code,401)
detail="Executive saved synthetic Safepay sandbox gateway, authenticated via isolated passport simulator and verified persisted connectivity in a second session. No live provider call."
if(k==="X02")detail+=" Missing name, invalid mode/environment and malformed credentials refused before valid retry."
if(k==="X05")detail+=" Offline, 409/429/503 recovered. API only, UI feedback not verified."
if(k==="T03"||k==="X04"){
const change={...input,credentials:undefined,id:first.id,updatedAt:current.updatedAt,checkoutMode:"embedded"}
const response=await save(change,other);assert.equal(response.code,200,response.data.message);assert.equal((await get(t))[0].checkoutMode,"embedded")
if(k==="X04"){for(let i=0;i<2;i++)assert.equal((await save({...change,checkoutMode:"hosted"})).code,409);assert.equal((await get(t))[0].checkoutMode,"embedded");detail+=" Two stale writes refused and both sessions converged."}
else{const final=(await get(t))[0];assert.equal((await save({...change,updatedAt:final.updatedAt,checkoutMode:"hosted"})).code,200);assert.equal((await get(other))[0].checkoutMode,"hosted");detail+=" Hosted, embedded, hosted selection persisted across sessions."}}
console.log("WB "+JSON.stringify({id,status:["X01","X05"].includes(k)?"Partial":"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,125)}));process.exitCode=1}}