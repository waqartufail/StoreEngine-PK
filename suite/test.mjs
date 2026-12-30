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
const extra=[0,4,14][Math.floor(shard/3)]
const ids=['a','b','m3','m4','m5',...Array.from({length:extra},(_,i)=>"m"+(6+i))],tokens=[]
for(let id of ids){let login=await x.login(id);assert.equal(login.code,200);tokens.push(login.data.token)}
const get=(i,path,body)=>x.api('/admin/'+path,body?'PUT':'GET',body,tokens[i])
const store='/stores/amber'
const order={customerName:'Sample Buyer',phone:'03000000000',address:'Sample Street 123',country:'PK',city:'Lahore',paymentMethod:x.a.config.payments.find(row=>row.kind==='cod'&&row.enabled).name,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}]}
order.expectedTotal=checkout(structuredClone(x.a),structuredClone(x.initial),structuredClone(order),null,true).total
const sign=i=>x.buyer('/auth/signup',{name:'Startup '+i,adminName:'Synthetic Owner',email:'new'+i+'@example.com',businessCountry:'PK'},'new'+i)

let cust=(await get(0,'customers')).data[0],st=(await get(2,'settings')).data,se=(await get(1,'settings')).data
const duration=Number(process.argv[3]||20),shoppers=[4,14,34][Math.floor(shard/3)],hits={},bad={},placed=[],timers={}
const go=async (key,fn,verify)=>{
 let t=now();let r=await fn();let ms=now()-t
 if(r.code!==200){let msg=key+' '+r.code+' '+r.data.message;bad[msg]=(bad[msg]||0)+1;return}
 verify?.(r.data);(hits[key]??=[]).push(ms)
}
const edit=async i=>go('SEO',()=>get(1,'seo/store',{version:se.version,seo:{title:'Tea shop '+i}}),v=>se.version=v.version)
const studio=async i=>go('Studio',()=>get(2,'brand',{...st.brand,version:st.version,browserTitle:'New design '+i}),v=>st.version=v.version)
const crm=async i=>go('CRM',()=>get(0,'customers/contact',{id:cust.id,revision:cust.contactRevision,name:'Customer '+i,phone:'03000000000',city:'Lahore'}),v=>cust.contactRevision=v.contactRevision)
const channel=async i=>go('Channel',()=>get(3,'marketplaces',{channel:'ebay',environment:'sandbox',token:crypto.randomUUID()}),v=>assert.equal(v.configured,true))
const create=async i=>go('Signup',()=>sign(i),v=>assert.equal(v.planSelectionRequired,true))
const browse=async i=>go('Shop',()=>x.api(i%2?store:'/stores/qa-tenant-5'),v=>assert.equal(v.products.length,1000))
const buy=async (idx=0)=>go('Order',()=>x.api((idx?'/stores/qa-tenant-'+(idx+2):store)+'/orders','POST',{...order,requestId:crypto.randomUUID()}),v=>{assert.equal(v.total,order.expectedTotal);placed.push({idx,id:v.id})})
const list=async i=>go('Inventory',()=>get(4,'products?page=1&limit=50'),v=>assert.equal(v.items.length,50))
const buying=[1,2,4][Math.floor(shard/3)]
const begin=now()
async function lane(fn,delay,gap){await sleep(delay);for(let i=0;now()-begin<duration*1000;i++){await fn(i);await sleep(Math.min(gap,Math.max(0,duration*1000-(now()-begin))))}}
await Promise.all([lane(edit,20,2770),lane(studio,230,3110),lane(crm,470,3480),lane(channel,130,7300),lane(create,640,7700),lane(list,0,450),...Array.from({length:extra},(_,i)=>lane(()=>go("Inventory",()=>get(5+i,"products?page=1&limit=50"),v=>assert.equal(v.items.length,50)),90+i*19,880+i%3*115)),...Array.from({length:buying},(_,i)=>lane(()=>buy(i),330+i*225,2010+130*i)),...Array.from({length:shoppers-buying},(_,i)=>lane(browse,i*17,920+i%4*140))])
const elapsed=(now()-begin)/1000
for(let idx=0;idx<buying;idx++){
 const buys=placed.filter(o=>o.idx===idx)
 assert.equal(new Set(buys.map(o=>o.id)).size,buys.length)
 const id=idx?idx+1:0
 const prod=(await get(id,'products')).data.find(p=>p.id===1)
 assert.equal(prod.stock,100-buys.length)
 const totals=(await get(id,'financial-reports')).data.totals
 assert.equal(totals.orders,(idx?0:1000)+buys.length)
 assert.equal(totals.netOrderValue,(idx?0:50000000)+buys.length*order.expectedTotal*100)
}
assert.equal((await get(1,'products')).data.find(p=>p.id===1).stock,100)
const stats=Object.fromEntries(Object.entries(hits).map(([key,a])=>{a.sort((a,b)=>a-b);return [key,{n:a.length,p50:a[Math.ceil(a.length*.5)-1],p95:a[Math.ceil(a.length*.95)-1],max:a.at(-1)}]}))
emit({type:"market",stats,bad,buying,shoppers,merchants:6+extra,elapsed,orders:placed.length})
assert.equal(Object.keys(stats).length,8)
