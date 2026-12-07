import test from "node:test";
import assert from "node:assert/strict";
import {globalMarkets,registrationMarkets,saveGlobalMarket,requireRegistrationMarket,newStoreApproval,markVerifiedForApproval,requireStoreActivation} from "../checkout-service/globalMarkets.mjs";
test("only supported market opens registration; closing does not alter existing stores",()=>{
 const state={stores:[{status:"Active",plan:"Lifetime"}]};
 const rows=globalMarkets(state);assert.equal(rows.find(r=>r.country==="PK").storeCount,1);
 assert.throws(()=>saveGlobalMarket(state,{...rows.find(r=>r.country==="AE"),registrationOpen:true}),/not certified/);
 saveGlobalMarket(state,{...rows[0],registrationOpen:false});assert.deepEqual(registrationMarkets(state),[]);assert.equal(state.stores[0].status,"Active");
 assert.throws(()=>requireRegistrationMarket(state,"PK"),/not available/);assert.doesNotThrow(()=>requireStoreActivation(state,state.stores[0]));
});
test("registration never starts trial; email verified is not approval",()=>{
 const state={stores:[]},shop={businessCountry:"PK"};
 newStoreApproval(shop,false);assert.equal(shop.status,"AwaitingVerification");assert.throws(()=>requireStoreActivation(state,shop),/verify/);
 assert.equal(markVerifiedForApproval(shop),true);assert.equal(shop.status,"Pending");assert.equal(shop.plan,"");assert.equal(shop.expiresAt,null);
 assert.doesNotThrow(()=>requireStoreActivation(state,shop));newStoreApproval(shop,true);assert.equal(shop.status,"Pending");assert.equal(shop.expiresAt,null);
});
