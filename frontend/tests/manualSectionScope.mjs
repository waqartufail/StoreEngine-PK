import assert from "node:assert/strict";
import {manualSectionScope,sectionLearningProgress,guideScreenName} from "../src/manualSectionScope.mjs";
import {manualScreenInventory,resolveManualGuideMapping,assertManualCertificationInventory} from "../src/manualCertificationCoverage.mjs";
import {manualLearningProgress} from "../../cloudflare/manualLearningProgress.mjs";
const state={globalMarkets:[{country:"PK",paymentGateways:["safepay","stripe"],marketplaces:["amazon"]}]};
const shop={id:1,businessCountry:"PK",paymentProviders:[{id:"a",adapterId:"safepay",name:"Safepay A",environment:"sandbox"},{id:"b",adapterId:"safepay",name:"Safepay B",environment:"live"},{id:"c",adapterId:"stripe",name:"Stripe",environment:"sandbox"}]};
const steps=Object.fromEntries([...Array.from({length:11},(_,i)=>"cert09-v1-products:"+i),"details:0","details:1","warehouses:0"].map(k=>[k,true]));
const data=manualLearningProgress(state,shop,steps);
for(const screen of manualScreenInventory){
 const result=sectionLearningProgress(data,screen.screen);
 assert.equal(result.moduleId,screen.module);
 assert.ok(result.screens.every(r=>r.module===screen.module));
 assert.ok(result.certificates.every(r=>result.certificateKeys.includes(r.key)));
 assert.ok(!Object.hasOwn(result,"overall"));
 assert.ok(!Object.hasOwn(result,"modules"));
}
for(const screen of ["products","details","warehouses"]){
 const scoped=sectionLearningProgress(data,screen);
 assert.equal(scoped.moduleName,"Products");
 assert.deepEqual(scoped.screens.map(r=>r.screen),["products","details","warehouses"]);
 assert.deepEqual(scoped.certificates.map(r=>r.key),["products"]);
 assert.equal(scoped.module.completed,14);
 assert.equal(scoped.module.total,14);
 assert.equal(scoped.module.percent,100);
 assert.equal(scoped.certificates[0].percent,100);
 assert.equal(scoped.current.screen,screen);
}
assert.equal(guideScreenName("products"),"Product Addition");
assert.equal(guideScreenName("details"),"Product Detail");
assert.equal(guideScreenName("warehouses"),"Warehouse");
assert.equal(manualSectionScope("unknown"),null);
assert.equal(sectionLearningProgress(data,"unknown"),null);
assert.equal(sectionLearningProgress(null,"products"),null);
assert.deepEqual(sectionLearningProgress(data,"profile").certificates,[]);
const p=sectionLearningProgress(data,"payments","safepay","a");
assert.equal(p.module,null);assert.deepEqual(p.screens,[]);
assert.deepEqual(p.certificates.map(r=>r.key),["payments:safepay"]);
assert.deepEqual(p.certificates[0].instances,[]);
assert.equal(p.certificates[0].total,10); // shared steps + exact instance, not both Safepay configurations
assert.deepEqual(sectionLearningProgress(data,"payments","safepay","other").certificates,[]);
assert.deepEqual(sectionLearningProgress(data,"commerceChannels","facebook").certificates.map(r=>r.key),["channels:facebook"]);
assert.deepEqual(sectionLearningProgress(data,"commerceChannels","meta").certificates.map(r=>r.key),["channels:facebook","channels:instagram"]);
assert.equal(sectionLearningProgress(data,"commerceChannels","shared").certificates.length,7);
assert.deepEqual(data.screens.map(r=>r.screen),manualScreenInventory.map(r=>r.screen));
assert.equal(data.screens.length,assertManualCertificationInventory().screens);
const plansScope=sectionLearningProgress(data,"plans");
assert.equal(plansScope.moduleId,"home");assert.equal(plansScope.current.total,3);assert.equal(plansScope.current.completed,0);
assert.deepEqual(plansScope.screens.map(r=>r.screen),["dashboard","plan","plans"]);
assert.deepEqual(resolveManualGuideMapping("plans").steps.map(s=>s.progressKey),["plans:0","plans:1","plans:2"]);
assert.equal(data.certificates.length,30);
console.log("Manual Guide scope: all "+data.screens.length+" screens, Plans checklist, isolated Products 14/14 progress and provider instance filtering passed.");
