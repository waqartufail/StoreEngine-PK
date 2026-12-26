import {staff} from "./qaStaffFixture.mjs"
import assert from "node:assert/strict"
for(const id of ["E2E-R010-A01","STF-R001-X03","STF-R002-X03","STF-R003-X03","STF-R008-T02","STF-R008-C02","STF-R008-X02","STF-R008-X04","STF-R009-T02","STF-R009-C02","STF-R009-X02","STF-R009-X04","STF-R010-C02"]){
let detail=""
try{
const {x,ok,member,admin,role,roleId,staffId,view,read,send,p,o,owner}=await staff()
const fresh=async()=> (await ok(x.login("member"))).token
const other=(await ok(x.login("b"))).token
const forbid=async res=>{const r=await res;assert.ok([400,401,403,404,409,422].includes(r.code),"expected denial "+r.code);return r}
const stock=async()=>(await admin("products"))[0].stock
const n=Number(id.slice(5,8)),k=id.slice(-3)
const buy=(quantity=1)=>x.api("/stores/qa02-alpha/orders","POST",{customerName:"Other buyer",phone:"03001234568",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:500*quantity+200,requestId:crypto.randomUUID(),items:[{productId:p.id,quantity}]})
if(id.startsWith("E2E")||n<3){
for(const quantity of [-1,0,0.5])await forbid(buy(quantity))
for(const v of [0,1,10,11,1]){
const r=(await view("catalog")).rows[0];await ok(send({action:"stock",id:p.id,version:r.version,stock:v}));assert.equal(await stock(),v)}
const path="/admin/products"
const result=await x.api(path,"POST",{name:"Second tea",price:500,category:"Tea",stock:1,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"},owner);await forbid(result)
const last=await view((n===2?"inventory":"catalog")+"&page=1")
assert.equal(last.rows.length,1);assert.equal((await view("catalog&page=2")).rows.length,0)
const sales=await Promise.all([buy(),buy()]);assert.deepEqual(sales.map(z=>z.code).sort(),[200,409]);assert.equal(await stock(),0);assert.equal((await admin("orders")).length,2)
detail="Staff stock 0/1/10/11, negative/zero/fractional checkout quantity and duplicate SKU refused, last and empty pages. Two simultaneous COD orders for final unit yielded one 200, one 409 and zero stock."
}else if(n===3){
await ok(buy());const items=(await view("orders")).rows;assert.equal(items.length,2)
for(const r of items){const cmd={action:"status",id:r.id,revision:r.revision}
for(const amount of [0,0.01,700,700.01])await forbid(send({...cmd,action:"refund",amount}))
await forbid(send({...cmd,status:"Cancelled"}));await ok(send({...cmd,status:"Confirmed"}))}
assert.ok((await view("orders")).rows.every(r=>r.status==="Confirmed"))
detail="First and last orders confirmed. Staff denied cancellation and all refunds 0, .01, 700, 700.01."
}else if(n===8){
const path="/admin/support",policy=(await admin("support")).policy;await admin("support",{...policy,enabled:true},"PUT")
const ticket=crypto.randomUUID(),input={operation:"create",id:ticket,messageId:crypto.randomUUID(),key:"a".repeat(64),name:"Buyer",email:"buyer@example.com",category:"Delivery",text:"Help please",subject:"Delivery issue"}
await ok(x.api("/stores/qa02-alpha/support","POST",input))
const reply=(t,patch={})=>x.api(path,"POST",{operation:"reply",id:ticket,messageId:crypto.randomUUID(),text:"Staff reply",revision:1,...patch},t)
await forbid(reply(other));await forbid(reply(member,{id:crypto.randomUUID()}));await forbid(reply(member,{text:""}))
const second=await fresh();await ok(reply(second));for(let j=0;j<2;j++)await forbid(reply(member))
const after=await ok(x.api(path,"GET",undefined,member));assert.ok(JSON.stringify(after).includes(ticket));assert.ok(!JSON.stringify(await ok(x.api(path,"GET",undefined,other))).includes(ticket))
await forbid(x.api(path,"PUT",policy,member))
detail="Tenant B denied on tenant A ticket. Invalid ID and empty reply refused, staff session B replied once, two stale repeats refused. Staff policy write denied."
}else if(n===9){
const cfg=(await admin("pos")).settings,registerId=crypto.randomUUID()
await admin("pos",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id:registerId,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},"PUT")
const call=(b,t=member)=>x.api("/admin/pos","POST",{requestId:crypto.randomUUID(),...b},t)
const shiftId=(await ok(call({operation:"open",registerId,opening:1000}))).id,items=[{productId:p.id,quantity:1}],quote={operation:"quote",shiftId,items,discount:0}
await forbid(call({...quote,shiftId:crypto.randomUUID()}));await forbid(call({...quote,items:[]}));await forbid(call(quote,other))
const q=await ok(call(quote)),b={operation:"sale",shiftId,requestId:crypto.randomUUID(),items,discount:0,expectedTotal:q.total/100,quoteKey:q.quoteKey,policyRevision:q.policyRevision,tenders:[{method:"Cash",amount:q.total/100,received:q.total/100}],confirm:true}
const sold=await ok(call(b,await fresh()));assert.ok(sold.id);for(let i=0;i<2;i++)assert.equal((await ok(call(b))).id,sold.id)
assert.equal(await stock(),9);assert.equal((await admin("orders")).length,2);await forbid(x.api("/admin/pos","PUT",cfg,member))
detail="Staff POS shift, invalid quote and foreign shift rejection. Sale from session B plus two retries returned the same receipt ID, one order and stock 10 to 9. Settings restricted."
}else{
const path="/admin/security";await ok(x.api(path,"GET",undefined,member));await forbid(x.api(path));await forbid(x.api("/admin/staff-access","GET",undefined,member))
await role({action:"Revoke",staffId});await forbid(x.api(path,"GET",undefined,member));await ok(x.api(path,"GET",undefined,other))
detail="Staff security available before revocation and denied afterwards, other tenant independently retained security access."
}
console.log("WB "+JSON.stringify({id,status:n===10&&k==="C02"?"Partial":"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,165)}));process.exitCode=1}}