import {staff} from "./qaStaffFixture.mjs";import assert from "node:assert/strict";
for(const [i,v,perm] of [[5,"reports","reports.read"],[6,"finance","finance.read"],[4,"customers","customers.read"],[2,"inventory","inventory.read"]]){
const id="STF-R00"+i+(i===4?"-X02":"-T02");try{
const {x,member,view,read,send,admin,role,roleId}=await staff();const initial=await view(v),orders=await admin("orders"),products=await admin("products");
console.log(v,Object.keys(initial),Object.keys(initial.rows?.[0]||{}));
let detail="";
if(i===4){
const r=initial.rows[0];assert.ok(r.id);
for(const id of [undefined,"unknown-9999",{}]){const z=await send({action:"tags",id,tags:["qa"]});assert.ok([400,404,422].includes(z.code),"bad id HTTP "+z.code);assert.deepEqual(await view(v),initial)}
const z=await send({action:"tags",id:r.id,tags:["qa"]});assert.equal(z.code,200);assert.deepEqual((await view(v)).rows[0].tags,["qa"]);detail="Missing, unknown and object customer IDs rejected. Valid tag saved and re-read.";
}else if(i===2){
const r=initial.rows[0],row=r.rows[0],base={id:r.id,variantId:row.variantId,version:r.version};
for(const b of [{...base,action:"stock",stock:-1},{...base,action:"transfer",from:initial.locations[0].id,to:"unknown-warehouse",quantity:1}]){const z=await send(b);assert.ok([400,403,404,409,422].includes(z.code));assert.deepEqual(await view(v),initial)}
await role({action:"SaveRole",id:roleId,roleId,name:"Team",permissions:[perm]});let t=(await x.login("member","admin")).data.token;
const z=await x.api("/admin/staff-workspace","POST",{...base,action:"stock",stock:5},t);assert.equal(z.code,403);detail="Negative stock and invalid warehouse rejected, read-only staff adjustment denied; unchanged stock.";
}else{
await role({action:"SaveRole",id:roleId,roleId,name:"Team",permissions:[perm]});let t=(await x.login("member","admin")).data.token;
const allowed=await read(v,t);assert.equal(allowed.code,200);assert.ok(!/customerName|customerEmail|phone|iban|bankAccount|cardNumber|paymentToken/i.test(JSON.stringify(allowed.data)));
if(i===5)assert.equal((await read("finance",t)).code,403);
for(const path of ["/admin/orders","/admin/reports","/admin/products"]){const z=await x.api(path,"GET",undefined,t);assert.ok([401,403].includes(z.code),path+" HTTP "+z.code)}
const z=await x.api("/admin/staff-workspace","POST",{action:"export",view:v},t);assert.ok([400,403,422].includes(z.code),"export HTTP "+z.code);assert.deepEqual((await read(v,t)).data,allowed.data);
detail="Restricted "+v+" read permitted. "+(i===5?"Finance view denied. ":"")+"No buyer/bank fields, merchant datasets denied, export rejected, summary unchanged.";
}
assert.deepEqual(await admin("orders"),orders);assert.deepEqual(await admin("products"),products);
console.log("WB "+JSON.stringify({id,status:"Passed",detail:detail+" Products and orders unchanged."}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:v+" "+e.message.slice(0,115)}));process.exitCode=1}
}