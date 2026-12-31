import assert from "node:assert/strict";import {setup} from "../../cloudflare/canvasFixture.mjs";
import os from 'node:os';
const shard=Number(process.argv[2]),rep=shard%3+1,mode=Math.floor(shard/3),size=50,now=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=console.log.bind(console);console.log=()=>{};
const emit=obj=>log("METRIC "+JSON.stringify({side:process.argv[3],shard,rep,size,...obj}));
emit({type:"runner",node:process.version,cpu:os.cpus()[0].model,cores:os.cpus().length,ram:os.totalmem(),arch:os.arch(),kernel:os.release(),sqlite:process.versions.sqlite,platform:os.platform()});
const startDate=new Date().toISOString()
const tag="Amber",n=50;
const products=Array.from({length:n},(_,i)=>({id:i+1,version:1,name:tag+" Tea "+i,category:i%2?"Black":"Green",sku:tag+i,stock:100,weightKg:1,salePrice:500,price:500,published:true,variants:[],gallery:[],description:"Single estate tea",imageUrl:"https://example.com/tea.png"})),orders=Array.from({length:100},(_,i)=>({...products[i%50],id:i+1})).map(p=>({id:p.id,requestId:crypto.randomUUID(),customerName:"Sample",phone:"03000000000",status:"Delivered",paymentMethod:"Cash on Delivery",total:500,subtotal:500,createdAt:startDate,items:[{productId:p.id,productName:p.name,quantity:1,unitPrice:500}]}))

import {checkout} from '../../checkout-service/engine.mjs'
const clients=[100,500,1000,200,2000][mode],shoppers=clients/2
globalThis.merchants=shoppers
const x=await setup({slug:"amber",plan:"Apex",storefrontPublished:true,products,orders},false)
const tokens=[]
for(let j=0;j<shoppers;j++){const shop=globalThis.tenants[Math.min(5,j)]
 const token=crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
 const digest=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex')
 await x.db.prepare("INSERT INTO auth_sessions(token_hash,role,store_id,session_version,expires_at) VALUES(?,?,?,?,?)").bind(digest,"admin",shop.id,shop.sessionVersion,Date.now()+3600000).run()
 tokens.push(token)
}
const get=(i,path,body)=>x.api('/admin/'+path,body?'PUT':'GET',body,tokens[i])
const store='/stores/amber'
const order={customerName:'Sample Buyer',phone:'03000000000',address:'Sample Street 123',country:'PK',city:'Lahore',paymentMethod:x.a.config.payments.find(row=>row.kind==='cod'&&row.enabled).name,requestId:crypto.randomUUID(),items:[{productId:1,quantity:1}]}
order.expectedTotal=checkout(structuredClone(x.a),structuredClone(x.initial),structuredClone(order),null,true).total
const sign=i=>x.buyer('/auth/signup',{name:'Startup '+i,adminName:'Synthetic Owner',email:'new'+i+'@example.com',businessCountry:'PK'},'new'+i)

let cust=(await get(0,'customers')).data[0],st=(await get(2,'settings')).data,se=(await get(1,'settings')).data
const duration=Number(process.argv[4]||65),hits={},bad={},placed=[],timers={}
let active=0,peak=0,rss=0,cumulative=0;const go=async (key,fn,verify)=>{
 peak=Math.max(++active,peak);let t=now();let r=await fn();let ms=now()-t;cumulative+=ms;active--;rss=Math.max(rss,process.memoryUsage().rss)
 if(r.code!==200){let msg=key+' '+r.code+' '+r.data.message;bad[msg]=(bad[msg]||0)+1;return}
 verify?.(r.data);(hits[key]??=[]).push(ms)
}
const edit=async i=>go('SEO',()=>get(1,'seo/store',{version:se.version,seo:{title:'Tea shop '+i}}),v=>se.version=v.version)
const studio=async i=>go('Studio',()=>get(2,'brand',{...st.brand,version:st.version,browserTitle:'New design '+i,homepage:{...st.brand.homepage,layout:JSON.stringify({blocks:{'block-promo':{title:'Campaign '+i,text:'Seasonal collection',layout:i%2?'horizontal':'vertical'}}})}}),v=>st.version=v.version)
const crm=async i=>go('CRM',()=>get(0,'customers/contact',{id:cust.id,revision:cust.contactRevision,name:'Customer '+i,phone:'03000000000',city:'Lahore'}),v=>cust.contactRevision=v.contactRevision)
const channel=async i=>go('Channel',()=>get(3,'marketplaces',{channel:'ebay',environment:'sandbox',token:crypto.randomUUID()}),v=>assert.equal(v.configured,true))
const create=async i=>go('Signup',()=>sign(i),v=>assert.equal(v.planSelectionRequired,true))
const browse=async id=>go('Shop',()=>x.api('/stores/qa-tenant-'+id),v=>{assert.equal(v.products.length,50);assert.ok(v.products.some(p=>p.name==="Tenant "+id))})
const buy=async (idx=0)=>go('Order',()=>x.api((idx?'/stores/qa-tenant-'+(idx+2):store)+'/orders','POST',{...order,requestId:crypto.randomUUID()}),v=>{assert.equal(v.total,order.expectedTotal);placed.push({idx,id:v.id})})
const list=async id=>go('Inventory',()=>get(id-1,'products?page=1&limit=50'),v=>{assert.equal(v.items.length,50);assert.ok(v.items.some(p=>p.name==="Tenant 6"))})
const buying=2
const admin=["settings","plans","subscription-payments","subscription-renewal","workspace-help","package-access","certification-status","manual-progress","profile","ai-center","app-marketplace-subscriptions","app-marketplace","developer-center","webhooks","public-api","mobile-app","wholesale","pos","platform-support","support","fraud","staff-access","regional-custom-domains","security","audit","launch-studio","channel-requests","google-catalog-sync","meta-checkout","meta-catalog-sync","ebay-stock-sync","supplier-api","supplier-procurement","courier-fulfillment","daraz-writes","channel-price-policy","channel-listing-create","ebay-sandbox-writes","ebay-payout-reconciliation","billing-integration","bank-integration","daraz-payouts","channel-finance-sync","tiktok-writes","marketplace-replenishment","channel-reservations","channel-stock-ledger","other-order-sync","amazon-writes","amazon-order-sync","amazon-finance","account-payouts","amazon-orders","marketplace-operations-review","channel-orders","channel-reconciliation","marketplace-oauth","marketplace-read","google-merchant","marketplaces","payout-providers","affiliates","growth","marketing-providers","marketing-automation","design-schedule","search-console","design-recovery","retention-report","custom-reports","acquisition-recovery","advertising-spend","performance-reports","financial-reports","search-analytics","payment-gateway-catalog","payment-providers","payment-gateway","region","payment-reconciliation","sandbox-payments","payment-history","custom-domains","templates","market-rules","market-commerce","overview","traffic","subscribers","campaign-report","warehouses","products","customers","abandoned","gift-cards","draft-orders","orders","orders?page=1&limit=50","customers?page=1&limit=50"],owner=["access","activity-history","presence","package-features","ai-provider","app-marketplace-subscriptions","app-marketplace-live-payouts","app-marketplace-payouts","app-marketplace","platform-support","tenant-maintenance","sql-archives","backups","security-policy","security","audit-access","audit","system-health","profile","executive-directory","executives","channel-requests","regional-custom-domains","global-markets","payment-providers","payment-methods","subscription-renewal","payment-gateway","payment-history","google","plans","fees","custom-domains","templates","stores"]
const buyers=["history","addresses","payments","wishlist","marketing","rewards"]
const acct=await x.buyer(store+'/customer/account',{},'demo')
assert.equal(acct.code,200)
const mods=[...admin.map((path,i)=>[i=>go("Admin/"+path,()=>get(5+admin.indexOf(path),path)),6200]),...owner.map(path=>[()=>go("Owner/"+path,()=>x.api('/owner/'+path,'GET',undefined,x.executive)),9200])]
const shoppersExtra=[...buyers.map(k=>[()=>go('Buyer/'+k,()=>x.buyer(store+'/customer/'+k,{operation:'list'},'demo')),6500]),...[['Store/SEO','seo'],['Store/Revision','revision']].map(([key,path])=>[()=>go(key,()=>x.api(store+'/'+path)),4000]),[()=>go("Buyer/Support",()=>x.buyer(store+'/support',{operation:'list'},'demo')),8000],[()=>go("Public/Markets",()=>x.api('/registration-markets')),4000],[()=>go("Public/Directory",()=>x.api('/directory')),4000]]
const begin=now()
async function lane(fn,delay,gap){if(delay)await sleep(delay);for(let i=0;now()-begin<duration*1000;i++){await fn(i);await sleep(Math.min(gap,Math.max(0,duration*1000-(now()-begin))))}}
await Promise.all([lane(edit,0,2770),lane(studio,0,3110),lane(crm,0,3480),lane(channel,0,7300),lane(create,0,7700),...mods.map(([fn,gap])=>lane(fn,0,gap)),...shoppersExtra.map(([fn,gap])=>lane(fn,0,gap)),...Array.from({length:shoppers-5-mods.length},(_,i)=>lane(()=>list(i+6+mods.length),0,1800+i%4*120)),...Array.from({length:buying},(_,i)=>lane(()=>buy(i),0,2010+130*i)),...Array.from({length:shoppers-buying-shoppersExtra.length},(_,i)=>lane(()=>browse(3+i%4),0,1600+i%4*140))])
const elapsed=(now()-begin)/1000
for(let idx=0;idx<buying;idx++){
 const buys=placed.filter(o=>o.idx===idx)
 assert.equal(new Set(buys.map(o=>o.id)).size,buys.length)
 const id=idx?idx+1:0
 const prod=(await get(id,'products')).data.find(p=>p.id===1)
 assert.equal(prod.stock,100-buys.length)
 const totals=(await get(id,'financial-reports')).data.totals
 assert.equal(totals.orders,(idx?0:100)+buys.length)
 assert.equal(totals.netOrderValue,(idx?0:5000000)+buys.length*order.expectedTotal*100)
}
assert.equal((await get(1,'products')).data.find(p=>p.id===1).stock,100)
const savedBrand=(await get(2,'settings')).data.brand
assert.ok(savedBrand.browserTitle.startsWith('New design '))
assert.equal(JSON.parse(savedBrand.homepage.layout).blocks['block-promo'].title,savedBrand.browserTitle.replace('New design ','Campaign '))
const stats=Object.fromEntries(Object.entries(hits).map(([key,a])=>{a.sort((a,b)=>a-b);return [key,{n:a.length,p50:a[Math.ceil(a.length*.5)-1],p95:a[Math.ceil(a.length*.95)-1],p99:a[Math.ceil(a.length*.99)-1],max:a.at(-1)}]}))
emit({type:"market",stats,bad,meanActive:cumulative/(elapsed*1000),buying,shoppers,merchants:shoppers,peak,rss,clients,elapsed,orders:placed.length})
assert.equal(peak,clients)
