import {staff} from "./qaStaffFixture.mjs";
import assert from "node:assert/strict";
import test from "node:test";
const path="/stores/qa02-alpha/",beta="/stores/qa02-beta/";
const add=(admin,price,extra={})=>admin("products",{name:"QA "+price,category:"Tea",price,stock:10,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea",...extra});
const order=(extra={})=>({customerName:"Ali Khan",phone:"03001234567",city:"Lahore",address:"Test street",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}],...extra});
test("LIVE-R032 T06 T07 partial, exact, over and concurrent last balance",async()=>{
 const {admin,x,ok}=await staff();
 for(const value of [699,700,900]){
 const gift=await admin("gift-cards",{value,requestId:crypto.randomUUID()});
 const buy=()=>x.api(path+"orders","POST",order({expectedTotal:0,giftCardCode:gift.code}));
 const responses=await Promise.all([buy(),buy()]);console.log(value,responses.map(x=>[x.code,x.data?.message]));
 const valid=responses.filter(r=>r.code<300);assert.equal(valid.length,value<700?0:1);
 if(valid.length)assert.equal(valid[0].data.giftCardAmount,700);
 assert.ok(responses.some(r=>r.code===409));
 }});
test("LIVE-R019 R025 R031 R032 T03 pricing minimum and rounding",async()=>{
 const {admin,x,ok}=await staff();
 await admin("marketing",{version:(await admin("settings")).version,coupons:[{code:"SAVE10",enabled:true,kind:"Percent",value:10,minimum:100,expires:""}],popup:{enabled:true,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"SAVE10",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"}},"PUT");
 for(const price of [0.01,99.99,100,100.01,100.05]){
 const item=await add(admin,price);const q=await x.api(path+"coupon","POST",{code:"SAVE10",items:[{productId:item.id,quantity:1}]});
 console.log(price,q);if(price<100)assert.ok(q.code>=400||!q.data?.discount);else assert.equal(q.data.discount,Math.round(price*100/10)/100)}
 const promo=await add(admin,1000,{promoKind:"Percent",promoLabel:"Sale",promoValue:20});assert.equal(promo.salePrice,800);
 await assert.rejects(add(admin,0));
});
test("LIVE-R005 R022 WEB-R006 wishlist identity expiry replay and tenant boundary",async()=>{
 const {admin,x,ok}=await staff(),a=path+"customer/",b=beta+"customer/";
 const wish=(operation,id=1,uid="buyer",base=a)=>x.buyer(base+"wishlist",{operation,id},uid);
 await ok(x.buyer(a+"account"));await ok(x.buyer(a+"account",{},"second"));await ok(x.buyer(b+"account"));
 for(const id of [-1,0,1.5,12345,"1",null])assert.ok((await wish("add",id)).code>=400);
 for(let i=0;i<2;i++)assert.deepEqual((await ok(wish("add"))).ids,[1]);
 assert.deepEqual((await ok(wish("list"))).ids,[1]);
 assert.deepEqual((await ok(wish("list",1,"second"))).ids,[]);
 assert.deepEqual((await ok(wish("list",1,"buyer",b))).ids,[]);
 assert.ok((await x.api(a+"wishlist","POST",{operation:"list",firebaseIdToken:"expired"})).code>=400);
 assert.deepEqual((await ok(wish("remove"))).ids,[]);
});
test("WEB-R018 newsletter consent, exact length, idempotency and tenant isolation",async()=>{
 const {admin,x,ok}=await staff(),s=await admin("settings");
 await admin("brand",{...s.brand,version:s.version,homepage:{...s.brand.homepage,advancedStore:{footer:{enabled:true,newsletter:true}}}},"PUT");
 const send=(email,consent=true,base=path)=>x.api(base+"newsletter","POST",{plain:true,email,consent});
 for(const email of ["","bad","a".repeat(250)+"@a.co"])assert.ok((await send(email)).code>=400);
 assert.ok((await send("qa@example.com",false)).code>=400);
 for(const email of ["a".repeat(249)+"@a.co","qa@example.com","qa@example.com"])assert.ok((await ok(send(email))).subscribed);
 assert.ok((await send("qa@example.com",true,beta)).code>=400);
});
test("LIVE-R026 R028 R029 R030 WEB-R004 R008 R009 stale checkout retry and validation",async()=>{
 const {x,ok,admin}=await staff(),send=b=>x.api(path+"orders","POST",b);
 for(const extra of [{phone:"!"},{address:"   "},{address:"A".repeat(2000)},{country:"ZZ"},{expectedTotal:500},{items:[{productId:1,quantity:11}]}])assert.ok((await send(order(extra))).code>=400,JSON.stringify(extra).slice(0,30));
 const b=order({address:"گلی نمبر ۱ لاہور",phone:"+923001234567"}),one=await ok(send(b));assert.equal((await ok(send(b))).id,one.id);
 const old=order();await admin("storefront-visibility",{version:(await admin("settings")).version,published:false},"PUT");
 for(let n=0;n<2;n++)assert.ok((await send(old)).code>=400);
 assert.equal((await admin("financial-reports")).totals.orders,2);
});