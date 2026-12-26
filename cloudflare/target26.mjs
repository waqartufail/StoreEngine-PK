import {setup} from './qa1113Fixture.mjs';
export const cases=new Map();const test=(name,fn)=>cases.set(name,fn);let active;export function bind(x){active=x}
import assert from 'node:assert/strict';
import {seoHead,robotsText,catalogSitemap,seoRedirect} from '../checkout-service/seoPublic.mjs';
import {gatewayCatalog,gatewaySupportsMarket} from '../checkout-service/paymentCatalog.mjs';
import {executableProvider,supportedModes} from './paymentAdapters.mjs';
import {searchConsole} from './searchConsole.mjs';
const origin='https://demo.example',slug='qa02-alpha',product={name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""};
async function init(plan='Apex',partition=false){
 const x=active||await setup({plan},partition),login=async uid=>(await x.login(uid)).data.token,a=await login("a"),b=await login("b");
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
test("R073 save reload run invalid dimensions stale conflict and other store",async()=>{
 const {req,get,b}=await init(),id=crypto.randomUUID(),definition={name:"N".repeat(80),dimension:"status",metrics:["orders","net"]},path="custom-reports",save={id,action:"save",version:0,definition};
 for(const patch of [{name:""},{name:"n".repeat(81)},{dimension:"invalid"},{metrics:["unknown"]}])assert.equal((await req(path,{...save,definition:{...definition,...patch}},"POST")).code,400);
 const [s1,s2]=await Promise.all([req(path,save,"POST"),req(path,save,"POST")]);assert.deepEqual([s1.code,s2.code].sort(),[200,409]);
 assert.equal((await get(path))[0].version,1);assert.equal((await get(path,undefined,"GET",b)).length,0);
 const run={savedId:id,savedVersion:1};assert.equal((await req(path+"/run",run,"POST",b)).code,404);
 assert.equal((await get(path+"/run",run,"POST")).total.orders,0);
 assert.equal((await get(path+"/history")).length,1)
});
test("R084 certificate isolation, missing ID, profile boundaries",async()=>{
 const {req,get,b,x}=await init();await get("certification-status");
 assert.equal((await req("certificate-document?id=unknown")).code,409);
 const {certificateDocument}=await import('./certificationRegistry.mjs'), env={FIREBASE_PROJECT_ID:"buildzy-dev",PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev"};
 for(const id of ["unknown","BZ-DEV-"+crypto.randomUUID()])await assert.rejects(certificateDocument(x.db,env,x.a,id),{status:404});
 for(const n of [1,99,100])assert.equal((await get("profile",{name:"X".repeat(n)})).name.length,n);
 for(const n of [0,101])assert.equal((await req("profile",{name:"X".repeat(n)})).code,400);
 assert.notEqual((await get("profile",undefined,"GET",b)).name.length,100)
});
import {runWebhookDeliveries,signWebhook} from "./webhookManagement.mjs";
test("R081 webhook retries preserve event and delivery, rotate and disable",async()=>{
 const {x,get,req}=await init();Object.assign(x.env,{WEBHOOK_SIGNING_SECRET:crypto.randomUUID(),WEBHOOK_ALLOWED_ORIGINS:"https://receiver.example.com"});
 const call=b=>get("webhooks",{...b,confirm:true},"POST"),out=await call({operation:"create",name:"ERP",url:"https://receiver.example.com/hook",topics:["product.updated"],enabled:true}),sub=out.subscription;
 await call({operation:"test",id:sub.id,revision:1});let seen=[];
 const send=now=>runWebhookDeliveries(x.env,{now,load:async()=>x.a,guard:async(id,f)=>f(),fetcher:async(url,o)=>{seen.push(o);return new Response(null,{status:seen.length===1?429:204})}});
 let n=Date.now()+1;for(const delay of [0,1000,61000,120000])await send(n+delay);assert.equal(seen.length,2);
 for(const o of seen){assert.equal(o.headers["X-Buildzy-Signature"],"v1="+await signWebhook(out.secret,o.headers["X-Buildzy-Timestamp"],o.body));for(const k of ["Event-Id","Delivery-Id"])assert.equal(o.headers["X-Buildzy-"+k],seen[0].headers["X-Buildzy-"+k])}
 assert.ok(seen[0].headers["X-Buildzy-Delivery-Id"]);const rotated=await call({operation:"rotate",id:sub.id,revision:1});assert.notEqual(out.secret,rotated.secret);
 assert.equal((await req("webhooks",{operation:"rotate",id:sub.id,revision:1,confirm:true},"POST")).code,409);
 await call({...sub,operation:"update",revision:2,enabled:false})
});
test("R082 AI draft, size, minimized data, timeout and quota",async()=>{
 const {x,get,req}=await init();let messages=[];Object.assign(x.env,{AI_CENTER_ENABLED:"true",AI_CENTER_MODEL:"@cf/test/demo",AI_CENTER_DAILY_LIMIT:"2",AI:{run:async(m,o)=>{messages.push(o.messages);if(messages.length===2)throw Error("timeout");return {response:"Draft"}}}});
 const path="ai-center",call=b=>req(path,{...b,confirm:true},"POST");await get(path,{operation:"policy",enabled:true,confirm:true,revision:0},"POST");
 const body={task:"product",language:"English",operation:"generate"};
 for(const n of [0,4001])assert.equal((await call({...body,facts:"a".repeat(n)})).code,400);
 const result=await call({...body,facts:"z".repeat(4000)});assert.equal(result.data.draft,"Draft");assert.ok(result.data.reviewRequired);
 for(const code of [503,429])assert.equal((await call({...body,facts:"tea"})).code,code);assert.equal(messages.length,2);assert.ok(!JSON.stringify(messages).includes("@example.com"))
});
test("R086 merchant and executive support close reopen stale and wrong store",async()=>{
 const {x,b,req,get}=await init(),id=crypto.randomUUID(),path="platform-support",messageId=crypto.randomUUID();
 const payload={operation:"create",id,messageId,key:"a".repeat(64),name:"QA merchant",screenshots:["data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q=="],subject:"Platform issue",category:"Delivery",text:"Please help"};
 await get(path,payload,"POST");assert.equal((await get(path,payload,"POST")).id,id);
 const read={operation:"read",id};assert.equal((await req(path,read,"POST",b)).code,404);
 const reply={storeId:1,id,revision:1,operation:"reply",text:"Executive response",messageId:crypto.randomUUID()};assert.equal((await x.api("/owner/platform-support","POST",reply,x.executive)).code,200);
 assert.equal((await get(path,read,"POST")).messages.length,2);
 assert.equal((await req(path,{operation:"close",id,revision:2},"POST")).code,409);
 assert.equal((await x.api("/owner/platform-support","POST",{storeId:1,id,operation:"status",revision:2,status:"Resolved"},x.executive)).code,200);
 assert.equal((await get(path,read,"POST")).messages[0].screenshots.length,1);
 const close={operation:"close",id,revision:3};assert.equal((await get(path,close,"POST")).status,"Closed");assert.equal((await req(path,close,"POST")).code,409);
 assert.equal((await get(path,{id,operation:"reopen",revision:4},"POST")).status,"Waiting staff")
});
