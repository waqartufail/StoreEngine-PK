import assert from "node:assert/strict";import {setup} from "../../cloudflare/canvasFixture.mjs";
import os from 'node:os';
const shard=Number(process.argv[2]),rep=shard%3+1,mode=Math.floor(shard/3),size=10,now=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=console.log.bind(console);console.log=()=>{};
const emit=obj=>log("METRIC "+JSON.stringify({side:process.argv[3],shard,rep,size,...obj}));
emit({type:"runner",node:process.version,cpu:os.cpus()[0].model,cores:os.cpus().length,ram:os.totalmem(),arch:os.arch(),kernel:os.release(),sqlite:process.versions.sqlite,platform:os.platform()});
const startDate=new Date().toISOString()
const tag="Amber",n=10;
const products=Array.from({length:n},(_,i)=>({id:i+1,version:1,name:tag+" Tea "+i,category:i%2?"Black":"Green",sku:tag+i,stock:100000,weightKg:1,salePrice:500,price:500,published:true,variants:[],gallery:[],description:"Single estate tea",imageUrl:"https://example.com/tea.png"})),orders=Array.from({length:5},(_,i)=>({...products[i%10],id:i+1})).map(p=>({id:p.id,requestId:crypto.randomUUID(),customerName:"Sample",phone:"03000000000",status:"Delivered",paymentMethod:"Cash on Delivery",total:500,subtotal:500,createdAt:startDate,items:[{productId:p.id,productName:p.name,quantity:1,unitPrice:500}]}))

import {checkout} from '../../checkout-service/engine.mjs'
const part=process.argv[3]==="P",shoppers=110
const x=await setup({slug:"amber",plan:"Apex",storefrontPublished:true,products,orders},part)
import {paceRequests} from '../local/requestPacing.mjs';
let delayed=0,waiting=0,maxWait=0
const queue=paceRequests((path,method,work)=>work(),()=>null,Date.now,async ms=>{delayed++;waiting+=ms;maxWait=Math.max(maxWait,ms);await sleep(ms)})
for(const name of ['api','buyer']){
 const fn=x[name]
 x[name]=(path,...args)=>queue(path,name==='buyer'?'POST':args[0]||'GET',()=>fn(path,...args))
}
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

const hits={},bad={},placed={},map={"Public/Markets":"Shopping & checkout","Public/Directory":"Shopping & checkout","Store/SEO":"SEO & discovery","Store/Revision":"Shopping & checkout","Shop":"Shopping & checkout","Signup":"Account, team & access","Buyer/history":"Buyer accounts","Buyer/addresses":"Buyer accounts","Buyer/payments":"Buyer accounts","Buyer/wishlist":"Buyer accounts","Buyer/marketing":"Buyer accounts","Buyer/Support":"Buyer accounts","Buyer/rewards":"Buyer accounts","Order":"Shopping & checkout","SEO":"SEO & discovery","Studio":"Studio & themes","CRM":"CRM & support","Admin/settings":"Account, team & access","Admin/plans":"Plans & subscriptions","Admin/subscription-payments":"Plans & subscriptions","Admin/subscription-renewal":"Plans & subscriptions","Admin/workspace-help":"CRM & support","Admin/package-access":"Account, team & access","Admin/certification-status":"Account, team & access","Admin/manual-progress":"Account, team & access","Admin/profile":"Account, team & access","Admin/ai-center":"Developer tools & apps","Admin/app-marketplace-subscriptions":"Developer tools & apps","Admin/app-marketplace":"Developer tools & apps","Admin/developer-center":"Developer tools & apps","Admin/webhooks":"Developer tools & apps","Admin/public-api":"Developer tools & apps","Admin/mobile-app":"Domains & mobile","Admin/wholesale":"Orders, POS & wholesale","Admin/pos":"Orders, POS & wholesale","Admin/platform-support":"CRM & support","Admin/support":"CRM & support","Admin/fraud":"Orders, POS & wholesale","Admin/staff-access":"Account, team & access","Admin/regional-custom-domains":"Domains & mobile","Admin/security":"Account, team & access","Admin/audit":"Account, team & access","Admin/launch-studio":"Studio & themes","Admin/channel-requests":"Channels & integrations","Admin/google-catalog-sync":"Channels & integrations","Admin/meta-checkout":"Channels & integrations","Admin/meta-catalog-sync":"Channels & integrations","Admin/ebay-stock-sync":"Channels & integrations","Admin/supplier-api":"Inventory & suppliers","Admin/supplier-procurement":"Inventory & suppliers","Admin/courier-fulfillment":"Delivery & regions","Admin/daraz-writes":"Channels & integrations","Admin/channel-price-policy":"Channels & integrations","Admin/channel-listing-create":"Channels & integrations","Admin/ebay-sandbox-writes":"Channels & integrations","Admin/ebay-payout-reconciliation":"Channels & integrations","Admin/billing-integration":"Payments & payouts","Admin/bank-integration":"Payments & payouts","Admin/daraz-payouts":"Channels & integrations","Admin/channel-finance-sync":"Channels & integrations","Admin/tiktok-writes":"Channels & integrations","Admin/marketplace-replenishment":"Channels & integrations","Admin/channel-reservations":"Channels & integrations","Admin/channel-stock-ledger":"Channels & integrations","Admin/other-order-sync":"Channels & integrations","Admin/amazon-writes":"Channels & integrations","Admin/amazon-order-sync":"Channels & integrations","Admin/amazon-finance":"Channels & integrations","Admin/account-payouts":"Payments & payouts","Admin/amazon-orders":"Channels & integrations","Admin/marketplace-operations-review":"Channels & integrations","Admin/channel-orders":"Channels & integrations","Admin/channel-reconciliation":"Channels & integrations","Admin/marketplace-oauth":"Channels & integrations","Admin/marketplace-read":"Channels & integrations","Admin/google-merchant":"Channels & integrations","Admin/marketplaces":"Channels & integrations","Admin/payout-providers":"Payments & payouts","Admin/affiliates":"Marketing & loyalty","Admin/growth":"Marketing & loyalty","Admin/marketing-providers":"Marketing & loyalty","Admin/marketing-automation":"Marketing & loyalty","Admin/design-schedule":"Studio & themes","Admin/search-console":"SEO & discovery","Admin/design-recovery":"Studio & themes","Admin/retention-report":"Analytics & reports","Admin/custom-reports":"Analytics & reports","Admin/acquisition-recovery":"Analytics & reports","Admin/advertising-spend":"Analytics & reports","Admin/performance-reports":"Analytics & reports","Admin/financial-reports":"Analytics & reports","Admin/search-analytics":"SEO & discovery","Admin/payment-gateway-catalog":"Payments & payouts","Admin/payment-providers":"Payments & payouts","Admin/payment-gateway":"Payments & payouts","Admin/region":"Delivery & regions","Admin/payment-reconciliation":"Payments & payouts","Admin/sandbox-payments":"Payments & payouts","Admin/payment-history":"Payments & payouts","Admin/custom-domains":"Domains & mobile","Admin/templates":"Studio & themes","Admin/market-rules":"Delivery & regions","Admin/market-commerce":"Delivery & regions","Admin/overview":"Analytics & reports","Admin/traffic":"Analytics & reports","Admin/subscribers":"Marketing & loyalty","Admin/campaign-report":"Marketing & loyalty","Admin/warehouses":"Inventory & suppliers","Admin/products":"Inventory & suppliers","Admin/abandoned":"Marketing & loyalty","Admin/customers":"CRM & support","Admin/gift-cards":"Marketing & loyalty","Admin/draft-orders":"Orders, POS & wholesale","Admin/orders":"Orders, POS & wholesale","Owner/system-health":"Executive · stores & operations","Owner/plans":"Executive · plans & payments","Owner/stores":"Executive · stores & operations","Owner/access":"Executive · access & audit","Owner/activity-history":"Executive · access & audit","Owner/package-features":"Executive · access & audit","Owner/ai-provider":"Executive · stores & operations","Owner/app-marketplace-subscriptions":"Executive · plans & payments","Owner/app-marketplace-live-payouts":"Executive · plans & payments","Owner/app-marketplace-payouts":"Executive · plans & payments","Owner/app-marketplace":"Executive · plans & payments","Owner/platform-support":"Executive · stores & operations","Owner/tenant-maintenance":"Executive · stores & operations","Owner/sql-archives":"Executive · stores & operations","Owner/backups":"Executive · stores & operations","Owner/security-policy":"Executive · access & audit","Owner/security":"Executive · access & audit","Owner/audit-access":"Executive · access & audit","Owner/audit":"Executive · access & audit","Owner/profile":"Executive · access & audit","Owner/executive-directory":"Executive · access & audit","Owner/executives":"Executive · access & audit","Owner/channel-requests":"Executive · stores & operations","Owner/regional-custom-domains":"Executive · stores & operations","Owner/global-markets":"Executive · stores & operations","Owner/payment-providers":"Executive · plans & payments","Owner/payment-methods":"Executive · plans & payments","Owner/subscription-renewal":"Executive · plans & payments","Owner/payment-gateway":"Executive · plans & payments","Owner/payment-history":"Executive · plans & payments","Owner/google":"Executive · stores & operations","Owner/fees":"Executive · plans & payments","Owner/custom-domains":"Executive · stores & operations","Owner/templates":"Executive · stores & operations","Admin/orders?page=1&limit=50":"Orders, POS & wholesale","Admin/customers?page=1&limit=50":"CRM & support","Inventory":"Inventory & suppliers","Owner/presence":"Executive · access & audit","Channel":"Channels & integrations"},waves=[]
let active=0,peak=0,rss=0,cumulative=0,total=0
let epoch,timeline,lastActive
function mark(force=false){const at=Math.floor((now()-epoch)/20)*20;if(force||at!==lastActive){timeline.push([at,active]);lastActive=at}}
const go=async(key,fn,verify)=>{
 const t=now();mark();peak=Math.max(++active,peak);total++
 try{
 const r=await fn()
 if(r.code!==200){const e=key+" "+r.code;if(!bad[e])log('REJECT',e,String(r.data?.message||'').slice(0,90));bad[e]=(bad[e]||0)+1;return}
 verify?.(r.data)
 ;(hits[key]??=[]).push(Math.round((now()-t)*100)/100)
 }catch(e){const k=key+" assertion";bad[k]=(bad[k]||0)+1;if(bad[k]===1)log("FAIL",key,e.message.slice(0,120))}
 finally{mark();active--}
}
const edit=async i=>go('SEO',()=>get(1,'seo/store',{version:se.version,seo:{title:'Tea shop '+i}}),v=>se.version=v.version)
const studio=async i=>go('Studio',()=>get(2,'brand',{...st.brand,version:st.version,browserTitle:'New design '+i,homepage:{...st.brand.homepage,layout:JSON.stringify({blocks:{'block-promo':{title:'Campaign '+i,text:'Seasonal collection',layout:i%2?'horizontal':'vertical'}}})}}),v=>st.version=v.version)
const crm=async i=>go('CRM',()=>get(0,'customers/contact',{id:cust.id,revision:cust.contactRevision,name:'Customer '+i,phone:'03000000000',city:'Lahore'}),v=>cust.contactRevision=v.contactRevision)
const channel=async i=>go('Channel',()=>get(3,'marketplaces',{channel:'ebay',environment:'sandbox',token:crypto.randomUUID()}),v=>assert.equal(v.configured,true))
const create=async i=>go('Signup',()=>sign(i),v=>assert.equal(v.planSelectionRequired,true))
const admin=["settings","plans","subscription-payments","subscription-renewal","workspace-help","package-access","certification-status","manual-progress","profile","ai-center","app-marketplace-subscriptions","app-marketplace","developer-center","webhooks","public-api","mobile-app","wholesale","pos","platform-support","support","fraud","staff-access","regional-custom-domains","security","audit","launch-studio","channel-requests","google-catalog-sync","meta-checkout","meta-catalog-sync","ebay-stock-sync","supplier-api","supplier-procurement","courier-fulfillment","daraz-writes","channel-price-policy","channel-listing-create","ebay-sandbox-writes","ebay-payout-reconciliation","billing-integration","bank-integration","daraz-payouts","channel-finance-sync","tiktok-writes","marketplace-replenishment","channel-reservations","channel-stock-ledger","other-order-sync","amazon-writes","amazon-order-sync","amazon-finance","account-payouts","amazon-orders","marketplace-operations-review","channel-orders","channel-reconciliation","marketplace-oauth","marketplace-read","google-merchant","marketplaces","payout-providers","affiliates","growth","marketing-providers","marketing-automation","design-schedule","search-console","design-recovery","retention-report","custom-reports","acquisition-recovery","advertising-spend","performance-reports","financial-reports","search-analytics","payment-gateway-catalog","payment-providers","payment-gateway","region","payment-reconciliation","sandbox-payments","payment-history","custom-domains","templates","market-rules","market-commerce","overview","traffic","subscribers","campaign-report","warehouses","products","customers","abandoned","gift-cards","draft-orders","orders","orders?page=1&limit=50","customers?page=1&limit=50"],owner=["access","activity-history","presence","package-features","ai-provider","app-marketplace-subscriptions","app-marketplace-live-payouts","app-marketplace-payouts","app-marketplace","platform-support","tenant-maintenance","sql-archives","backups","security-policy","security","audit-access","audit","system-health","profile","executive-directory","executives","channel-requests","regional-custom-domains","global-markets","payment-providers","payment-methods","subscription-renewal","payment-gateway","payment-history","google","plans","fees","custom-domains","templates","stores"]
const buyers=["history","addresses","payments","wishlist","marketing","rewards"]
const acct=await x.buyer(store+'/customer/account',{},'demo')
assert.equal(acct.code,200)
const mods=[...admin.map((path,i)=>[i=>go("Admin/"+path,()=>get(5+admin.indexOf(path),path)),6200]),...owner.map(path=>[()=>go("Owner/"+path,()=>x.api('/owner/'+path,'GET',undefined,x.executive)),9200])]
const shoppersExtra=[...buyers.map(k=>[()=>go('Buyer/'+k,()=>x.buyer(store+'/customer/'+k,{operation:'list'},'demo')),6500]),...[['Store/SEO','seo'],['Store/Revision','revision']].map(([key,path])=>[()=>go(key,()=>x.api(store+'/'+path)),4000]),[()=>go("Buyer/Support",()=>x.buyer(store+'/support',{operation:'list'},'demo')),8000],[()=>go("Public/Markets",()=>x.api('/registration-markets')),4000],[()=>go("Public/Directory",()=>x.api('/directory')),4000]]
const merchants=[],batches=+process.argv[4]
for(let j=0;j<batches;j++){
 const start=1+500*shard+j*10
 const y=await setup({batch:start,plan:"Apex",storefrontPublished:true,products:structuredClone(products),orders:[]},part)
 for(const shop of y.initial.stores){
 const token=crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
 const digest=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex')
 await y.db.prepare("INSERT INTO auth_sessions(token_hash,role,store_id,session_version,expires_at) VALUES(?,?,?,?,?)").bind(digest,"admin",shop.id,shop.sessionVersion,Date.now()+3600000).run()
 const api=(p,b)=>y.api('/admin/'+p,b?'PUT':'GET',b,token)
 const a=(await api('settings')).data
 merchants.push({api,slug:shop.slug,store:'/stores/'+shop.slug,y,st:a,orders:new Set(),saves:0})
 }
}
log("READY",Date.now(),merchants.length)
const studioWork=async(m,i)=>{
 await go("Studio open",()=>m.api("settings"),v=>{assert.ok(v.brand);m.st=v})
 const title=m.slug+" design "+i
 await go("Studio",()=>m.api("brand",{...m.st.brand,version:m.st.version,browserTitle:title,homepage:{...m.st.brand.homepage,layout:JSON.stringify({blocks:{"block-promo":{title,text:"Offer "+i,layout:i%2?"horizontal":"vertical"}}})}}),v=>{m.saves++;m.title=title})
 await go("Preview",()=>m.api("settings"),v=>{assert.equal(v.brand.browserTitle,m.title);assert.equal(JSON.parse(v.brand.homepage.layout).blocks["block-promo"].title,m.title)})
}
const journey=async(m,k,i)=>{
 let listing
 await go("Shop",()=>m.y.api(m.store),v=>{assert.equal(v.products.length,10);assert.equal(v.products.find(p=>p.id===1).name,m.slug);listing=v})
 if(!listing)return
 const id=1+(i+k)%10
 await go("Detail",()=>m.y.api(m.store),v=>{const item=v.products.find(p=>p.id===id);assert.equal(item.name,listing.products.find(p=>p.id===id).name);assert.ok(item.salePrice||item.price)})
 if(k===0&&(i%3===0||i===8))await go("Order",()=>m.y.api(m.store+'/orders','POST',{...order,requestId:crypto.randomUUID()}),v=>{assert.equal(v.total,order.expectedTotal);assert.ok(v.id&&!m.orders.has(v.id));m.orders.add(v.id)})
}
const phases=[1,1,1,2,4,6,6,6,12,1,1,1,1,1,...Array(10).fill(1)]
const startAt=Number(process.argv[5]||0)

for(let i=0;i<phases.length;i++){
 if(i===8&&startAt>Date.now())await sleep(startAt-Date.now())
 if(i>=14)await sleep(6500)
 const ratio=phases[i], before=process.cpuUsage(),start=Date.now(),t=now()
 peak=0;total=0;timeline=[];lastActive=0;epoch=t
 const group=merchants.filter((m,n)=>ratio>1||n%5===i%5)
 const tasks=[edit(i),studio(i),crm(i),channel(i),create(i),...mods.map(([fn])=>fn()),...shoppersExtra.map(([fn])=>fn()),go("Inventory",()=>get(5,"products?page=1&limit=50"),v=>assert.equal(v.items.length,10)),...group.map(m=>studioWork(m,i)),...group.flatMap(m=>Array.from({length:ratio},(_,k)=>journey(m,k,i)))]
 const launchEnd=Date.now();timeline.push([Math.floor(now()-t),active]);await Promise.all(tasks)
 const elapsed=now()-t,cpu=process.cpuUsage(before)
 mark(true)
 const metric={type:"wave",i,ratio,launchEnd,stores:group.length,start,elapsed,cpu:(cpu.user+cpu.system)/1000,mem:process.memoryUsage().rss,peak,total,bad,hits,timeline}
 if(true){
 const sample=part?'{"stores":[]}':merchants[0].y.db.db.prepare("SELECT content FROM workspace_chunks ORDER BY chunk_no").all().map(v=>v.content).join("")
 const state=JSON.parse(sample)
 emit({type:"return",i,bytes:Buffer.byteLength(sample),history:state.stores.reduce((s,v)=>s+JSON.stringify(v.designRecovery||{}).length,0),bad,total,elapsed,start,p95:Object.values(hits).flat().sort((x,y)=>x-y)[Math.ceil(Object.values(hits).flat().length*.95)-1]})
 }
 for(const o of [bad,hits])for(const k in o)delete o[k]
}
let mismatch=0
for(const m of merchants){
 const p=await m.api("products"),f=await m.api("financial-reports")
 if(p.data.find(v=>v.id===1)?.stock!==100000-m.orders.size||f.data.totals.orders!==m.orders.size||f.data.totals.netOrderValue!==m.orders.size*order.expectedTotal*100)mismatch++
}
emit({type:"done",delayed,waiting,maxWait,mismatch,stores:merchants.length,unique:new Set(merchants.map(m=>m.slug)).size,edited:merchants.filter(m=>m.saves>0).length,orders:merchants.reduce((s,m)=>s+m.orders.size,0)})
