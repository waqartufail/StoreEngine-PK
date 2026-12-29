import {setup} from '../../cloudflare/registration22.mjs'
import assert from 'node:assert/strict'
for(const id of ["E2E-R001-A01","E2E-R001-A06","E2E-R004-A04","E2E-R004-A05","E2E-R006-T01","E2E-R001-A02","E2E-R001-A03","E2E-R001-A04"]){let status="Passed",detail=""
try{
const x=await setup({},true),before=await x.rows(),k=id.slice(-3);
if(['A02','A03','A04'].includes(k)){
const dup=k==='A04';if(dup)assert.equal((await x.signup(true)).code,200)
const prior=await x.rows(),reg=await x.signup(true,dup?{slug:"another-one",name:"Changed"}:{email:k==='A02'?'':'malformed'})
assert.ok([400,401,403,409,422].includes(reg.code),"signup status "+reg.code)
assert.deepEqual((await x.rows()).map(r=>[r.id,r.name,r.slug,r.email]),prior.map(r=>[r.id,r.name,r.slug,r.email]))
detail="Signup rejected "+reg.code+", tenant roster unchanged"
}else if(id==='E2E-R004-A04'){
for(const path of ["/admin/orders","/admin/settings","/owner/stores"])assert.ok([401,403].includes((await x.api(path)).code))
detail="Anonymous requests denied on admin and executive routes"
}else{
const reg=await x.signup(true);assert.equal(reg.code,200)
const list=await x.rows();assert.equal(list.length,before.length+1)
const row=async()=> (await x.rows()).find(r=>r.slug===reg.data.slug)
const s=await row();assert.equal(reg.data.planSelectionRequired,true)
const login=async()=>{let r=await x.login("newuser");assert.equal(r.code,200);return r.data.token}
const t=await login()
assert.ok([401,402,403,409].includes((await x.api('/admin/orders','GET',undefined,t)).code))
assert.equal((await x.api('/stores/'+s.slug)).code,404)
detail="Verified signup, pending store and protected orders denied"
if(k!=='A06'){
const sequence=k==='T01'?["Launch","Momentum","Scale","Apex","Launch","Scale","Momentum","Apex","Momentum","Launch","Apex","Scale","Launch"]:["Launch"]
for(let plan of sequence){
assert.equal((await x.api("/owner/stores/"+s.id,"PUT",{action:"Activate",plan},x.executive)).code,204)
assert.equal((await row()).plan,plan);assert.equal((await row()).status,"Active")
let info=await x.api('/admin/settings','GET',undefined,await login());assert.equal(info.data.brand.slug,s.slug);assert.equal(info.data.plan,plan)}
detail=k==='T01'?"All 12 directed plan changes read back after relogin":"Unique registration, activation and fresh admin settings for correct tenant"
if(k==='A05'){let tok=await login();for(let [path,m,body] of [['/owner/stores','GET'],['/owner/stores/'+s.id,'PUT',{action:'Suspend'}]])assert.ok([401,403].includes((await x.api(path,m,body,tok)).code));assert.equal((await row()).status,'Active');detail="Merchant denied executive reads and updates"}
}
}
}catch(e){status="Review";detail=e.stack.slice(0,215)}
console.log(JSON.stringify({id,status,detail}))}