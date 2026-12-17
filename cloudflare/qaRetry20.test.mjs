import {staff} from "./qaStaffFixture.mjs";import test from "node:test";import assert from "node:assert/strict";
import {createServer,request} from "node:http";
async function faults(operation){
 let mode,calls=0;
 const server=createServer((req,res)=>setTimeout(async()=>{if(mode===0){req.socket.destroy();return}if(mode>=400){res.writeHead(mode);res.end();return}let z=await operation();calls++;if(mode===1){req.socket.destroy();return}res.end(JSON.stringify(z))},50));
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const post=()=>new Promise((resolve,reject)=>{const r=request({host:"127.0.0.1",port:server.address().port,method:"POST"},res=>{let raw="";res.on("data",v=>raw+=v);res.on("end",()=>resolve(raw?JSON.parse(raw):res.statusCode))});r.on("error",reject);r.end()});
 try{for(mode of [409,429,503])assert.equal(await post(),mode);mode=0;await assert.rejects(post());assert.equal(calls,0);mode=1;await assert.rejects(post());assert.equal(calls,1);mode=200;return await post()}finally{server.closeAllConnections();server.close()}
}
import {setup} from "./qa1113Fixture.mjs";
for(const n of [1,100,1000])test("E2E22 "+n+" products and orders",async()=>{
 const products=Array.from({length:n},(_,i)=>({id:i+1,version:1,name:"Tea "+i,category:"Tea",sku:"X"+i,stock:10,weightKg:1,salePrice:500,price:500,published:true,variants:[],gallery:[],description:"tea",imageUrl:""})),now=new Date().toISOString();
 const orders=products.map(p=>({id:p.id,requestId:crypto.randomUUID(),customerName:"Test",phone:"03000000000",status:"Delivered",paymentMethod:"Cash on Delivery",total:500,subtotal:500,createdAt:now,items:[{productId:p.id,productName:p.name,quantity:1,unitPrice:500}]}));
 const x=await setup({plan:"Apex",products,orders}),a=(await x.login("a")).data.token;
 const get=async path=>{let r=await x.api("/admin/"+path,"GET",undefined,a);assert.equal(r.code,200,JSON.stringify(r.data).slice(0,120));return r.data};
 const start=performance.now();
 for(const k of ["products","orders"]){let ids=[];for(let page=1;page<=Math.ceil(n/50);page++){const z=await get(k+"?page="+page+"&pageSize=50");const rows=z.rows||z.items||z[k]||z;assert.ok(rows.length<=50,JSON.stringify(Object.keys(z)).slice(0,110));ids.push(...rows.map(r=>r.id))}
 assert.equal(ids.length,n);assert.equal(new Set(ids).size,n)}
 const r=await faults(()=>get('financial-reports'));assert.equal(r.totals.orders,n);assert.equal(r.totals.netOrderValue,n*50000);console.log("READS",n,Math.round(performance.now()-start),"ms")
});
const views=["catalog","inventory","orders","customers","reports","finance","marketing"];
for(const v of views)test("Staff view "+v,async()=>{
 const {view,read,send,ok,p,o,x,member}=await staff();const z=await view(v);assert.equal((await read(v,"invalid")).code,401);
 assert.ok(!/costPrice|trackingCode|gatewayPayment|firebase|accessHash/.test(JSON.stringify(z)));
 if(z.rows){assert.equal((await read(v+"&page=0")).code,400);assert.equal((await view(v+"&page=99")).rows.length,0)}
 const r=z.rows?.[0];
 if(v==="catalog"){const action={action:"editProduct",id:r.id,version:r.version};assert.ok((await send({...action,changes:{costPrice:50}})).code>=400);const save={...action,changes:{name:"New tea"}};assert.deepEqual((await Promise.all([send(save),send(save)])).map(x=>x.code).sort(),[200,409]);assert.equal((await view(v)).rows[0].name,"New tea")}
 if(v==="inventory"){for(const stock of [-1,0.5,10000001,0,1,10,11,9999999,10000000]){let version=(await view("catalog")).rows[0].version;const result=await send({action:"stock",id:p.id,version,stock});assert.equal(result.code,Number.isSafeInteger(stock)&&stock>=0&&stock<=1e7?200:400)}assert.ok((await send({action:"transfer",id:p.id,version:(await view("catalog")).rows[0].version,from:"main",to:"absent",quantity:1})).code>=400)}
 if(v==="orders"){const cmd={action:"status",id:r.id,revision:r.revision};assert.equal((await send({...cmd,status:"Cancelled"})).code,403);assert.ok((await send({...cmd,action:"refund"})).code>=400);await ok(send({...cmd,status:"Confirmed"}));assert.equal((await view(v)).rows[0].status,"Confirmed")}
 if(v==="customers"){assert.ok(r);assert.ok(!r.address&&!r.email);assert.ok((await send({action:"editCustomer",id:r.id})).code>=400)}
 if(v==="reports")assert.equal(z.orders,1);
 if(v==="finance")assert.equal(z.gross,700);
 if(v==="marketing")assert.ok((await send({action:"saveCoupon"})).code>=400);
 assert.ok((await x.api("/admin/financial-reports","GET",undefined,member)).code>=400)
});
test("E2E17 role change and revocation",async()=>{
 const {role,roleId,staffId,member,read,x,ok}=await staff();await role({action:"SaveRole",roleId,name:"Team",permissions:["catalog.read"]});
 assert.equal((await read("catalog")).code,401);const token=(await ok(x.login("member"))).token;
 assert.equal((await read("catalog",token)).code,200);for(const v of views.slice(1))assert.equal((await read(v,token)).code,403);
 await role({action:"Revoke",staffId});assert.equal((await read("catalog",token)).code,401);assert.equal((await x.login("member")).code,401)
});
test("Staff support and security",async()=>{
 const {x,admin,ok,member}=await staff();for(const p of ["security","support"])await ok(x.api("/admin/"+p,"GET",undefined,member));assert.equal((await x.api("/admin/staff-access","GET",undefined,member)).code,403);
 const policy=(await admin("support")).policy;await admin("support",{...policy,enabled:true},"PUT");let id=crypto.randomUUID();
 await ok(x.api("/stores/qa02-alpha/support","POST",{operation:"create",id,messageId:crypto.randomUUID(),key:"a".repeat(64),name:"Buyer",email:"buyer@example.com",category:"Delivery",text:"Help please",subject:"Delivery issue"}));
 const reply=id=>x.api("/admin/support","POST",{operation:"reply",id,messageId:crypto.randomUUID(),text:"Staff reply",revision:1},member);const replay=await faults(()=>reply(id));assert.equal(replay.code,409);const security=await faults(()=>x.api("/admin/security","GET",undefined,member));assert.equal(security.code,200);assert.ok((await reply(crypto.randomUUID())).code>=400)
});
test("Staff POS sale and receipt replay",async()=>{
 const {x,admin,ok,member,p}=await staff(),cfg=(await admin("pos")).settings,registerId=crypto.randomUUID();
 await admin("pos",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id:registerId,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},"PUT");
 const call=b=>ok(x.api("/admin/pos","POST",{requestId:crypto.randomUUID(),...b},member));
 const shiftId=(await call({operation:"open",registerId,opening:1000})).id,items=[{productId:p.id,quantity:1}],q=await call({operation:"quote",shiftId,items,discount:0});
 const b={operation:"sale",shiftId,requestId:crypto.randomUUID(),items,discount:0,expectedTotal:q.total/100,quoteKey:q.quoteKey,policyRevision:q.policyRevision,tenders:[{method:"Cash",amount:q.total/100,received:q.total/100}],confirm:true};const sale=await faults(()=>call(b));assert.ok(sale.id);assert.equal((await call(b)).id,sale.id)
});