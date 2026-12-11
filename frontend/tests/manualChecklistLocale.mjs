import assert from "node:assert/strict";
import {manualLanguages,normalizeManualLanguage,manualLanguageTag,manualDirection,buildGuideLocalePlan,acceptGuideTranslations,resolveGuideLocale,checklistLabels} from "../src/manualChecklistLocale.mjs";
import {manualScreenInventory,resolveManualGuideMapping} from "../src/manualCertificationCoverage.mjs";
import {baseManualGuides} from "../src/baseManualGuides.mjs";
import {extraGuides} from "../src/manualGuideContent.mjs";
import {fullProductManual} from "../src/productManualFull.mjs";
import {marketplaceManual} from "../src/marketplaceManualFull.mjs";
import {paymentCertificationGuides} from "../src/paymentCertificationGuides.mjs";
import {certificationProviders} from "../../checkout-service/manualCertification.mjs";
import {translatePublicSteps} from "../src/manualGuideLocales.mjs";
const langs=Object.keys(manualLanguages);
assert.equal(langs.length,8);
assert.equal(normalizeManualLanguage("__proto__"),"en");
assert.equal(normalizeManualLanguage(null),"en");
assert.equal(manualLanguageTag("roman"),"ur-Latn");
assert.equal(manualDirection("ur"),"rtl");assert.equal(manualDirection("ar"),"rtl");assert.equal(manualDirection("fr"),"ltr");
for(const lang of langs)assert.deepEqual(Object.keys(checklistLabels(lang)),Object.keys(checklistLabels("en")));
const coverage=Object.fromEntries(langs.map(lang=>[lang,{slots:0,offline:0,fallback:0}]));
const cases=manualScreenInventory.map(({screen})=>({screen,provider:""})).concat(certificationProviders.payments.map(provider=>({screen:"payments",provider})),certificationProviders.channels.map(provider=>({screen:"commerceChannels",provider})),[{screen:"commerceChannels",provider:"meta"}]);
for(const {screen,provider} of cases){
 const details=screen==="products"?fullProductManual:screen==="commerceChannels"?marketplaceManual[provider||"shared"]:screen==="payments"&&provider?paymentCertificationGuides[provider]:[];
 const steps=details.length?details.map(d=>({en:d.title})):baseManualGuides[screen]||extraGuides[screen].map(en=>({en}));
 const mapping=resolveManualGuideMapping(screen,provider,screen==="payments"&&provider?"test-id":"",screen==="payments"&&provider?"sandbox":"");
 const english=buildGuideLocalePlan({steps,details,mapping,lang:"en"});
 assert.equal(english.identity.length,mapping.steps.length);
 assert.equal(resolveGuideLocale(english).fallbackCount,0);
 for(const lang of langs){
  const plan=buildGuideLocalePlan({steps,details,mapping,lang});
  assert.deepEqual(plan.identity,english.identity);
  assert.deepEqual(plan.slots.map(s=>[s.id,s.en]),english.slots.map(s=>[s.id,s.en]));
  assert.equal(new Set(plan.slots.map(s=>s.id)).size,plan.slots.length);
  const fallback=resolveGuideLocale(plan);
  if(screen==='commerceChannels')assert.ok(Object.entries(fallback.text).filter(([id])=>id.startsWith('step:')||id.startsWith('rule:')).every(([,t])=>t.source==='authored'), 'Missing offline marketplace heading or criterion: '+provider+'/'+lang);
  if(["products","details","warehouses","dashboard","orders","payments","shipping","designer","analyticsSeo","searchConsole","aiCenter"].includes(screen))assert.equal(fallback.fallbackCount,0,"Offline core guide locale missing: "+screen+"/"+lang+" "+Object.entries(fallback.text).filter(([,t])=>t.source==="english-fallback").map(([k,t])=>k+" "+t.original).join("; "));
  coverage[lang].slots+=plan.slots.length;coverage[lang].offline+=plan.slots.length-fallback.fallbackCount;coverage[lang].fallback+=fallback.fallbackCount;
  assert.equal(fallback.fallbackCount,0,"Offline "+lang+" missing: "+screen+"/"+provider+" "+Object.entries(fallback.text).filter(([,t])=>t.source==="english-fallback").map(([k,t])=>k+" "+t.original).join("; "));
  if(screen==="payments"&&provider)assert.equal(fallback.fallbackCount,0,"Offline payment locale missing: "+provider+"/"+lang+" "+Object.entries(fallback.text).filter(([,t])=>t.source==="english-fallback").map(([k,t])=>k+" "+t.original).join("; "));
  assert.equal(Object.keys(fallback.text).length,english.slots.length);
  assert.ok(Object.values(fallback.text).every(s=>s.text&&s.language));
  const result=acceptGuideTranslations(plan,plan.requests.map(r=>"TEST:"+r.id));
  const translated=resolveGuideLocale(plan,result);
  assert.equal(translated.machineCount,plan.requests.length);
  assert.equal(resolveGuideLocale(english,result).machineCount,0);
  if(plan.requests.length)assert.throws(()=>acceptGuideTranslations(plan,[]));
 }
}
const example=buildGuideLocalePlan({lang:"fr",steps:[{en:"Example"}]});
assert.throws(()=>acceptGuideTranslations(example,[""]));
assert.equal(resolveGuideLocale(example).text["step:0"].language,"en");
assert.equal(resolveGuideLocale(example,acceptGuideTranslations(example,["Exemple"])).text["step:0"].language,"fr");
const previous=globalThis.Translator;
let destroyed=false;
try{
 globalThis.Translator={availability:async()=>"available",create:async()=>({translate:async s=>"T:"+s,destroy:()=>{destroyed=true}})};
 assert.deepEqual(await translatePublicSteps(["a","b","c","d","e"],"fr"),["T:a","T:b","T:c","T:d","T:e"]);
 assert.equal(destroyed,true);
 await assert.rejects(translatePublicSteps(["a"],"roman"));
 globalThis.Translator={availability:async()=>"unavailable",create:async()=>{throw Error("must not create")}};
 await assert.rejects(translatePublicSteps(["a"],"ar"),/Language unavailable/);
}finally{if(previous===undefined)delete globalThis.Translator;else globalThis.Translator=previous;}
for(const lang of langs){assert.equal(coverage[lang].slots,coverage.en.slots,"Slot parity: "+lang);assert.equal(coverage[lang].offline,coverage[lang].slots,"Full offline coverage: "+lang);assert.equal(coverage[lang].fallback,0,"No fallback: "+lang);}
console.log("CERT-09-G authored text coverage: "+JSON.stringify(coverage));
console.log("CERT-09-G: eight-locale identity and ordered fallback/translation assertions for "+cases.length+" guide scopes passed.");
