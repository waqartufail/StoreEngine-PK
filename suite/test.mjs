import assert from "node:assert/strict";import {setup} from "../../cloudflare/canvasFixture.mjs";
import os from 'node:os';
const shard=Number(process.argv[2]),rep=shard%3+1,mode=Math.floor(shard/3),size=1000,now=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=console.log.bind(console);console.log=()=>{};
const emit=obj=>log("METRIC "+JSON.stringify({side:process.argv[3],shard,rep,size,...obj}));
emit({type:"runner",node:process.version,cpu:os.cpus()[0].model,cores:os.cpus().length,ram:os.totalmem(),arch:os.arch(),kernel:os.release(),sqlite:process.versions.sqlite,platform:os.platform()});
const startDate=new Date().toISOString()
async function seedShop(tag,n){
const products=Array.from({length:n},(_,i)=>({id:i+1,version:1,name:tag+" Tea "+i,category:i%2?"Black":"Green",sku:tag+i,stock:100,weightKg:1,salePrice:500,price:500,published:true,variants:[],gallery:[],description:"Single estate tea",imageUrl:"https://example.com/tea.png"})),orders=products.map(p=>({id:p.id,requestId:crypto.randomUUID(),customerName:"Sample",phone:"03000000000",status:"Delivered",paymentMethod:"Cash on Delivery",total:500,subtotal:500,createdAt:startDate,items:[{productId:p.id,productName:p.name,quantity:1,unitPrice:500}]}))
let x=await setup({slug:"perf-"+tag.toLowerCase(),plan:"Apex",products,orders}),login=await x.login("a");assert.equal(login.code,200);let token=login.data.token;return {tag,x,token,slug:x.a.slug,n}}
const shops=[await seedShop("Amber",size),await seedShop("Indigo",size)]
async function verify({x,token,n,tag}){
const req=async path=>{let r=await x.api('/admin/'+path,'GET',undefined,token);assert.equal(r.code,200);return r.data}
const f=await req('financial-reports');assert.equal(f.totals.orders,n);assert.equal(f.totals.netOrderValue,n*50000)
const list=await req('products');assert.equal(list.length,n);assert.ok(list.every(v=>v.name.startsWith(tag)&&v.stock===100))
}
for(let s of shops)await verify(s);
const round=v=>+v.toFixed(2)
function stats(vals){let a=vals.slice().sort((a,b)=>a-b),p=q=>round(a[Math.ceil(q*a.length)-1]);return {n:a.length,p50:p(.5),p95:p(.95),p99:a.length>=100?p(.99):null,max:p(1)}}

const soak=mode===5,clients=soak?5:[1,5,10][mode-6],rss=()=>round(process.memoryUsage().rss/1048576)
async function loadTest(kind,seconds){
 let conflicts={},retry={},begin=now(),times=[],errors={},peak=rss(),initial=peak,statement0=globalThis.statements,calls=0
 async function client(j){let k=0;do{
 let s=shops[(j+k)%2],write=kind==="write"||kind==="steady"&&k%10===0;
 let name=s.tag+" "+j+" "+k,st=now()
 let r=await s.x.api(write?"/admin/profile":"/admin/products?page=1&pageSize=50",write?"PUT":"GET",write?{name}:undefined,s.token)
 let dt=now()-st;calls++;if(r.code!==200){errors[r.code]=(errors[r.code]||0)+1;if(r.code!==409)throw Error("Unexpected status "+r.code);let key=(write?"PUT ":"GET ")+r.data.message;conflicts[key]=(conflicts[key]||0)+1;if(!write){let rr=await s.x.api("/admin/products?page=1&pageSize=50","GET",undefined,s.token);retry[rr.code]=(retry[rr.code]||0)+1;if(rr.code===200)assert.ok(rr.data.items.every(v=>v.name.startsWith(s.tag)));else assert.equal(rr.code,409)}}
 else{if(write)assert.equal(r.data.name,name);else{let a=r.data.rows||r.data.items||r.data.products||r.data;assert.equal(a.length,Math.min(size,50));assert.ok(a.every(v=>v.name.startsWith(s.tag)))}times.push(dt)}
 peak=Math.max(peak,rss());k++;await sleep(5)
 }while(now()-begin<seconds*1000)}
 await Promise.all(Array.from({length:clients},(_,j)=>client(j)))
 let duration=(now()-begin)/1000;const statements=globalThis.statements-statement0
 for(let s of shops)await verify(s)
 await sleep(1500);global.gc?.();await sleep(500)
 emit({conflicts,retry,type:kind,clients,seconds:round(duration),calls,errors,statements,rate:round(calls/duration),initial,peak,after:rss(),...stats(times)})
}
if(soak)await loadTest("steady",60);else{await loadTest("read",120);await loadTest("write",120)}
