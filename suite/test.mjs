import assert from "node:assert/strict";import {setup} from "../../cloudflare/canvasFixture.mjs";
import os from 'node:os';
const shard=Number(process.argv[2]),rep=shard%3+1,mode=Math.floor(shard/3),size=1000,now=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=console.log.bind(console);console.log=()=>{};
const emit=obj=>log("METRIC "+JSON.stringify({side:process.argv[3],shard,rep,size,...obj}));
emit({type:"runner",node:process.version,cpu:os.cpus()[0].model,cores:os.cpus().length,ram:os.totalmem(),arch:os.arch(),kernel:os.release(),sqlite:process.versions.sqlite,platform:os.platform()});
const startDate=new Date().toISOString()
const tag="Amber",n=1000;
const products=Array.from({length:n},(_,i)=>({id:i+1,version:1,name:tag+" Tea "+i,category:i%2?"Black":"Green",sku:tag+i,stock:100,weightKg:1,salePrice:500,price:500,published:true,variants:[],gallery:[],description:"Single estate tea",imageUrl:"https://example.com/tea.png"})),orders=products.map(p=>({id:p.id,requestId:crypto.randomUUID(),customerName:"Sample",phone:"03000000000",status:"Delivered",paymentMethod:"Cash on Delivery",total:500,subtotal:500,createdAt:startDate,items:[{productId:p.id,productName:p.name,quantity:1,unitPrice:500}]}))

import {checkout} from '../../checkout-service/engine.mjs'
const x=await setup({slug:"amber",plan:"Apex",storefrontPublished:true,products,orders},true)
const ids=['a','b','m3','m4','m5'],tokens=[]
for(let id of ids){let login=await x.login(id);assert.equal(login.code,200);tokens.push(login.data.token)}
const get=(i,path,body)=>x.api('/admin/'+path,body?'PUT':'GET',body,tokens[i])
const store='/stores/amber'
const order={customerName:'Sample Buyer',phone:'03000000000',address:'Sample Street 123',country:'PK',city:'Lahore',paymentMethod:x.a.config.payments.find(row=>row.kind==='cod'&&row.enabled).name,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}]}
order.expectedTotal=checkout(structuredClone(x.a),structuredClone(x.initial),structuredClone(order),null,true).total
const sign=i=>x.buyer('/auth/signup',{name:'Startup '+i,adminName:'Synthetic Owner',email:'new'+i+'@example.com',businessCountry:'PK'},'new'+i)

let cust=(await get(0,'customers')).data[0]
const st=(await get(2,'settings')).data,se=(await get(1,'settings')).data
for(let [id,fn] of Object.entries({catalog:()=>x.api(store),channel:()=>get(3,'marketplace-oauth'),studio:()=>get(2,'brand',{...st.brand,version:st.version,browserTitle:'Design test'}),seo:()=>get(1,'seo/store',{version:se.version,seo:{title:'Test shop'}}),crm:()=>get(0,'customers/contact',{id:cust.id,revision:cust.contactRevision,name:'Customer',phone:'03000000000',city:'Lahore'}),signup:()=>sign(1),order:()=>x.api(store+'/orders','POST',order),more:()=>x.api('/stores/qa-tenant-5')})){
try{let r=await fn();emit({type:id,code:r.code,detail:r.data?.message||Object.keys(r.data||{}).slice(0,8)})}catch(e){emit({type:id,error:e.message})}
}
