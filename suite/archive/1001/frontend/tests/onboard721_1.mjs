import assert from 'node:assert/strict'
for(const k of ['A07','A08','T01','T02']){
const id='E2E-R001-'+k;let detail='',done=false
try{
for(const mode of k==='T02'?['dev','qa','strict']:k==='A08'?['strict']:['qa']){
const {setup}=await import('../../cloudflare/onboard-'+mode+'.mjs?'+k)
const x=await setup({},true)
const skip=k==='A07'||k==='T02'&&mode!=='strict'
x.env.FIREBASE_REQUIRE_EMAIL_VERIFICATION=skip||mode==='strict'?'false':'true'
const reg=await x.signup(false);assert.equal(reg.code,200,reg.data?.message);assert.equal(!!reg.data.verificationRequired,!skip)
const row=async()=> (await x.rows()).find(t=>t.slug===reg.data.slug)
const r=await row();assert.ok(r)
const activate=()=>x.api('/owner/stores/'+r.id,'PUT',{action:'Activate',plan:'Launch'},x.executive)
const login=()=>x.login('newuser')
if(!skip){assert.equal((await login()).code,403);assert.equal((await activate()).code,409);assert.equal((await row()).status,'AwaitingVerification');x.verify()}
let result=await login();console.log(id,mode,result.code,Object.keys(result.data));assert.equal(result.code,200,result.data.message)
assert.equal((await x.api('/stores/'+reg.data.slug)).code,404)
const orders=async res=>x.api('/admin/orders','GET',undefined,res.data.token)
const gate=await orders(result);console.log('GATE',gate.code,(await row()).status);assert.ok([401,403,409,402].includes(gate.code))
const enable=await activate();console.log('ENABLE',enable.code,enable.data?.message);assert.equal(enable.code,204)
const fresh=await login();assert.equal(fresh.code,200);assert.equal((await row()).status,'Active');const ord=await orders(fresh);assert.equal(ord.code,200,ord.data?.message);assert.equal((await x.api('/stores/'+reg.data.slug)).code,200)
detail+=mode+' '+(skip?'optional verification':'unverified login and activation denied, verified retry')+', protected until tier activation, new session orders and storefront OK. '
}
done=!['X01','C02'].includes(k)
}catch(e){detail+=e.message.slice(0,125);process.exitCode=1}
console.log('WB '+JSON.stringify({id,status:done?'Passed':'Partial',detail}))}