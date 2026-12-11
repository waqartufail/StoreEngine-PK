// CERT-09-G: locale changes affect presentation only, never checklist identity.
export const manualLanguages=Object.freeze({en:"English",ur:"اردو",roman:"Roman Urdu",ar:"العربية",hi:"हिन्दी",fr:"Français",es:"Español",zh:"中文"});
export const normalizeManualLanguage=value=>Object.hasOwn(manualLanguages,value)?value:"en";
export const manualLanguageTag=lang=>lang==="roman"?"ur-Latn":normalizeManualLanguage(lang);
export const manualDirection=lang=>["ur","ar"].includes(lang)?"rtl":"ltr";
const nonempty=value=>typeof value==="string"&&value.trim().length>0;
export function buildGuideLocalePlan({steps,details=[],mapping=null,lang="en"}){
 lang=normalizeManualLanguage(lang);
 const slots=[];
 const add=(id,en,authored)=>{
  if(!nonempty(en))return;
  const native=lang==="en"?en:nonempty(authored)&&authored!==en?authored:null;
  slots.push({id,en,native});
 };
 const identity=steps.map((step,i)=>{
  const mapped=mapping?.steps?.[i];
  return {id:mapped?.id||"guide-step-"+i,progressKey:mapped?.progressKey||null};
 });
 steps.forEach((step,i)=>{
  const d=details[i],rule=mapping?.steps?.[i]?.mandatoryRule;
  add("step:"+i,step.en,d?d.titles?.[lang]:step[lang]);
  if(rule)add("rule:"+i,rule.acceptance,rule.translations?.[lang]);
  (d?.fields||[]).forEach((field,j)=>add("field:"+i+":"+j,field.en,field[lang]));
 });
 const missing=slots.filter(s=>s.native===null);
 const requests=lang==="roman"?[]:missing.map(({id,en})=>({id,en}));
 const signature=JSON.stringify({lang,identity,slots:slots.map(({id,en,native})=>[id,en,native])});
 return {lang,identity,slots,requests,signature};
}
// Strict length/order validation. A translation is never interpreted as a key or rule.
export function acceptGuideTranslations(plan,values){
 if(!Array.isArray(values)||values.length!==plan.requests.length||values.some(v=>!nonempty(v)))throw Error("Incomplete guide translation");
 return {signature:plan.signature,values:Object.fromEntries(plan.requests.map((r,i)=>[r.id,values[i]]))};
}
export function resolveGuideLocale(plan,result=null){
 const accepted=result?.signature===plan.signature?result.values:null;
 const text=Object.fromEntries(plan.slots.map(s=>{
  const translated=accepted&&Object.hasOwn(accepted,s.id)&&nonempty(accepted[s.id])?accepted[s.id]:null;
  return [s.id,{text:s.native||translated||s.en,language:s.native||translated?manualLanguageTag(plan.lang):"en",source:s.native?"authored":translated?"machine":"english-fallback",original:s.en}];
 }));
 return {text,fallbackCount:Object.values(text).filter(s=>s.source==="english-fallback").length,machineCount:Object.values(text).filter(s=>s.source==="machine").length};
}
