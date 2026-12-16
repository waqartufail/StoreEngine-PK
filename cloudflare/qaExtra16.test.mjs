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


for(const [channel,host] of Object.entries({ebay:"auth.sandbox.ebay.com",amazon:"sellercentral.amazon.com",tiktok:"services.tiktokshop.com",daraz:"auth.daraz.com",meta:"www.facebook.com"}))test(channel+" simulated discovery, replay and disconnect",async()=>{
 const {x,a,login,req,get}=await init(),b=await login("a"),callback="https://example.test/back";
 x.env.MARKETING_ENCRYPTION_SECRET=crypto.randomUUID();
 for(const [key,v] of Object.entries({AUTHORIZE_URL:"https://"+host+"/auth",CALLBACK:callback,CLIENT_ID:"123456789012",CLIENT_SECRET:crypto.randomUUID(),RUNAME:"test",SCOPES:"test",APPLICATION_ID:"test"}))x.env["OAUTH_"+channel.toUpperCase()+"_"+key]=v;

 const post=(action,fields={})=>get("marketplace-oauth",{channel,action,confirm:true,...fields},"POST");
 const start=await post("start"),old=globalThis.fetch,now=Math.floor(Date.now()/1000);
 const tokens={access_token:"secret_access_token",refresh_token:"secret_refresh_token",expires_in:7200,refresh_expires_in:90000,user_type:0,access_token_expire_in:now+7200,refresh_token_expire_in:now+90000,open_id:"456",account_id:"456"};
 globalThis.fetch=async url=>{
 const u=new URL(url),p=u.pathname;
 if(p.endsWith("debug_token"))return Response.json({data:{is_valid:true,app_id:"123456789012",type:"USER",user_id:"456",scopes:["business_management","catalog_management"],expires_at:now+3600}});
 if(p.endsWith("businesses"))return Response.json({data:[{id:"1",name:"QA"}]});
 if(p.includes("catalogs"))return Response.json({data:[{id:"23456789",name:"Catalog"}]});
 if(p.includes("marketplaceParticipations"))return Response.json({payload:[{marketplace:{id:"ATVPDKIKX0DER",countryCode:"US",name:"US"},participation:{isParticipating:true}}]});
 if(p.includes("/shops"))return Response.json({code:0,data:{shops:[{id:"123456789012",cipher:"testshop",name:"UK",region:"GB"}]}});
 if(p.includes('permissions'))return Response.json({success:true});
 return Response.json({code:0,...tokens,data:tokens})
 };
 try{
 let cb=callback+"?state="+start.state+"&code=test&spapi_oauth_code=test&selling_partner_id=seller";
 const result=await (await import("./marketplaceOAuth.mjs")).oauthAction(x.env,x.a,{action:"complete",channel,confirm:true,callback:cb,region:"na"},a,"https://example.test/");
 if(["amazon","tiktok","meta"].includes(channel)){assert.equal(result.discovery.shops.length,1);await post("selectShop",{shopId:result.discovery.shops[0].id})}
 const read=async(token=a)=>(await get("marketplace-oauth",undefined,"GET",token)).providers.find(x=>x.channel===channel);
 const row=await read(b);assert.ok(row.connected);assert.ok(!JSON.stringify(row).includes(tokens.refresh_token));
 assert.equal((await req("marketplace-oauth",{channel,action:"complete",callback:cb,confirm:true},"POST")).code,409);
 await post("disconnect",{revision:row.revision});assert.equal((await read()).connected,false)
 }finally{globalThis.fetch=old}
});
test("Google synthetic service account reload, rate limit, retry, remove",async()=>{
 const {x,b,req,get}=await init();x.env.MARKETING_ENCRYPTION_SECRET=crypto.randomUUID();
 const {generateKeyPairSync}=await import("node:crypto"),pem=generateKeyPairSync("rsa",{modulusLength:2048}).privateKey.export({format:"pem",type:"pkcs8"});
 const productRow=await get("products",{...product,imageUrl:"https://example.com/tea.jpg",description:"Tea"},"POST");
 const path="google-merchant",settings={account:"123456789012",source:"12345",label:"PK",language:"en",credentials:JSON.stringify({type:"service_account",client_email:"qa@test.iam.gserviceaccount.com",private_key:pem})};
 await get(path,settings);assert.ok((await get(path)).configured);const other=await req(path,undefined,"GET",b);assert.ok(other.code===403||other.data.configured===false);
 const old=globalThis.fetch;let count=0;globalThis.fetch=async(url,o)=>{if(new URL(url).hostname==="oauth2.googleapis.com")return Response.json({access_token:"synthetic_token",expires_in:3600});count++;return count===1?new Response(null,{status:429}):Response.json({...JSON.parse(o.body),name:"accounts/123456789012/productInputs/tea"})};
 try{for(const status of ["Rejected","Accepted"])assert.equal((await get(path,{confirm:true,ids:[productRow.id]},"POST")).results[0].status,status);await get(path,{clear:true});assert.equal((await get(path)).configured,false)}finally{globalThis.fetch=old}
});