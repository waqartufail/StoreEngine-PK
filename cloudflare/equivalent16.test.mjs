import test from "node:test";import assert from "node:assert/strict";import {DatabaseSync} from "node:sqlite";import {marketplaceMerchant,marketplaceExecutive,assertMarketplaceGrant,marketplacePublisher} from "./appMarketplace.mjs";import {developerManagement,exchangeDeveloperCode,pkceChallenge} from "./developerEcosystem.mjs";import {apiManagement,authenticatePublicApi} from "./publicApi.mjs";
class DB{constructor(){this.sql=new DatabaseSync(":memory:");}prepare(s){const self=this;const wrap=a=>({bind(...b){return wrap(b);},async run(){return {meta:self.sql.prepare(s).run(...a)};},async first(){return self.sql.prepare(s).get(...a)||null;},async all(){return {results:self.sql.prepare(s).all(...a)};}});return wrap([]);}async batch(rows){this.sql.exec("BEGIN");try{const out=[];for(const r of rows)out.push(await r.run());this.sql.exec("COMMIT");return out;}catch(e){this.sql.exec("ROLLBACK");throw e;}}}
test("R078 X02 X03 wrong listing, missing consent scope, stale revision and exact expiry",async()=>{const db=new DB(),publisher={id:1},merchant={id:2},now=Date.now(),manage=(s,b={},method="POST",at=now)=>marketplaceMerchant(db,s,method,{...b,confirm:true},at,[{kind:"bank",label:"Bank",enabled:true}]),exec=(b,at=now)=>marketplaceExecutive(db,"POST",{...b,confirm:true},at);try{const sub=await manage(publisher,{operation:"submit",name:"Recurring ERP",description:"Monthly",category:"Orders",version:"1",redirectUri:"https://erp.example.com/callback",scopes:["products.read"],price:500,termDays:30});await exec({operation:"listing",listingId:sub.id,revision:1,status:"Published",reason:""});await manage(merchant,{operation:"purchase",listingId:sub.id,reference:"initial-123",paymentMethod:"bank"});const i=(await manage(merchant,{},"GET")).installs[0];await exec({operation:"payment",id:i.id,revision:i.revision,status:"Approved"});const b={operation:"install",listingId:sub.id,revision:2,scopes:["products.read"]};
 for(const patch of [{listingId:crypto.randomUUID()},{scopes:["orders.write"]},{revision:1}])await assert.rejects(()=>manage(merchant,{...b,...patch}));
 const app=await manage(merchant,b),expires=now+30*86400000;
 const clock=Date.now;try{Date.now=()=>expires-1;await assertMarketplaceGrant(db,app.appId,merchant.id);
 for(const d of [0,1]){Date.now=()=>expires+d;await assert.rejects(()=>assertMarketplaceGrant(db,app.appId,merchant.id),/expired/)}
 }finally{Date.now=clock}
 }finally{db.sql.close()}
});
import {cleanAdvancedStore} from "../checkout-service/advancedStore.mjs";
test("R075 X02 invalid consent and defaults",()=>{
 const v=cleanAdvancedStore({consent:{enabled:"yes",title:123,message:[],background:"broken",denyLabel:" "}}).consent;
 assert.equal(v.enabled,false);assert.equal(v.title,"Cookie preferences");assert.equal(v.background,"#ffffff");assert.equal(v.denyLabel,"Essential only");
 assert.ok(cleanAdvancedStore({consent:{enabled:true}}).consent.enabled)
});
test("R075 X03 field bounds",()=>{
 for(const [k,limit] of Object.entries({title:160,message:600,allowLabel:48,denyLabel:48}))for(const n of [1,limit-1,limit,limit+1])assert.equal(cleanAdvancedStore({consent:{[k]:"t".repeat(n)}}).consent[k].length,Math.min(n,limit));
});
import {merchantInput,insertMerchantProduct} from './googleMerchant.mjs';
test("R088 T04 offer reconciliation exact PKR micros, response identity and mismatch review",async()=>{
 const c={language:"en",label:"PK",account:"123",source:"456"};
 const input=merchantInput({id:"15",price:"100.01 PKR",availability:"in_stock"},7,c);
 assert.deepEqual(input.productAttributes.price,{amountMicros:"100010000",currencyCode:"PKR"});assert.equal(input.offerId,"buildzy-7-15");
 for(const [offerId,status] of [["buildzy-7-15","Accepted"],["buildzy-8-15","Review"]]){
 const result=await insertMerchantProduct(c,input,"fake",async()=>Response.json({...input,offerId,name:"accounts/123/productInputs/test"}));assert.equal(result.status,status)}
});