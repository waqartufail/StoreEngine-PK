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



test("R074 R075 traffic, consent and duplicate visits",async()=>{
 const {settings,x,req,get,b}=await init(),s=await settings(),brand=s.brand,h=brand.homepage||{};
 const consent={enabled:true,title:"Your choice",message:"Confirm consent",background:"#ffffff",color:"#222222",buttonBackground:"#24462d",buttonColor:"#ffffff",allowLabel:"Allow analytics",denyLabel:"Essential only"};
 await get("brand",{...brand,version:s.version,homepage:{...h,advancedStore:{...h.advancedStore,consent}}});
 const path="/stores/qa02-alpha/traffic",visit=(id,analyticsConsent=true)=>x.api(path,"POST",{id,analyticsConsent});
 const first=crypto.randomUUID();assert.equal((await visit(first,false)).data.recorded,false);
 assert.equal((await get("traffic")).current,0);assert.equal((await visit("unknown")).code,400);
 for(const id of [first,first,crypto.randomUUID()])assert.ok((await visit(id)).code<300);
 const t=await get("traffic");assert.equal(t.current,2);assert.equal(t.maximum,2);assert.equal(t.days.at(-1).visits,2);assert.equal((await get("traffic",undefined,"GET",b)).current,0)
});
test("R087 PWA stale session, push settings and length boundaries",async()=>{
 const {login,get,req}=await init(),second=await login("a"),path="mobile-app";
 const before=await get(path),save={...before,enabled:true,pushEnabled:true,name:"A".repeat(80),shortName:"Q".repeat(24)};
 for(const invalid of [{name:"X".repeat(81)},{shortName:"X".repeat(25)},{themeColor:"invalid"}])assert.equal((await req(path,{...save,...invalid})).code,400);
 await get(path,save,"PUT",second);assert.equal((await req(path,save)).code,409);const after=await get(path);assert.equal(after.name,save.name);assert.ok(after.pushEnabled);
 await get(path,{...after,pushEnabled:false});assert.equal((await get(path,undefined,"GET",second)).pushEnabled,false)
});
test("R085 duplicate staff writes, invalid invites and quota",async()=>{
 const {get,req}=await init("Momentum"),p="staff-access",write=async body=>req(p,{confirm:true,revision:(await get(p)).revision,...body});
 const role={action:"SaveRole",name:"Inventory test",permissions:["inventory.read"]},rev=(await get(p)).revision;
 const saved=await write(role);assert.equal(saved.code,200);
 assert.equal((await write({...role,revision:rev})).code,409);
 const invite=email=>write({action:"Invite",name:"QA staff",email,roleId:saved.data.roles.find(x=>x.name===role.name).id});
 for(const email of ["","invalid"])assert.equal((await invite(email)).code,400);
 for(let i=1;i<=4;i++)assert.equal((await invite("q"+i+"@example.com")).code,i===4?409:200)
});