import {staff} from "./qaStaffFixture.mjs";import assert from "node:assert/strict";
for(const [i,v] of ["orders","customers","reports","finance","marketing"].entries()){
const id="STF-R00"+(i+3)+"-X04";try{
const {x,member,view,read,admin,role,roleId,staffId}=await staff();
const original=await view(v);const cfg=await admin("staff-access");const permissions=cfg.roles.find(r=>r.id===roleId).permissions;
assert.ok(permissions.includes(v+".read"));const b=(await x.login("a")).data.token;
const owned=async path=>{let r=await x.api("/admin/"+path,"GET",undefined,b);assert.equal(r.code,200);return r.data};
const orders=await owned("orders"),products=await owned("products"),other=(await x.login("b")).data.token;
const otherVersion=async()=> (await x.api("/admin/settings","GET",undefined,other)).data.version;const version=await otherVersion();
const change=async permissions=>{let r=await x.api("/admin/staff-access","PUT",{action:"SaveRole",name:"Team",id:roleId,roleId,permissions,confirm:true,revision:(await owned("staff-access")).revision},b);assert.equal(r.code,200,"role change "+r.code+" "+r.data.message)};
await change(["catalog.read"]);
const stale=await Promise.all([read(v),read(v),read(v)]);for(const r of stale)assert.ok([401,403].includes(r.code),"stale HTTP "+r.code);
const again=async()=>{let r=await x.login("member","admin");assert.equal(r.code,200,"login "+r.code);return r.data.token};
const denied=await read(v,await again());assert.equal(denied.code,403);
await change(permissions);const a2=await again();const fresh=await read(v,a2);assert.equal(fresh.code,200);assert.deepEqual(fresh.data,original);assert.deepEqual(await owned("orders"),orders);assert.deepEqual(await owned("products"),products);assert.equal(await otherVersion(),version);
console.log("WB "+JSON.stringify({id,status:"Passed",detail:v+" · staff read, separate admin reduced role, three rapid stale reads denied, new login denied, restored role login converged. Orders, products and other tenant version unchanged."}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:v+" · "+e.message.slice(0,115)}));process.exitCode=1}
}