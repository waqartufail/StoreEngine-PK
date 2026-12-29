import {staff} from "./qaStaffFixture.mjs";
import assert from "node:assert/strict";
import test from "node:test";
const path="/stores/qa02-alpha/",beta="/stores/qa02-beta/";
const add=(admin,price,extra={})=>admin("products",{name:"QA "+price,category:"Tea",price,stock:10,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea",...extra});
const order=(extra={})=>({customerName:"Ali Khan",phone:"03001234567",city:"Lahore",address:"Test street",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}],...extra});

test("LIVE-R023 T02 R015 T04 T05 save variant photo and flip video, reject invalid media",async()=>{
const {x,admin,ok}=await staff(),imageUrl="https://images.example/tea.png",cardVideo="https://images.example/tea.webm",variants=[{id:"green",sku:"TG",label:"Green",stock:10,imageUrl}];
for(const url of ["javascript:void(0)","http://example.org/f","https://user@example.org/a","https://example.org/file.exe"])await assert.rejects(add(admin,300,{cardVideo:url}));
await assert.rejects(add(admin,300,{variants:[{...variants[0],imageUrl:"javascript:void(0)"}]}));
const product=await add(admin,300,{cardVideo,variants});const item=(await ok(x.api(path.slice(0,-1),"GET"))).products.find(p=>p.id===product.id);assert.equal(item.variants[0].imageUrl,imageUrl);assert.equal(item.cardVideo,cardVideo);
});
test("LIVE-R030 T06 R031 T02 T04 T06 stale shipping and post-discount tax",async()=>{
const {x,admin,ok}=await staff(),rule={country:"PK",name:"Pakistan",enabled:true,pickup:true,pickupAddress:"Lahore",shippingEnabled:true,freeShipping:false,base:200,extraKg:10,freeMinimum:0,includedKg:1,taxRate:10,taxShipping:false};
await admin("market-rules",rule,"PUT");
const {convertedEstimate,marketTotals}=await import("../checkout-service/marketRules.mjs");
assert.equal(convertedEstimate({...rule,displayCurrency:"AED",exchangeRate:null},700),null);
assert.equal(marketTotals([rule],"PK","delivery",true,1000,45005,0).tax,4501);
await admin("marketing",{version:(await admin("settings")).version,coupons:[{code:"SAVE10",enabled:true,kind:"Percent",value:10,minimum:100,expires:""}],popup:{enabled:false,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"}},"PUT");
const send=()=>x.api(path+"orders","POST",order({couponCode:"SAVE10",expectedTotal:695}));const o=await ok(send());assert.equal(o.tax,45);assert.equal(o.total,695);
await admin("market-rules",{...rule,shippingEnabled:false},"PUT");assert.equal((await send()).code,409);
});
import {setup} from "./qa1113Fixture.mjs";
import {cleanCanvasShelf} from "../checkout-service/buildzyCanvas.mjs";
test("LIVE-R009 delivered units only, deterministic ties, opt-in public rank and tenant scope",async()=>{
 const products=[1,2,3,4].map(id=>({id,name:"Tea "+id,category:"Tea",sku:"T"+id,stock:2,weightKg:1,salePrice:500,price:500,published:true,variants:[],gallery:[],description:"tea",imageUrl:""}));
 const rows=[[1,2],[2,3],[3,2],[4,10,{status:"Cancelled"}],[4,7,{gatewayPayment:{environment:"sandbox"}}],[4,4,{refunds:[{amount:500}]}]];
 const orders=rows.map(([productId,quantity,extra],i)=>({id:i+1,requestId:crypto.randomUUID(),createdAt:new Date().toISOString(),status:"Delivered",items:[{productId,quantity,unitPrice:500}],total:quantity*500,...extra}));
 const x=await setup({plan:"Apex",products,orders}),owner=(await x.login("a")).data.token;
 const get=async base=>(await x.api(base.slice(0,-1),"GET")).data.products;
 assert.ok((await get(path)).every(p=>!p.bestSellerRank));
 const s=(await x.api("/admin/settings","GET",undefined,owner)).data;
 const shelf=cleanCanvasShelf({source:"bestSellers"});assert.equal(shelf.source,"bestSellers");
 const layout=JSON.stringify({canvas:{version:1,pages:{home:{blocks:[{id:"control-selling",type:"shelf",shelf}]}}}});
 const save=await x.api("/admin/brand","PUT",{...s.brand,version:s.version,homepage:{...s.brand.homepage,layout}},owner);assert.equal(save.code,200,save.data?.message);
 const publicRows=await get(path);assert.deepEqual(publicRows.sort((a,b)=>a.id-b.id).map(p=>p.bestSellerRank),[2,1,3,undefined]);assert.ok((await get(beta)).every(p=>!p.bestSellerRank));
});