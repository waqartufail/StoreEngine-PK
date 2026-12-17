import {setup} from "./qa1113Fixture.mjs";
import {permissions} from "../checkout-service/staffAccess.mjs";
import assert from "node:assert/strict";
export async function staff(empty=false){
const x=await setup({plan:"Apex"}),owner=(await x.login("a")).data.token;
const ok=async res=>{let z=await res;assert.ok(z.code<300,JSON.stringify(z).slice(0,130));return z.data};
const admin=(p,b,m=b?"POST":"GET")=>ok(x.api("/admin/"+p,m,b,owner));
const role=async body=>admin("staff-access",{...body,confirm:true,revision:(await admin("staff-access")).revision},"PUT");
const roleId=(await role({action:"SaveRole",name:"Team",permissions:permissions.map(i=>i.id).filter(p=>p!=="orders.cancel")})).roles.find(r=>r.name==="Team").id;
const inv=await role({action:"Invite",name:"Member",email:"member@example.com",roleId}),staffId=inv.staff.find(r=>r.email==="member@example.com").id;
const member=(await ok(x.login("member","admin",inv.invitation.code))).token;
const path="/admin/staff-workspace",read=(view,t=member)=>x.api(path+"?view="+view,"GET",undefined,t),view=v=>ok(read(v)),send=b=>x.api(path,"POST",b,member);
let p,o;if(!empty){p=await admin("products",{name:"Tea "+"Long ".repeat(12),price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"});
o=await ok(x.api("/stores/qa02-alpha/orders","POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:p.id,quantity:1}]}))}
return {x,ok,role,owner,admin,member,staffId,roleId,read,view,send,p,o}
}