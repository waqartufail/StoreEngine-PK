import {setup} from './delegated.mjs';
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
 global.fetch=async url=>{if(url.endsWith('/token')){tokens++;return Response.json({refresh_token:"refresh",access_token:"test",expires_in:tokens===1?-1:3600,scope:"https://www.googleapis.com/auth/webmasters.readonly"})}if(url.endsWith('/sites'))return Response.json({siteEntry:[{siteUrl:property,permissionLevel:'siteOwner'}]});if(mode===2)throw Error('offline');return Response.json(mode?{}:{rows:[{clicks:3}]})};
 const post=(action,opts={})=>searchConsole(env,a,'POST',{action,property,keywords:['tea'],...opts});
 try{await post('connect',{code:'test'});assert.equal((await searchConsole(env,b,'GET',{})).connected,false);await post("test");assert.ok(tokens>=2);await assert.rejects(post('report',{property:'other'}));await post('keywordSettings',{save:true});for(let k of ['keywords','report']){mode=0;assert.equal((await post(k)).rows[0].clicks,3);mode=1;assert.deepEqual((await post(k)).rows,[]);mode=2;await assert.rejects(post(k))}mode=0;await post('disconnect');await assert.rejects(post('report'))}finally{global.fetch=orig}
});

for(const p of gatewayCatalog)test('gateway '+p.name,async()=>{
 const {x,req,get,b}=await init(),env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:crypto.randomUUID()};
 const record={adapterId:p.id,environment:'sandbox',credentialVault:'synthetic',requestedEnabled:true};
 assert.equal(executableProvider(record,env),p.id==='safepay');assert.equal(gatewaySupportsMarket(p.id,'PK','PKR'),p.id==='safepay');assert.equal(executableProvider({...record,environment:'live'},env),false);
 const body={action:"save",adapterId:p.id,name:p.id==='custom'?'Example gateway':p.name,environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"}};
 const z=await req('payment-providers',body);assert.equal(z.code,200,JSON.stringify(z.data).slice(0,115));let rows=await get('payment-providers');assert.equal(rows.length,1);assert.equal(rows[0].adapterId,p.id);assert.equal((await get('payment-providers',undefined,'GET',b)).length,0);assert.equal(rows[0].enabled,false);
 await get('payment-providers',{action:'remove',id:rows[0].id});assert.equal((await get('payment-providers')).length,0)
});
