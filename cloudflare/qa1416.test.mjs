import {setup} from './qa1113Fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seoHead,robotsText,catalogSitemap,seoRedirect} from '../checkout-service/seoPublic.mjs';
import {gatewayCatalog,gatewaySupportsMarket} from '../checkout-service/paymentCatalog.mjs';
import {executableProvider,supportedModes} from './paymentAdapters.mjs';
import {searchConsole} from './searchConsole.mjs';
const origin='https://demo.example',slug='qa02-alpha',product={name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""};
async function init(plan='Apex',partition=false){
 const x=await setup({plan},partition),login=async uid=>(await x.login(uid)).data.token,a=await login("a"),b=await login("b");
 const req=(path,body,method=body?'PUT':'GET',token=a)=>x.api('/admin/'+path,method,body,token);
 const get=async(...args)=>{const z=await req(...args);assert.ok(z.code>=200&&z.code<300,JSON.stringify(z).slice(0,150));return z.data};
 const settings=()=>get("settings"),put=async seo=>get('seo/store',{seo,version:(await settings()).version});
 return {x,a,b,req,get,settings,put,login}
}

import {buildChannelFeed} from "../checkout-service/channelFeed.mjs";
import {merchantChannelRequests} from "./channelRequests.mjs";
import {orderAnalytics,reportRange} from "../checkout-service/performanceReports.mjs";
import {financialReport} from "../checkout-service/financialReports.mjs";
import {recordPerformance,performanceReport} from "./performanceAnalytics.mjs";
import {merchantDomain,executiveDomain,normalizeHostname,domainStore} from "../checkout-service/domainAddon.mjs";
import {domainIncluded} from "../checkout-service/tierLimits.mjs";
const post={action:"add",name:"Test channel",website:"https://market.example",mode:"request",capabilities:["inventory","orders"]};
for(const plan of ['Launch','Momentum','Scale','Apex'])test("R009 R094 R095 channel controls "+plan,async()=>{
 const {req,get,x,b}=await init(plan);
 const z=await req("channel-requests",post);
 if(plan!=="Apex"){assert.equal(z.code,403);return}
 assert.equal(z.code,200);const id=z.data.rows[0].id;
 assert.ok((await req("channel-requests",post)).code>=400);
 const review=(storeId,status)=>x.api("/owner/channel-requests","PUT",{storeId,id,status},x.executive);
 assert.ok((await review(2,'Planned')).code>=400);
 for(const status of ['Under review','Planned','Declined']){const reviewed=await review(1,status);assert.equal(reviewed.code,200);assert.equal((await get('channel-requests')).rows[0].status,status)}
 await get('channel-requests',{action:'withdraw',id});assert.equal((await review(1,'Planned')).code,409)
});
test('R009 R088-R093 channel feed boundaries, catalog identity and limits',()=>{
 const shop={};assert.equal(merchantChannelRequests(shop,"GET").rows.length,0);
 for(let i=0;i<30;i++)assert.equal(merchantChannelRequests(shop,"PUT",{...post,name:"Shop "+i}).rows.length,i+1);
 assert.throws(()=>merchantChannelRequests(shop,"PUT",{...post,name:"Over limit"}));
 const products=[0,1,10].map((stock,i)=>({...product,id:i+1,stock,imageUrl:"https://images.example/a.jpg",description:"<p>Green tea</p>",salePrice:123.45}));
 const catalog=buildChannelFeed([...products,{...products[0],id:5,published:false},{...products[0],id:6,imageUrl:""}],"https://example.com/?store=qa");
 assert.deepEqual(catalog.rows.map(r=>r.availability),["out_of_stock","in_stock","in_stock"]);assert.deepEqual(catalog.skipped.map(s=>s.id),["6"]);assert.equal(catalog.tsv.split("\n").length,4);
 for(const r of catalog.rows){assert.equal(r.price,"123.45 PKR");assert.equal(r.description,"Green tea");assert.equal(new URL(r.link).searchParams.get("product"),r.id)}
});
const q=(from="2026-12-01",to="2026-12-31",extra={})=>new URLSearchParams({from,to,...extra});
const item={productId:1,productName:"Tea",quantity:3,unitPrice:100,listPrice:100};
const order={id:1,createdAt:"2026-11-30T19:00:00Z",status:"Delivered",isCod:true,total:300,subtotal:300,items:[item],phone:"03001234567",requestId:crypto.randomUUID()};
test("R64 R65 R66 R69 midnight, status filter, costs, returns and tie",()=>{
 const shop={orders:[{...order,returns:[{line:0,status:"Received",quantity:1,restocked:true},{line:0,status:"Requested",quantity:1}],refunds:[{amount:100}]},{...order,id:2,status:'Cancelled'},{...order,id:3,items:[{...item,productId:2,productName:'Apple',quantity:2}],total:200,subtotal:200,createdAt:"2026-12-31T18:59:59Z"},{...order,id:4,createdAt:"2026-12-31T19:00:00Z"}],reportCosts:{1:[12000]}};
 const perf=orderAnalytics(shop,reportRange(q()));assert.equal(perf.aov,20000);assert.equal(perf.orders,2);assert.equal(perf.products[0].product,"Apple");assert.equal(perf.products[1].units,2);assert.equal(perf.products[1].knownCost,8000);assert.equal(perf.products[0].marginBeforeOrderDiscounts,null);
 const result=financialReport(shop,q("2026-12-01","2026-12-01",{status:"Delivered"}));assert.equal(result.totals.orders,1);assert.equal(result.totals.cancelled,0);assert.equal(result.totals.netOrderValue,20000);assert.equal(result.currency,"PKR");
 assert.equal(financialReport(shop,q(undefined,undefined,{status:"Cancelled"})).totals.cancelled,1);
 assert.throws(()=>financialReport(shop,q(undefined,undefined,{status:"Bad"})));
 for(const bad of [q("2026-12-02","2026-12-01"),q("2026-11-31")]){assert.throws(()=>financialReport(shop,bad));assert.throws(()=>reportRange(bad))}
});
test("R067-72 R075 consent, denominator, source grouping, idempotence and checkout",async()=>{
 const {db,a,b}=await setup({plan:"Apex"});const now=new Date().toISOString();a.orders=[{...order,createdAt:now}];const t=new URLSearchParams();
 const read=shop=>performanceReport(db,shop,t);
 const blank=await read(b);assert.equal(blank.funnel.visits,0);assert.equal(blank.aov,null);
 for(const source of ["Direct","Organic search","Referral","Paid"]){
 const input={source,session:crypto.randomUUID(),analyticsConsent:false,event:"visit"};assert.equal((await recordPerformance(db,a,input)).recorded,false);
 for(const event of ["visit","add_to_cart","begin_checkout","purchase","purchase"]){let z=await recordPerformance(db,a,{...input,event,analyticsConsent:true,orderId:1,requestId:source==="Paid"?order.requestId:"unknown"});assert.equal(z.recorded,event!=="purchase"||source==="Paid")}}
 const r=await read(a);assert.deepEqual(r.funnel,{visits:4,carts:4,checkouts:4,purchases:1});assert.equal(r.traffic.length,4);assert.equal(r.acquisition[0].newCustomers,1);assert.equal((await read(b)).traffic.length,0)
});
for(const plan of ['Launch','Momentum','Scale','Apex'])test('R076-77 E2E15 domain transition and license '+plan,async()=>{
 const {a,b}=await setup({plan}),state={stores:[a,b],domainAddonFee:1200};
 const put=(action,fields={})=>merchantDomain(state,a,"PUT",{action,...fields},[{enabled:true,kind:"wire",label:"Wire"}]);
 const owner=(action,requestId,v)=>executiveDomain(state,"PUT",{action,shopId:a.id,requestId,confirmPayment:true,confirmCleanup:true},v);
 assert.equal(domainIncluded(a),['Scale','Apex'].includes(plan));
 const purchase={fee:1200,paymentMethod:'wire',paymentReference:'M-12345'};
 if(domainIncluded(a))assert.throws(()=>put('Purchase',purchase));else{
 assert.throws(()=>put("Configure",{hostname:"shop.one.com"}));assert.throws(()=>put("Purchase",{...purchase,fee:0}));
 let req=put('Purchase',purchase).license.requestId;owner('Approve',req);assert.throws(()=>owner('Approve',req));assert.throws(()=>put('Purchase',purchase))
 }
 assert.equal(normalizeHostname(""),"");assert.equal(normalizeHostname("x".repeat(64)+".one.com"),"");assert.ok(normalizeHostname("x".repeat(63)+".one.com"));
 let prev;for(const hostname of ["shop.one.com","shop.two.com"]){
 const row=put(prev?'UpdateHostname':'Configure',{hostname,requestId:prev?.requestId}).domain;assert.equal(row.status,'Pending');
 const v={hostname,requestId:row.requestId,cloudflareId:crypto.randomUUID()};assert.throws(()=>owner("Activate",row.requestId,v));
 owner("Check",row.requestId,v);owner("Activate",row.requestId,v);assert.equal(domainStore(state,hostname).id,a.id);
 const oldPlan=b.plan;b.plan="Apex";assert.throws(()=>merchantDomain(state,b,"PUT",{action:"Configure",hostname}));b.plan=oldPlan;prev=row}
 let retired=a.domainAddon.retiredDomains.at(-1);assert.equal(retired.redirect,true);a.plan="Launch";assert.equal(!!domainStore(state,prev.hostname),!['Apex','Scale'].includes(plan));a.plan='Apex';
 assert.equal(domainStore(state,prev.hostname).id,a.id);put("RestoreDefault",{requestId:prev.requestId,confirm:true});owner('ConfirmCleanup',prev.requestId);assert.equal(domainStore(state,prev.hostname),undefined);
 if(plan==="Momentum"||plan==="Launch")assert.equal(a.domainAddon.license.status,'Approved')
});

for(const partition of [false,true])test("R083 R084 visibility with version, payment and order protection "+partition,async()=>{
 const {x,req,get,b,login,settings}=await init('Apex',partition);
 const productRow=await get('products',product,'POST');
 const input={requestId:crypto.randomUUID(),expectedTotal:700,customerName:'Test user',phone:"03001234567",city:"Lahore",address:"Test shop",paymentMethod:"Cash on Delivery",items:[{productId:productRow.id,quantity:1}]};
 const root='/stores/qa02-alpha',first=await x.api(root+'/orders','POST',input);assert.equal(first.code,200);
 const path="storefront-visibility",version=(await settings()).version;
 for(const bad of [{version,published:1},{published:false}])assert.equal((await req(path,bad)).code,400);
 const save={version,published:false};
 assert.ok((await req(path,save,"PUT",x.executive)).code>=400);
 const results=await Promise.all([req(path,save),req(path,save)]);assert.deepEqual(results.map(r=>r.code).sort(),[200,409]);
 assert.equal((await get("settings",undefined,"GET",await login("a"))).storefrontPublished,false);
 for(const suffix of ["","/revision","/seo"])assert.equal((await x.api(root+suffix)).code,404);
 assert.equal((await x.api(root+"/orders","POST",{...input,requestId:crypto.randomUUID()})).code,404);
 assert.ok(!(await x.api('/directory')).data.some(r=>r.slug==="qa02-alpha"));
 assert.equal((await x.api('/stores/qa02-beta')).code,200);
 const tracked=await x.api(root+"/tracking","POST",{orderId:first.data.id,code:first.data.trackingCode});assert.equal(tracked.code,200);
 await get(path,{version:(await settings()).version,published:true});assert.equal((await x.api(root)).code,200);
 await get('profile',{name:'Changed Admin'});assert.equal((await get('profile')).name,'Changed Admin');assert.notEqual((await get('profile',undefined,"GET",b)).name,'Changed Admin');assert.equal((await req('profile',{name:"X".repeat(101)})).code,400)
});
for(const path of ['channel-requests','marketplace-oauth','marketplaces','marketplace-read','channel-orders','financial-reports','performance-reports','acquisition-recovery','retention-report','custom-reports','traffic','settings','custom-domains','app-marketplace','developer-center','public-api','webhooks','ai-center','profile','staff-access','platform-support','mobile-app'])test("C02 authorized and restricted sessions /"+path,async()=>{
 const {x,req}=await init();assert.equal((await req(path)).code,200);
 for(const actor of ['invalid',x.executive])assert.ok([401,403].includes((await req(path,undefined,'GET',actor)).code))
});
