import assert from "node:assert/strict";
import {recordAffiliateClick,affiliateAdmin} from "./growth.mjs";
const shop={orders:[],growth:{config:{affiliateEnabled:true},affiliates:[{code:"A",status:"Active"}],ledger:[],referrals:{}}};
assert.equal(recordAffiliateClick(shop,{code:"A",id:"session-1234567890"}).recorded,true);
recordAffiliateClick(shop,{code:"A",id:"session-1234567890"});
assert.equal(affiliateAdmin(shop,{},"GET").affiliates[0].clicks,1);
assert.equal(recordAffiliateClick(shop,{code:"B",id:"session-1234567890"}).recorded,false);
assert.equal(affiliateAdmin(shop,{},"GET").affiliates[0].clickSessions,undefined);
