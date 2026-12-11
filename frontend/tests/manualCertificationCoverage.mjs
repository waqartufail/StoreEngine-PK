import assert from "node:assert/strict";
import {manualScreenInventory,candidateCertificationCoverage,assertManualCertificationInventory} from "../src/manualCertificationCoverage.mjs";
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
