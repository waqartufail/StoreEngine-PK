// Certification policy: fail closed until full coverage and authoritative evidence exist.
// Checklist completion is not proof of connectivity.
export const certificatePolicies=Object.freeze([
{id:"home",title:"Buildzy Workspace Excellence",modules:["home"],gate:"manual"},
{id:"products",title:"Buildzy Product Master",modules:["products"],gate:"manual"},
{id:"sales",title:"Buildzy Sales & Customer Manager",modules:["sales","customers"],gate:"manual"},
{id:"design",title:"Buildzy Store Designer",modules:["launch","design"],gate:"manual"},
{id:"channels",title:"Buildzy Commerce Integration Specialist",modules:["channels"],gate:"channel",perProvider:true},
{id:"seo",title:"Buildzy Search Engine Optimizer",modules:["seo"],gate:"seo"},
{id:"marketing",title:"Buildzy Growth Marketing Specialist",modules:["marketing"],gate:"manual"},
{id:"shipping",title:"Buildzy Fulfillment & Tax Specialist",modules:["shipping"],gate:"courier"},
{id:"payments",title:"Buildzy Payment Integration Specialist",modules:["payments"],gate:"payment",perProvider:true},
{id:"analytics",title:"Buildzy Analytics & Reporting Specialist",modules:["analytics"],gate:"analytics"},
{id:"domains",title:"Buildzy Front End Deployment Connector",modules:["domains"],gate:"domain"},
{id:"developers",title:"Buildzy Developer",modules:["developers"],gate:"developer"}
]);
// No module has passed the exhaustive screen/locale audit yet. Do not infer
// readiness from the existence of a short guide or from arbitrary client keys.
export const approvedCertificationCoverage=Object.freeze({});
// Explicit DEV-only pilot for the existing Product Master learning checklist.
// This is not an exhaustive control/locale audit and must never authorize PROD.
export const devProductChecklist=Object.freeze({testPilot:true,requiredSteps:Object.freeze([
 ...Array.from({length:11},(_,i)=>"cert09-v1-products:"+i),"details:0","details:1","warehouses:0"
])});
export function certificationCoverageFor(policy,environment){
 return approvedCertificationCoverage[policy.key]||(environment==="DEV"&&policy.key==="products"&&policy.gate==="manual"?devProductChecklist:null);
}
export function certificationEnvironment(value){
 const env=String(value||"").trim().toLowerCase();
 return ({dev:"DEV",development:"DEV",qa:"QA",prod:"PROD",production:"PROD"})[env]||"UNVERIFIED";
}
export function evaluateCertification({policy,coverage,steps,verification,environment}){
 const env=certificationEnvironment(environment);
 const required=coverage?.requiredSteps;
 const pilot=policy.gate==="manual"&&((env==="DEV"&&policy.key==="products"&&coverage===devProductChecklist)||(["DEV","QA"].includes(env)&&coverage?.testPilot===true&&coverage?.policyKey===policy.key));
 const coverageReady=(coverage?.audited===true&&!coverage?.testPilot||pilot)&&Array.isArray(required)&&required.length>0&&new Set(required).size===required.length&&required.every(k=>typeof k==="string"&&k.trim()===k&&k.length>0);
 const completed=coverageReady?required.filter(k=>steps&&Object.hasOwn(steps,k)&&steps[k]===true).length:0;
 const checklistReady=coverageReady&&completed===required.length;
 const verificationReady=policy.gate==="manual"||(
 verification?.authoritative===true&&verification?.passed===true&&
 verification?.gate===policy.gate&&verification?.environment===env&&
 verification?.policyKey===policy.key&&(!policy.perProvider||verification?.provider===policy.provider)&&
 typeof verification?.checkedAt==="string"&&Number.isFinite(Date.parse(verification.checkedAt))&&
 Date.parse(verification.checkedAt)<=Date.now()
 );
 const blockers=[];
 if(env==="UNVERIFIED")blockers.push("Environment not verified");
 if(!coverageReady)blockers.push("Full manual coverage audit pending");
 else if(!checklistReady)blockers.push("Required checklist incomplete");
 if(!verificationReady)blockers.push("Actual connectivity verification pending");
 return {eligible:!blockers.length,environment:env,completed,total:coverageReady?required.length:null,percent:coverageReady?Math.floor(completed*100/required.length):null,remaining:coverageReady?required.length-completed:null,coverageReady,checklistReady,verificationReady,missingSteps:coverageReady?required.filter(k=>!(steps&&Object.hasOwn(steps,k)&&steps[k]===true)):[],blockers,testPilot:pilot};
}

export const certificationProviders=Object.freeze({channels:Object.freeze(["amazon","tiktok","facebook","instagram","google","ebay","daraz"]),payments:Object.freeze(["safepay","jazzcash","easypaisa","stripe","paypal","adyen","razorpay","paytabs","payu","cashfree","telr","hyperpay","moyasar"])});
export const certificationCatalog=Object.freeze(certificatePolicies.flatMap(policy=>policy.perProvider?certificationProviders[policy.id].map(provider=>({...policy,provider,key:policy.id+":"+provider})): [{...policy,provider:"",key:policy.id}]));
