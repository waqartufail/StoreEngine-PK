import {staff} from "./qaStaffFixture.mjs";
import assert from "node:assert/strict";
import test from "node:test";
const path="/stores/qa02-alpha/",beta="/stores/qa02-beta/";
const add=(admin,price,extra={})=>admin("products",{name:"QA "+price,category:"Tea",price,stock:10,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea",...extra});
const order=(extra={})=>({customerName:"Ali Khan",phone:"03001234567",city:"Lahore",address:"Test street",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}],...extra});

test("LIVE-R005 R029 R038 R039 WEB-R008 012 013 018 authorized customer transitions",async()=>{
 const {admin,x,ok}=await staff(),s=await admin("settings"),a=path+"customer/",buyer=(key,b,uid)=>ok(x.buyer(a+key,b,uid));
 await admin("brand",{...s.brand,version:s.version,homepage:{...s.brand.homepage,customerAuth:{enabled:true,allowGuest:false}}},"PUT");
 const cart=order();const denial=await x.api(path+"orders","POST",cart);assert.equal(denial.code,409,JSON.stringify(denial).slice(0,80));
 await buyer("account");await buyer("account",{},"other");
 const addresses=[{label:"Home",city:"Lahore",phone:"+923001234567",customerName:"Ali",address:"街".repeat(600)},{label:"Work",city:"Karachi",phone:"03001234567",customerName:"Ali",address:"Street 3"}];
 for(const fields of addresses)await buyer("addresses",{...fields,operation:"save"});
 const rows=await buyer("addresses",{operation:"list"});assert.equal(rows.length,2);assert.equal(rows[0].address.length,600);
 for(const id of ["","expired"])assert.ok((await x.api(a+"addresses","POST",{...rows[0],operation:"save",city:"Changed",firebaseIdToken:id})).code>=400);
 assert.equal((await buyer("addresses",{operation:"list"}))[0].city,"Lahore");
 for(const [i,addr] of addresses.entries()){
 const body={...(i?order():cart),city:addr.city,address:addr.address};const o=await ok(x.buyer(path+"orders",body));assert.equal(o.total,700);
 }
 const history=await buyer("history");assert.equal(history.length,2);assert.deepEqual(history.map(x=>x.city).sort(),["Karachi","Lahore"]);assert.equal(history[0].items[0].unitPrice,500);assert.deepEqual(await buyer("history",{},"other"),[]);
 for(const email of [true,false]){await buyer("marketing",{operation:"save",email,sms:false,birthday:""});assert.equal((await buyer("marketing",{operation:"list"})).email,email)}
});
test("LIVE-R025 R031 coupon window and line calculation",async()=>{
 const {admin,x,ok}=await staff(),now=Date.now,base=Date.parse("2026-12-20T00:00:00+05:00");
 const marketing=async enabled=>admin("marketing",{version:(await admin("settings")).version,coupons:[{code:"SAVE10",enabled,kind:"Percent",value:10,minimum:0,starts:"2026-12-20",expires:"2026-12-20"}],popup:{enabled:false,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"}},"PUT");
 await marketing(true);
 const quote=async dt=>{Date.now=()=>base+dt;try{const r=await x.api(path+"coupon","POST",{items:order().items,code:"SAVE10"});console.log(dt,r);return r.data?.discount||0}finally{Date.now=now}};
 for(const dt of [-1,0,86399999,86400000])assert.equal(await quote(dt),dt>=0&&dt<86400000?50:0);
 await marketing(false);assert.equal(await quote(0),0);
 const digital=await add(admin,500,{productType:"digital"}),items=[...order().items,{productId:digital.id,quantity:1}];assert.ok((await x.api(path+"orders","POST",order({items,expectedTotal:1200}))).code>=400);
 const gift=await admin("gift-cards",{value:1200,requestId:crypto.randomUUID()});const result=await ok(x.api(path+"orders","POST",order({items,giftCardCode:gift.code,expectedTotal:0})));assert.equal(result.giftCardAmount,1200);assert.equal(result.shipping,200);assert.equal(result.tax,0)
});
test("LIVE-R001 R017 R018 two merchants same name, stale version and re-publish",async()=>{
 const {admin,x,ok}=await staff(),a=await admin("settings"),b=(await x.login("b")).data.token;
 const bs=await ok(x.api("/admin/settings","GET",undefined,b));const write=s=>({...s.brand,name:"Same store",version:s.version});
 await admin("brand",write(a),"PUT");await ok(x.api("/admin/brand","PUT",write(bs),b));
 const get=url=>ok(x.api(url.slice(0,-1),"GET"));const first=await get(path),second=await get(beta);assert.equal(first.brand.name,second.brand.name);assert.ok(first.products.length>second.products.length);
 await assert.rejects(admin("brand",{...write(a),name:"Conflict"},"PUT"));assert.equal((await get(path)).brand.name,"Same store");const updated=await admin("settings");await admin("brand",{...write(updated),browserTitle:"Next"},"PUT");assert.equal((await get(path)).brand.browserTitle,"Next");
});