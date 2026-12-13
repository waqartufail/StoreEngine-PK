import assert from "node:assert/strict";
import {manualScreenInventory,candidateCertificationCoverage,assertManualCertificationInventory,resolveManualGuideMapping,manualGuideProgressKey} from "../src/manualCertificationCoverage.mjs";
import {paymentCertificationGuides} from "../src/paymentCertificationGuides.mjs";
import {marketplaceManual} from "../src/marketplaceManualFull.mjs";
import {certificationProviders,approvedCertificationCoverage} from "../../checkout-service/manualCertification.mjs";
const inventory=assertManualCertificationInventory();
assert.equal(inventory.screens,manualScreenInventory.length);
assert.equal(inventory.certificates,30);
assert.deepEqual(inventory.missingProviderGuides,[]);
for(const id of certificationProviders.payments){
 const guide=paymentCertificationGuides[id];
 assert.deepEqual(guide.map(s=>s.id),["availability","configuration","credentials","save","verify"]);
 for(const s of guide)assert.ok(s.fields.length&&s.fields.every(f=>f.name&&f.en&&f.roman&&f.example));
 const mapped=candidateCertificationCoverage["payments:"+id].screens.find(s=>s.provider===id);
 assert.deepEqual(mapped.steps.map(s=>s.id),guide.map(s=>"payments:"+id+":v1:"+s.id));
}
for(const id of certificationProviders.channels)assert.ok(marketplaceManual[id]?.length);
assert.notEqual(marketplaceManual.facebook.at(-1).title,marketplaceManual.instagram.at(-1).title);
for(const c of Object.values(candidateCertificationCoverage)){
 assert.equal(c.audited,false);
 assert.ok(c.screens.every(s=>s.steps.every(step=>step.mandatoryCandidate&&step.completionRule)));
 assert.ok(!Object.hasOwn(approvedCertificationCoverage,c.policyKey),"Unaudited guide must not unlock issuance");
}
console.log("CERT-09-B/C: validated "+inventory.screens+" mapped screens, "+inventory.certificates+" certificate scopes, all provider guides; issuance remains gated.");

for(const screen of manualScreenInventory){
 const mapping=resolveManualGuideMapping(screen.screen);
 assert.ok(mapping.steps.length,screen.screen);
 assert.equal(new Set(mapping.steps.map(s=>s.progressKey)).size,mapping.steps.length);
 assert.ok(mapping.steps.every(s=>/^[A-Za-z0-9_-]{1,80}(?::[A-Za-z0-9_-]{1,80})?:[0-9]{1,2}$/.test(s.progressKey)));
}
const product=resolveManualGuideMapping("products");
assert.equal(product.steps.length,11);
assert.ok(product.steps.every(s=>s.progressKey.startsWith("cert09-v1-products:")&&s.fieldMappings.length));
for(const provider of certificationProviders.payments){
 const a=resolveManualGuideMapping("payments",provider,"provider-a","sandbox");
 const b=resolveManualGuideMapping("payments",provider,"provider-b","sandbox");
 assert.equal(a.steps.length,5);
 assert.ok(a.steps.every((s,i)=>s.progressKey==="cert09-pay-sandbox:provider-a:"+i&&s.progressKey!==b.steps[i].progressKey));
 assert.equal(manualGuideProgressKey("payments",provider,0,""),null);
}
assert.notEqual(manualGuideProgressKey("commerceChannels","facebook",0),manualGuideProgressKey("commerceChannels","instagram",0));
assert.equal(resolveManualGuideMapping("unknown"),null);
assert.equal(manualGuideProgressKey("payments","__proto__",0,"provider-a"),null);
assert.equal(manualGuideProgressKey("products","",99),null);
console.log("CERT-09-B: all screen mappings resolve to valid persisted keys; provider instances isolated; expanded product progress versioned.");

const modes=new Set(["review","practice","conditional","external"]);
for(const row of manualScreenInventory){
 const mapped=resolveManualGuideMapping(row.screen);
 for(const step of mapped.steps){
  const rule=step.mandatoryRule;
  assert.equal(rule.required,true);
  assert.equal(rule.liveActionRequired,false);
  assert.ok(modes.has(rule.actionMode));
  assert.equal(rule.externalEvidenceRequired,rule.actionMode==="external");
  assert.ok(rule.acceptance.length>10);
  assert.equal(step.completionRule,rule.acceptance);
  assert.equal(step.mandatoryCandidate,Boolean(row.certificatePolicy));
 }
}
for(const c of Object.values(candidateCertificationCoverage)){
 for(const screen of c.screens)for(const step of screen.steps){
  assert.ok(step.mandatoryRule.required&&step.mandatoryCandidate);
  assert.equal(step.mandatoryRule.liveActionRequired,false);
 }
}
assert.equal(resolveManualGuideMapping("domainPayment").steps[1].mandatoryRule.actionMode,"conditional");
assert.equal(resolveManualGuideMapping("plan"),null);assert.equal(resolveManualGuideMapping("plans").steps[2].mandatoryRule.actionMode,"conditional");
assert.equal(resolveManualGuideMapping("payments","stripe","provider-a","sandbox").steps[4].mandatoryRule.actionMode,"external");
assert.equal(resolveManualGuideMapping("commerceChannels","facebook").steps.at(-1).mandatoryRule.actionMode,"external");
console.log("CERT-09-C: required learning criteria validated for all mapped screens and providers; live actions not required; issuance remains gated.");
