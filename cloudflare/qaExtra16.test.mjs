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


import {cartReport} from '../checkout-service/acquisitionRecovery.mjs';
test("R071 time cutoff, recovered order and source totals",()=>{
 const t=Date.parse('2026-12-14T06:00:00Z'),range={from:'2026-12-14',to:'2026-12-14'};
 const rows=[-86400000,-1,0,1,60000].map((offset,i)=>({id:''+i,source:'Direct',value:555,firstAt:t+offset,lastAt:t+offset,abandonedAt:t+1800000}));
 const r=cartReport({orders:[{requestId:'1',createdAt:new Date(t+1800001).toISOString()}]},range,rows,[],t+1800000);
 assert.deepEqual([r.tracked,r.active,r.abandoned,r.recovered,r.abandonedValue,r.recoveryRate],[4,2,1,1,555,.5]);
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
 const rotated=await call({operation:"rotate",id:sub.id,revision:1});assert.notEqual(out.secret,rotated.secret);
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
for(const channel of ["amazon","meta","ebay","tiktok","daraz","google"])test(channel+" two sessions missing/stale connection and duplicate replay",async()=>{
 const {a,login,req}=await init(),second=await login("a"),google=channel==="google",path=google?"google-merchant":"marketplace-oauth";
 const call=(token,confirm)=>req(path,{action:"disconnect",confirm,revision:crypto.randomUUID(),channel,ids:[1]},"POST",token);
 assert.equal((await call(a,false)).code,400);
 for(const token of [second,a,a])assert.equal((await call(token,true)).code,409);
});
for(const path of ["performance-reports","financial-reports","retention-report","acquisition-recovery"])test(path+" range validation and two sessions",async()=>{
 const {a,b,get,login,req}=await init(),second=await login("a");
 const read=(token,from)=>req(path+"?from="+from+"&to=2026-11-30",undefined,"GET",token);
 assert.equal((await read(a,"2026-12-01")).code,400);
 for(const token of [a,second,b])assert.equal((await read(token,"2026-11-30")).code,200)
});
for(const [channel,host] of Object.entries({ebay:"auth.sandbox.ebay.com",amazon:"sellercentral.amazon.com",tiktok:"services.tiktokshop.com",daraz:"auth.daraz.com",meta:"www.facebook.com"}))test(channel+" authorization session binding, replacement, denial, retry quota",async()=>{
 const {x,a,login,req}=await init(),b=await login("a"),callback="https://example.test/back";
 x.env.MARKETING_ENCRYPTION_SECRET=crypto.randomUUID();
 for(const [key,v] of Object.entries({AUTHORIZE_URL:"https://"+host+"/auth",CALLBACK:callback,CLIENT_ID:"fakeclient",CLIENT_SECRET:crypto.randomUUID(),RUNAME:"test",SCOPES:"test",APPLICATION_ID:"test"}))x.env["OAUTH_"+channel.toUpperCase()+"_"+key]=v;
 const call=(token,state)=>req("marketplace-oauth",{channel,action:state?"complete":"start",callback:callback+"?state="+state+"&error=access_denied",confirm:true},"POST",token);
 const first=await call(a),next=await call(b);assert.equal(first.code,200);assert.equal(next.code,200);assert.notEqual(first.data.state,next.data.state);assert.equal(new URL(first.data.url).host,host);
 for(const token of [a,b,b])assert.equal((await call(token,first.data.state)).code,409);
 assert.equal((await call(b,next.data.state)).code,409);
 for(const code of [200,200,429])assert.equal((await call(a)).code,code);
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
test('QA15 second actor changes underlying data and repeat reporting stays consistent',async()=>{
 const {x,a,b,login,get}=await init(),second=await login("a");
 const routes=["financial-reports","performance-reports","retention-report","acquisition-recovery"];
 const read=async token=>Promise.all(routes.map(p=>get(p,undefined,"GET",token)));
 const before=await read(a);
 const row=await get("products",product,"POST",second);
 const input={requestId:crypto.randomUUID(),expectedTotal:700,customerName:'Test user',phone:"03001234567",city:"Lahore",address:"Test shop",paymentMethod:"Cash on Delivery",items:[{productId:row.id,quantity:1}]};
 for(let i=0;i<2;i++)assert.equal((await x.api("/stores/qa02-alpha/orders","POST",input)).code,200);
 const current=await read(second),again=await read(a),other=await read(b);
 for(let i=0;i<routes.length;i++){console.log("QA15",routes[i],Object.keys(current[i]).join(","));assert.notDeepEqual(before[i],current[i],routes[i]);assert.deepEqual(again[i],current[i],routes[i]);assert.notDeepEqual(other[i],current[i],routes[i])}
 assert.equal(again[0].totals.orders,1);assert.equal(again[0].totals.netOrderValue,70000);
});