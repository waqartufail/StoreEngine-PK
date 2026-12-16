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