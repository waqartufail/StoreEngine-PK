import {setup} from './qa1113Fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seoHead,robotsText,catalogSitemap,seoRedirect} from '../checkout-service/seoPublic.mjs';
import {gatewayCatalog,gatewaySupportsMarket} from '../checkout-service/paymentCatalog.mjs';
import {executableProvider,supportedModes} from './paymentAdapters.mjs';
import {searchConsole} from './searchConsole.mjs';
const origin='https://demo.example',slug='qa02-alpha',product={name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""};
async function init(){
 const x=await setup({plan:'Apex'}),login=async uid=>(await x.login(uid)).data.token,a=await login("a"),b=await login("b");
 const req=(path,body,method=body?'PUT':'GET',token=a)=>x.api('/admin/'+path,method,body,token);
 const get=async(...args)=>{const z=await req(...args);assert.ok(z.code>=200&&z.code<300,JSON.stringify(z).slice(0,150));return z.data};
 const settings=()=>get("settings"),put=async seo=>get('seo/store',{seo,version:(await settings()).version});
 return {x,a,b,req,get,settings,put,login}
}
for(const [num,seo] of Object.entries({
38:{title:"Green Tea",description:"Fresh",noindex:true},40:{contentSeo:{category:{Tea:{title:'Tea leaves',canonical:origin+'/tea'}}}},41:{contentSeo:{collection:{one:{title:'Teas',canonical:origin+'/one'}}}},42:{sitemapExcluded:['store']},43:{redirects:[{from:'/old',to:'/index.html?product=1'}]},44:{robotsRules:"Disallow: /cart"},45:{analyticsId:'G-ABCD'},46:{gtmId:'GTM-TEST',gtmMode:'analytics'},49:{searchConsoleClientId:'test.apps.googleusercontent.com'},52:{blog:[{title:'Hello',slug:'hello',body:'Fresh tea',published:true,seo:{title:'Blog'}}]}
}))test("R"+num+" save fresh read isolation invalid version race",async()=>{
 const {x,a,b,req,get,settings,put,login}=await init(),base=await settings(),other=await get("settings",undefined,"GET",b),body={seo,version:base.version};
 for(const t of [x.executive,'invalid'])assert.ok([401,403].includes((await req('seo/store',body,'PUT',t)).code));
 assert.ok((await req("seo/store",{seo})).code>=400);
 const results=await Promise.all([req('seo/store',body),req('seo/store',body)]);assert.deepEqual(results.map(z=>z.code).sort(),[200,409]);
 assert.deepEqual((await get("settings",undefined,"GET",b)).brand.seo,other.brand.seo);
 const brand=(await get('settings',undefined,'GET',await login('a'))).brand;
 assert.partialDeepStrictEqual(brand.seo,seo);
 const head=seoHead({origin,slug,brand});
 if(num==38){assert.match(head,/Green Tea/);assert.match(head,/noindex/)}
 if(num==40||num==41){const kind=num==40?"category":"collection",[id,record]=Object.entries(brand.seo.contentSeo[kind])[0];let h=seoHead({origin,slug,brand,kind,recordId:id,record:{name:id,seo:record}});assert.ok(h.includes(record.title)&&h.includes(record.canonical))}
 if(num==42)assert.deepEqual(catalogSitemap(origin,slug,{brand,products:[]}),[]);
 if(num==43){assert.equal(seoRedirect(origin+'/old',{brand,products:[]}),origin+'/index.html?product=1');await put({redirects:[]});assert.equal(seoRedirect(origin+'/old',{brand:(await settings()).brand,products:[]}),null)}
 if(num==44)assert.match(robotsText(origin,brand.seo),/Disallow: \/cart\nSitemap:/);
 if(num==45){await put({analyticsId:''});assert.equal((await settings()).brand.seo.analyticsId,'')}
 if(num==52){const catalog=async()=>JSON.stringify((await x.api('/stores/'+slug+'/seo')).data);assert.match(await catalog(),/hello/);await put({blog:[{...seo.blog[0],published:false}]});assert.doesNotMatch(await catalog(),/Fresh tea/)}
});
test("R39 R48 product SEO and partial bulk stale row",async()=>{
 const {x,get,req,b,settings}=await init();let p=await get('products',product,'POST'),q=await get('products',{...product,sku:'B'},'POST');
 const seo={title:'Tea Product',canonical:origin+'/tea',urlSlug:'tea'},body={version:p.version,seo};
 assert.ok((await req('seo/'+p.id,body,'PUT',b)).code>=400);
 await get('seo/'+p.id,body);assert.equal((await req('seo/'+p.id,body)).code,409);
 assert.equal((await req('seo/'+q.id,{seo,version:q.version})).code,409);
 const d=(await x.api('/stores/'+slug+'/seo')).data,record=d.products.find(r=>r.id===p.id);assert.equal(record.seo.title,seo.title);let h=seoHead({origin,slug,brand:d.brand,product:record,productId:p.id});assert.ok(h.includes('Product')&&h.includes(seo.canonical));
});
for(const [key,max] of [['title',120],['description',320],['robotsRules',4000]])test('limits '+key,async()=>{
 const {put,req,settings}=await init();
 for(const n of [0,1,max,max+1]){let v=key==='robotsRules'&&n>1?'Allow: /'.padEnd(n,'x'):'x'.repeat(n);const z=await req('seo/store',{version:(await settings()).version,seo:{[key]:v}});assert.equal(z.code,n>max||key==='robotsRules'&&n===1?400:200)}
});
for(const seo of [{redirects:[{from:'/old',to:'https://other.example'}]},{redirects:[{from:'/',to:'/index.html'},{from:'/index.html',to:'/'}]},{redirects:[{from:'/foo/../old',to:'/'},{from:'/old',to:'/index.html'}]},{gtmId:'oops'},{analyticsId:'bad'},{canonical:'wrong'},{robotsRules:'bad'},{blog:[{slug:'',title:'',body:''}]}])test('invalid '+JSON.stringify(seo),async()=>{let {req,settings}=await init();let s=await settings();assert.equal((await req('seo/store',{version:s.version,seo})).code,400);assert.equal((await settings()).version,s.version)});
test("R47 R49 OAuth expiry refresh property metrics no data error disconnect",async()=>{
 const {env,a,b}=await setup({plan:'Apex'});Object.assign(env,{GSC_CLIENT_ID:"abc",GSC_CLIENT_SECRET:"synthetic",GSC_ENCRYPTION_SECRET:crypto.randomUUID()});
 const orig=global.fetch;let mode=0,tokens=0;const property='https://example.test/';
 global.fetch=async url=>{if(url.endsWith('/token')){tokens++;return Response.json({refresh_token:"refresh",access_token:"test",expires_in:tokens===1?-1:3600,scope:"https://www.googleapis.com/auth/webmasters.readonly"})}if(mode>=3){await new Promise(r=>setTimeout(r,60));if(mode===3)throw Error('offline');return Response.json({},{status:mode})}if(url.endsWith('/sites'))return Response.json({siteEntry:[{siteUrl:property,permissionLevel:'siteOwner'}]});if(mode===2)throw Error('offline');return Response.json(mode?{}:{rows:[{clicks:3}]})};
 const post=(action,opts={})=>searchConsole(env,a,'POST',{action,property,keywords:['tea'],...opts});
 try{await assert.rejects(post("connect",{code:""}));await assert.rejects(post("connect",{code:"a".repeat(4097)}));for(const code of ['a','a'.repeat(4096)])await post('connect',{code});assert.equal((await searchConsole(env,b,'GET',{})).connected,false);await post("test");assert.ok(tokens>=2);await assert.rejects(post('report',{property:'other'}));await post('keywordSettings',{save:true});
 const sessionB=(action,opts={})=>searchConsole(env,{...a},'POST',{action,property,keywords:['tea'],...opts});
 for(const n of [0,1,50,51]){const p=post("keywordSettings",{save:true,keywords:Array.from({length:n},(_,i)=>'word'+i)});if(n===51)await assert.rejects(p);else assert.equal((await p).keywords.length,n)}
 for(const n of [1,120,121]){const p=sessionB("keywordSettings",{save:true,keywords:['k'.repeat(n)]});if(n===121)await assert.rejects(p);else await p}
 const [saved1,saved2]=await Promise.all([post('keywordSettings'),sessionB('keywordSettings')]);assert.deepEqual(saved1,saved2);
 for(const status of [3,409,429,503]){mode=status;for(const action of ["test","keywords","report"])await assert.rejects(post(action))}
 mode=0;for(const k of ["report","keywords"])assert.deepEqual((await Promise.all([post(k),sessionB(k)])).map(x=>x.rows[0].clicks),[3,3]);for(let k of ['keywords','report']){mode=0;assert.equal((await post(k)).rows[0].clicks,3);mode=1;assert.deepEqual((await post(k)).rows,[]);mode=2;await assert.rejects(post(k))}mode=0;await sessionB("disconnect");await assert.rejects(post("report"));await assert.rejects(post("keywords"))}finally{global.fetch=orig}
});

for(const p of gatewayCatalog)test('gateway '+p.name,async()=>{
 const {x,req,get,b}=await init(),env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:crypto.randomUUID()};
 const record={adapterId:p.id,environment:'sandbox',credentialVault:'synthetic',requestedEnabled:true};
 assert.equal(executableProvider(record,env),p.id==='safepay');assert.equal(gatewaySupportsMarket(p.id,'PK','PKR'),p.id==='safepay');assert.equal(executableProvider({...record,environment:'live'},env),false);
 const body={action:"save",adapterId:p.id,name:p.id==='custom'?'Example gateway':p.name,environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"}};
 body.credentials={apiKey:'fixture-key',secretKey:'never-return-this'};const z=await req('payment-providers',body);assert.equal(z.code,200,JSON.stringify(z.data).slice(0,115));let rows=await get('payment-providers');assert.equal(rows.length,1);assert.ok(!JSON.stringify(rows).includes('never-return-this'));assert.ok(!JSON.stringify(rows).includes('credentialVault'));assert.ok((await req('payment-providers',{...body,checkoutMode:'bad'})).code>=400);assert.equal(rows[0].adapterId,p.id);assert.equal((await get('payment-providers',undefined,'GET',b)).length,0);assert.equal(rows[0].enabled,false);
 const old=global.fetch;let mode=401,network=0;
 try{
 global.fetch=async (url,opts)=>{network++;assert.equal(url,'https://sandbox.api.getsafepay.com/client/passport/v1/token');if(mode===0)throw new DOMException("timeout","TimeoutError");return Response.json({data:'synthetic-token'},{status:mode})};
 const check=()=>req('payment-providers/test',{id:rows[0].id},"POST");
 if(p.id==="safepay"){assert.equal((await check()).code,422);mode=0;assert.equal((await check()).code,502);mode=200;assert.equal((await check()).data.authenticated,true)}
 else{const result=await check();assert.equal(result.code,400);assert.match(result.data.message,/implemented adapter/);assert.equal(network,0);console.log('BLOCKED',p.name,"no execution adapter")}
 }finally{global.fetch=old}
 const saved={...body,id:rows[0].id,updatedAt:rows[0].updatedAt,requestedEnabled:false};await get('payment-providers',saved);assert.equal((await req('payment-providers',saved)).code,409);assert.equal((await req('payment-providers',{action:'remove',id:saved.id,updatedAt:saved.updatedAt})).code,409);
 await get('payment-providers',{action:'remove',id:rows[0].id});assert.equal((await get('payment-providers')).length,0)
});

import {reconcileGrowth,customerGrowth,recordAffiliateClick} from './growth.mjs';
const popup={enabled:true,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"SAVE10",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"};
const order=(productId,expectedTotal,extra={})=>({customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal,requestId:crypto.randomUUID(),items:[{productId,quantity:1}],...extra});
const coupon={code:'SAVE10',enabled:true,kind:'Percent',value:10,minimum:1000,expires:'',scope:'product',targetProduct:1,usageLimit:1};
for(const price of [999.99,1000,1000.01])test('R53 R54 R56 campaign '+price,async()=>{
 const {x,req,get,settings,b}=await init(),p=await get('products',{...product,price},'POST'),data={version:(await settings()).version,coupons:[coupon],popup};
 const post=(path,body)=>x.api('/stores/'+slug+'/'+path,'POST',body);
 await get('marketing',data);assert.equal((await req('marketing',data)).code,409);
 for(let flag of [false,true]){let click=await post('traffic',{analyticsConsent:flag,campaignClick:'SAVE10'});assert.equal(click.data?.recorded,flag,JSON.stringify(click).slice(0,120))}
 const body=order(p.id,price+100,{couponCode:'SAVE10'});
 assert.ok((await post('orders',{...body,couponCode:'OLD'})).code>=400);
 let z=await post('orders',body);if(price<1000){assert.ok(z.code>=400);return}
 assert.equal(z.code,200,JSON.stringify(z.data).slice(0,115));assert.ok((await post('orders',{...body,requestId:crypto.randomUUID()})).code>=400);
 let [row]=await get('campaign-report?from=2001-01-01&code=save10');assert.partialDeepStrictEqual(row,{redemptions:1,clicks:1,conversion:100,discount:100,orderValue:price+100});
 assert.equal((await get('campaign-report?to=2000-01-01'))[0].redemptions,0);
 assert.equal((await req('campaign-report?from=2026-02-31')).code,400);
 assert.equal((await get('campaign-report?code=SAVE10',undefined,'GET',b)).length,0)
});
test('R60 gift ledger, over, invalid, replay and remaining balance',async()=>{
 const {x,req,get,b}=await init(),p=await get('products',product,'POST'),issue=value=>get('gift-cards',{value,requestId:crypto.randomUUID()},'POST'),pay=giftCardCode=>x.api('/stores/'+slug+'/orders','POST',order(p.id,0,{giftCardCode}));
 for(let value of [0,-1,1000000.01])assert.equal((await req('gift-cards',{value,requestId:crypto.randomUUID()},'POST')).code,400);
 for(let value of [1,699.99,700,701,1400]){let c=await issue(value);let z=await pay(c.code);if(value>=700)assert.equal(z.code,200,JSON.stringify(z.data).slice(0,90));else assert.equal(z.code,409);assert.equal((await get('gift-cards/'+c.id)).balance,value>=700?value-700:value);assert.ok((await req('gift-cards/'+c.id,undefined,'GET',b)).code>=400)}
 assert.equal((await pay('INVALID')).code,409)
});
test('R59 referral, self, duplicate, commission click and refund',()=>{
 const a={uid:'a',referralCode:'AAAA'},b={uid:'b'},s={orders:[],customerAccounts:[a,b],growth:{config:{enabled:true,affiliateEnabled:true,startedAt:'2020-01-01'},referrals:{},ledger:[],affiliates:[{code:'A',status:'Active'}]}};
 const refer=u=>customerGrowth(s,u,{operation:'refer',code:'AAAA'});assert.throws(()=>refer(a));refer(b);assert.throws(()=>refer(b));
 s.orders.push({id:1,customerUid:'b',status:'Delivered',isCod:true,subtotal:1000,createdAt:new Date().toISOString()});reconcileGrowth(s);reconcileGrowth(s);assert.equal(s.growth.ledger.length,2);assert.equal(s.growth.ledger[0].points,10);s.orders[0].refunds=[{amount:1000}];reconcileGrowth(s);reconcileGrowth(s);assert.equal(s.growth.ledger.reduce((n,l)=>n+l.points,0),0);
 const event={id:crypto.randomUUID(),code:'A'};recordAffiliateClick(s,event);recordAffiliateClick(s,event);assert.equal(s.growth.affiliates[0].clickCount,1)
});
for(const path of ['settings','products','marketing-providers','marketing-automation','growth','affiliates','campaign-report','abandoned','gift-cards','market-commerce','market-rules','payment-providers','couriers/catalog','subscribers','search-console','search-analytics'])test('restricted '+path,async()=>{
 const {req,x}=await init();assert.equal((await req(path)).code,200);for(const token of ['invalid',x.executive])assert.ok([401,403].includes((await req(path,undefined,'GET',token)).code));
});

import {checkout,seed} from "../checkout-service/engine.mjs";
import {marketTotals,convertedEstimate,saveMarket} from "../checkout-service/marketRules.mjs";
import {marketingAction,runMarketing,queueRecovery} from "./marketingAutomation.mjs";
test("gift expiry invalid, last valid day and following day",async()=>{
 const {get,req,x}=await init(),p=await get("products",product,"POST");
 const issue=expires=>req("gift-cards",{requestId:crypto.randomUUID(),value:1400,expires},"POST");
 for(const day of ["2019-02-01","2099-02-30","invalid"])assert.equal((await issue(day)).code,400);
 const today=new Date().toISOString().slice(0,10),c=await issue(today);assert.equal(c.data.expires,today);
 const pay=()=>x.api('/stores/'+slug+'/orders','POST',order(p.id,0,{giftCardCode:c.data.code}));
 assert.equal((await pay()).code,200);const now=Date.now;try{Date.now=()=>now()+86400000;assert.equal((await pay()).code,409)}finally{Date.now=now}assert.equal((await get('gift-cards/'+c.data.id)).balance,700)
});
test('R55 R57 R58 opted in email and SMS, no duplicate or disabled reminder',async()=>{
 const {env,a}=await setup({plan:"Apex"});Object.assign(env,{MARKETING_EMAIL_FROM:"qa@example.test",MARKETING_EMAIL_TOKEN:"test",MARKETING_SMS_TOKEN:"test",MARKETING_SMS_FROM:"Test"});
 a.subscribers=[{email:"in@example.test",marketingConsent:true},{email:"out@example.test",marketingConsent:true,unsubscribed:true}];
 const send=b=>marketingAction(env,a,"POST",b),list=async()=>(await marketingAction(env,a,"GET",{})).jobs;
 const old=global.fetch,calls=[];global.fetch=async(u,opts)=>{calls.push(JSON.parse(opts.body));return Response.json({id:'test'})};
 try{
 await send({action:'campaign',subject:'Tea',message:'Tea today',channel:'email',due:new Date().toISOString()});await runMarketing(env,async()=>a);assert.deepEqual(calls[0].to,['in@example.test']);
 for(const delay of [29,1441])await assert.rejects(send({action:'settings',recovery:true,delay,message:'Return'}));
 const settings=recovery=>send({action:'settings',recovery,delay:30,message:'Return'});
 await settings(true);for(const action of ['eligible','optout','disabled','completed']){
 const r={id:crypto.randomUUID(),smsConsent:true,phone:'+923000000000',updatedAt:new Date(Date.now()-3600000).toISOString()};a.abandonedCheckouts=[r];await settings(true);await queueRecovery(env,a,r);await queueRecovery(env,a,r);if(action==='optout')r.smsConsent=false;if(action==='disabled')await settings(false);if(action==='completed')a.orders.push({requestId:r.id});
 env.DB.db.exec("UPDATE marketing_jobs SET due=0 WHERE status='Pending'");await runMarketing(env,async()=>a);await runMarketing(env,async()=>a)}
 assert.equal(calls.length,2);assert.equal((await list()).filter(j=>j.status==='Cancelled').length,3);
 }finally{global.fetch=old}
});
test("R57 saved cart, COD recovery once",async()=>{
 const {x,get}=await init(),p=await get("products",product,"POST"),o=order(p.id,700);
 const post=(path,body)=>x.api("/stores/"+slug+"/"+path,"POST",body);
 const save=consent=>post('abandoned',{id:o.requestId,phone:o.phone,items:o.items,consent});
 assert.equal((await save(false)).code,400);assert.equal((await save(true)).data.saved,true);
 assert.equal((await get('abandoned')).length,0);const now=Date.now;try{Date.now=()=>now()+1801000;assert.equal((await get('abandoned')).length,1)}finally{Date.now=now}let first=await post('orders',o);assert.equal(first.code,200);assert.equal((await post('orders',o)).data.id,first.data.id);
 assert.equal((await save(true)).data.saved,false);assert.equal((await get('abandoned')).length,0)
});
test('E2E12 discount, coupon, points, gift card, referral, commission once',async()=>{
 const {a}=await setup({plan:'Apex'});let state={...seed(),stores:[a],nextOrder:1};a.products=[{...product,id:1,price:1000,salePrice:900,promoKind:'Percent',promoValue:10,promoLabel:'Special',published:true,version:1}];
 a.config.coupons=[{...coupon,minimum:0}];a.config.discountPolicy={stack:true,loyalty:true};
 a.giftCards=[{id:"test",enabled:true,code:"CARD",balance:1000}];a.growth={config:{enabled:true,redeem:true,minimum:1,pointCents:100,startedAt:"2020-01-01",affiliateEnabled:true},ledger:[{key:"opening",uid:"buyer",points:20}],referrals:{buyer:'ref'},affiliates:[{code:"AFF",status:"Active",uid:"other",kind:"percent",rate:5}]};
 const input=order(1,0,{customerUid:"buyer",couponCode:'SAVE10',redeemPoints:10,giftCardCode:"CARD",affiliateCode:"AFF"});const o=checkout(a,state,input);assert.equal(o.couponDiscount,90);assert.equal(o.loyaltyPoints,10);assert.equal(o.giftCardAmount,1000);assert.equal(o.affiliateCommission,40);assert.equal(checkout(a,state,input).id,o.id);assert.equal(a.giftCards[0].balance,0);o.status="Delivered";reconcileGrowth(a);assert.ok(a.growth.ledger.some(r=>r.uid==='ref'&&r.points===50))
});
test('R61 R62 AED thresholds, tax, pickup, disabled and weight',()=>{
 const [r]=saveMarket({version:0},{country:"AE",name:"UAE",enabled:true,shippingEnabled:true,pickup:true,pickupAddress:"Test store",base:100,extraKg:50,includedKg:5,freeShipping:true,freeMinimum:1000,taxRate:5,taxShipping:false,maxKg:5,weightTiers:[{upToKg:5,fee:100}],displayCurrency:"AED",exchangeRate:.013});
 for(const n of [99999,100000,100001])for(const grams of [4999,5000,5001]){let fn=()=>marketTotals([r],"AE","delivery",true,grams,n,0);if(grams>5000)assert.throws(fn);else assert.deepEqual(fn(),{shipping:n<100000?10000:0,tax:5000})}
 assert.equal(marketTotals([r],"AE","pickup",true,5000,99999,0).shipping,0);assert.throws(()=>marketTotals([{...r,enabled:false}],"AE","delivery",true,1,1,0));assert.match(convertedEstimate(r,1000),/13/)
});

test("R53 R54 timed promotion before, at and after expiry and invalid target",async()=>{
 const {get,x,settings}=await init(),p=await get("products",{...product,price:1000},"POST");
 await get('marketing',{version:(await settings()).version,coupons:[{...coupon,starts:'2030-01-01',expires:'2030-01-02',automatic:true}],popup});
 const now=Date.now;try{for(let [iso,valid] of [["2029-12-31T18:59:59Z",false],["2029-12-31T19:00:00Z",true],["2030-01-02T18:59:59Z",true],["2030-01-02T19:00:00Z",false],["2030-01-02T19:00:01Z",false]]){
 Date.now=()=>Date.parse(iso);const z=await x.api("/stores/"+slug+"/coupon","POST",{code:"SAVE10",items:[{productId:p.id,quantity:1}]});assert.equal(z.code===200,valid,iso+JSON.stringify(z).slice(0,85))
 }}finally{Date.now=now}
});
test("R62 international COD order tax and converted estimate",async()=>{
 const {a}=await setup({plan:'Apex'});let state={...seed(),stores:[a],nextOrder:1};a.products=[{...product,id:1,salePrice:500,published:true,version:1}];
 saveMarket(a,{country:"AE",name:"UAE",enabled:true,shippingEnabled:true,pickup:false,pickupAddress:"",base:100,extraKg:50,includedKg:5,freeShipping:false,freeMinimum:0,taxRate:5,taxShipping:false,maxKg:10,weightTiers:[{upToKg:2,fee:100},{upToKg:5,fee:250}],displayCurrency:"AED",exchangeRate:.013});
 const o=checkout(a,state,order(1,625,{country:"AE",city:"Dubai"}));assert.equal(o.total,625);assert.equal(a.products[0].stock,10)
});
import {createBooking,trackPostEx} from './postex.mjs';
import {preferences} from './marketingWorkflows.mjs';
import {queueWorkflows} from './marketingAutomation.mjs';
test("R61 reject retry book and track by identity",async()=>{
 let n=0;const send=async()=>++n===1?new Response("",{status:503}):Response.json({statusCode:'200',dist:{trackingNumber:'TEST-123',transactionStatus:'Delivered'}});
 assert.equal(await createBooking('synthetic',{},send),null);const id=await createBooking('synthetic',{},send);assert.equal(id,'TEST-123');assert.equal((await trackPostEx('synthetic',id,send)).status,"Delivered");await assert.rejects(trackPostEx('synthetic','OTHER',send));
});
test('R58 trigger once, rerun, opt out and disable',async()=>{
 const {a,env}=await setup({plan:'Apex'});env.MARKETING_EMAIL_FROM='x@example.test';env.MARKETING_EMAIL_TOKEN="synthetic";const acct={uid:'one',email:'a@example.test'};a.customerAccounts=[acct];
 const rules=enabled=>marketingAction(env,a,'POST',{action:'workflows',workflows:{birthday:{enabled:false},winback:{enabled:false,days:60},welcome:{enabled,subject:'Hello',message:'Welcome'}}});
 await rules(true);const prefs=email=>preferences(a,acct,{},{operation:"save",email,sms:false,birthday:""});prefs(true);const old=global.fetch;let n=0;global.fetch=async()=>{n++;return Response.json({id:'synthetic'})};
 try{for(let k=0;k<2;k++){await Promise.all([queueWorkflows(env,a),queueWorkflows(env,structuredClone(a))]);await Promise.all([runMarketing(env,async()=>a),runMarketing(env,async()=>structuredClone(a))])}assert.equal(n,1);prefs(false);await rules(false);await queueWorkflows(env,a);await runMarketing(env,async()=>a);assert.equal(n,1)}finally{global.fetch=old}
});
test("gateway role and tenant separation across configured, disabled and removed",async()=>{
 const {get,b,req,x}=await init();let body={action:"save",adapterId:"stripe",name:"Stripe",environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"}};
 await get("payment-providers",body);let [row]=await get('payment-providers');
 for(const token of [x.executive,b,"invalid"]){await req("payment-providers",{action:"remove",id:row.id},"PUT",token);assert.equal((await get("payment-providers")).length,1)}
 await get('payment-providers',{action:'remove',id:row.id});await get('payment-providers',{action:'remove',id:row.id});assert.equal((await get('payment-providers')).length,0)
});
