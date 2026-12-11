import assert from "node:assert/strict";
import {certificateLanguages,defaultCertificateLanguage,requireCertificateLanguage,certificateLocale,certificateDirection} from "../../checkout-service/certificateLocales.mjs";
import {certificatePolicies,certificationCatalog,approvedCertificationCoverage} from "../../checkout-service/manualCertification.mjs";
import {manualLanguages} from "../src/manualChecklistLocale.mjs";
import {certificationStatus} from "../../cloudflare/certificationRegistry.mjs";
assert.deepEqual(Object.keys(certificateLanguages),["en","ur","ar","hi","fr","es","zh"]);
assert.equal(defaultCertificateLanguage,"en");
assert.equal(requireCertificateLanguage(),"en");
assert.equal(Object.keys(manualLanguages).length,8);
assert.equal(manualLanguages.roman,"Roman Urdu");
assert.ok(!Object.hasOwn(certificateLanguages,"roman"));
for(const bad of ["roman","ur-Latn","Roman Urdu","en-US","__proto__","constructor","",null,12,{}]){
 assert.throws(()=>requireCertificateLanguage(bad),{status:400});
 assert.throws(()=>certificateLocale(bad),{status:400});
}
const keys=certificationCatalog.map(p=>p.key);
for(const language of Object.keys(certificateLanguages)){
 const locale=certificateLocale(language);
 assert.equal(locale.language,language);
 assert.equal(locale.dir,["ar","ur"].includes(language)?"rtl":"ltr");
 assert.equal(certificateDirection(language),locale.dir);
 for(const k of ["heading","presentedTo","store","previewNotice","environment","tagline","previewLabel","achievement"])assert.ok(locale[k]?.trim(),language+":"+k);
 for(const policy of certificatePolicies){
  assert.ok(locale.titles[policy.id]?.trim());
  assert.ok(locale.captions[policy.id]?.trim());
  if(language==="en")assert.equal(locale.titles[policy.id],policy.title);
 }
 assert.deepEqual(certificationCatalog.map(p=>p.key),keys);
}
assert.equal(keys.length,30);
assert.equal(Object.keys(approvedCertificationCoverage).length,0);
const inaccessibleDb={batch(){throw Error("Invalid language must be rejected before database access");}};
await assert.rejects(certificationStatus(inaccessibleDb,{}, {id:1},null,null,"roman"),{status:400});
// Stub DB for the status endpoint's metadata only, not issuance.
const db={batch:async()=>[],prepare:()=>({bind:()=>({all:async()=>({results:[]})})})};
const status=await certificationStatus(db,{}, {id:1},{},null,"ur");
assert.equal(status.certificateLanguage,"ur");
assert.equal(status.defaultCertificateLanguage,"en");
assert.equal(status.certificateDirection,"rtl");
assert.deepEqual(status.certificateLanguages,certificateLanguages);
assert.deepEqual(status.policies.map(p=>p.key),keys);
assert.ok(status.policies.every(p=>!p.eligible&&p.localizedTitle));
console.log("CERT-09-G/12: seven certificate locales, Roman Urdu rejection, eight Manual Guide locales and stable certificate identity assertions passed.");
