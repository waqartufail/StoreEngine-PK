import test from "node:test";import assert from "node:assert/strict";import {setup} from "./qa1113Fixture.mjs";
for(const n of [1,100,1000])test("E2E22 "+n+" products and orders",async()=>{
 const products=Array.from({length:n},(_,i)=>({id:i+1,version:1,name:"Tea "+i,category:"Tea",sku:"X"+i,stock:10,weightKg:1,salePrice:500,price:500,published:true,variants:[],gallery:[],description:"tea",imageUrl:""})),now=new Date().toISOString();
 const orders=products.map(p=>({id:p.id,requestId:crypto.randomUUID(),customerName:"Test",phone:"03000000000",status:"Delivered",paymentMethod:"Cash on Delivery",total:500,subtotal:500,createdAt:now,items:[{productId:p.id,productName:p.name,quantity:1,unitPrice:500}]}));
 const x=await setup({plan:"Apex",products,orders}),a=(await x.login("a")).data.token;
 const get=async path=>{let r=await x.api("/admin/"+path,"GET",undefined,a);assert.equal(r.code,200,JSON.stringify(r.data).slice(0,120));return r.data};
 const start=performance.now();
 for(const k of ["products","orders"]){let ids=[];for(let page=1;page<=Math.ceil(n/50);page++){const z=await get(k+"?page="+page+"&pageSize=50");const rows=z.rows||z.items||z[k]||z;assert.ok(rows.length<=50,JSON.stringify(Object.keys(z)).slice(0,110));ids.push(...rows.map(r=>r.id))}
 assert.equal(ids.length,n);assert.equal(new Set(ids).size,n)}
 const r=await get("financial-reports");assert.equal(r.totals.orders,n);assert.equal(r.totals.netOrderValue,n*50000);console.log("READS",n,Math.round(performance.now()-start),"ms")
});