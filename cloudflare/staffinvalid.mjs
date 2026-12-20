import {staff} from "./qaStaffFixture.mjs";import assert from "node:assert/strict";
const list=["catalog","inventory","orders","customers","reports","finance","marketing"];
for(const [i,v] of list.entries())for(const k of ['X02']){
const id="STF-R00"+(i+1)+"-"+k;
try{
const {x,ok,admin,view,read,send,role,roleId,member,p,o}=await staff();
const before=await view(v);let detail="";
if(k==="C02"){
const beta=(await x.login("b")).data.token;const settings=await ok(x.api("/admin/settings","GET",undefined,beta));
assert.equal(settings.brand.slug,"qa02-beta");assert.deepEqual(await view(v+"&store=qa02-beta&storeId=2"),before);
await role({action:"SaveRole",roleId,name:"Team",permissions:[v==="catalog"?"inventory.read":"catalog.read"]});
assert.equal((await read(v)).code,401);
const limited=(await ok(x.login('member'))).token;assert.equal((await read(v,limited)).code,403);
assert.equal((await ok(x.api("/admin/settings","GET",undefined,beta))).version,settings.version);
detail="Authorized 200, beta selector confined to original result; role reduced, old session 401 and restricted session 403, beta unchanged";
}else if(k==="X01"){
const r=before.rows?.[0];
if(i===0){assert.equal(r.name,p.name);assert.equal(r.price,500);assert.equal(r.id,p.id)}
if(i===1){assert.equal(r.rows[0].stock,10);assert.equal(r.id,p.id)}
if(i===2){assert.equal(r.id,o.id);assert.equal(r.status,o.status)}
if(i===3){assert.equal(r.name,"Buyer");assert.equal(r.orderCount,1)}
if(i===4){assert.equal(before.products,1);assert.equal(before.orders,1)}
if(i===5){assert.equal(before.gross,700);assert.equal(before.orders,1)}
if(i===6)assert.equal(before.total,0);
const t=(await ok(x.login("member"))).token;assert.notEqual(t,member);assert.deepEqual(await ok(read(v,t)),before);
detail="Seeded product and order checked against independent expectations and second session. No fixture differences";
}else if(k==="X02"){
for(const bad of ["missing-"+v,v+"-unknown"])assert.ok([400,403,404].includes((await read(bad)).code));
assert.deepEqual(await view(""),await view("catalog"));if(before.rows)for(const page of ["0","-1","NaN","1.2"])assert.equal((await read(v+"&page="+page)).code,400);
if(i===0)assert.ok((await send({action:"editProduct",id:p.id,version:"bad",changes:{name:"Invalid"}})).code>=400);
if(i===1)assert.ok((await send({action:"stock",id:p.id,version:before.rows[0].version,stock:-1})).code>=400);
if(i===2)assert.ok((await send({action:"status",id:o.id,revision:before.rows[0].revision,status:"unknown"})).code>=400);
assert.deepEqual(await view(v),before);detail="Empty view safely returned authorized catalog, unknown view and invalid page or mutation rejected; valid retry equals original";
}else{
const b=(await ok(x.login("member"))).token;
if(i===0||i===1){
const row=before.rows[0],change=i===0?{action:"editProduct",id:p.id,version:row.version,changes:{name:"New title"}}:{action:"stock",id:p.id,version:row.version,stock:25};
await ok(x.api("/admin/staff-workspace","POST",change,b));
const stale=i===0?{...change,changes:{name:"Stale"}}:{...change,stock:99};for(const r of await Promise.all([send(stale),send(stale)]))assert.equal(r.code,409);
}else{
await role({action:"SaveRole",roleId,name:"Team",permissions:["catalog.read"]});
for(const r of await Promise.all([read(v),read(v),read(v,b)]))assert.equal(r.code,401);
const t=(await ok(x.login("member"))).token;assert.equal((await read(v,t)).code,403);
}
if(i<2){const saved=await view(v);assert.notDeepEqual(saved,before);assert.deepEqual(await ok(read(v,b)),saved)}
detail=i<2?"Session B update, two stale writes 409, both sessions converge":"Permission revoked; repeated requests 401, refreshed session 403; record-level race not checked";
}
console.log("WB "+JSON.stringify({id,status:(k==="X04"&&i>=2)||(k==="X01"&&i===6)||(k==="X02"&&i>=3)?"Partial":"Passed",detail:v+" · "+detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Review",detail:v+" · "+e.message.split("\n")[0].slice(0,100)}));process.exitCode=1}
}