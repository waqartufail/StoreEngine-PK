// Certification policy: fail closed until full coverage and authoritative evidence exist.
// Checklist completion is not proof of connectivity.
export const certificatePolicies=Object.freeze([
{id:"home",title:"Buildzy Workspace Manager",modules:["home"],gate:"manual"},
{id:"products",title:"Buildzy Product Master",modules:["products"],gate:"manual"},
{id:"sales",title:"Buildzy Order Manager",modules:["sales"],gate:"manual"},
{id:"customers",title:"Buildzy Customer Relationship Manager",modules:["customers"],gate:"manual"},
{id:"design",title:"Buildzy Store Designer",modules:["launch","design"],gate:"manual"},
{id:"channels",title:"Buildzy Commerce Integration Specialist",modules:["channels"],gate:"channel",perProvider:true},
{id:"seo",title:"Buildzy Search Engine Optimizer",modules:["seo"],gate:"seo"},
{id:"marketing",title:"Buildzy Marketing Manager",modules:["marketing"],gate:"manual"},
{id:"shipping",title:"Buildzy Shipping & Tax Manager",modules:["shipping"],gate:"courier"},
{id:"payments",title:"Buildzy Payment Integration Specialist",modules:["payments"],gate:"payment",perProvider:true},
{id:"analytics",title:"Buildzy Analytics & Reporting Specialist",modules:["analytics"],gate:"analytics"},
{id:"domains",title:"Buildzy Front End Deployment Connector",modules:["domains"],gate:"domain"},
{id:"developers",title:"Buildzy Developer",modules:["developers"],gate:"developer"},
{id:"settings",title:"Buildzy Store Manager",modules:["settings"],gate:"manual"}
]);
// No module has passed the exhaustive screen/locale audit yet. Do not infer
// readiness from the existence of a short guide or from arbitrary client keys.
export const approvedCertificationCoverage=Object.freeze({});
export function certificationEnvironment(value){
 const env=String(value||"").trim().toLowerCase();
 return ({dev:"DEV",development:"DEV",qa:"QA",prod:"PROD",production:"PROD"})[env]||"UNVERIFIED";
}
export function evaluateCertification({policy,coverage,steps,verification,environment}){
 const env=certificationEnvironment(environment);
 const required=coverage?.requiredSteps;
 const coverageReady=coverage?.audited===true&&Array.isArray(required)&&required.length>0&&new Set(required).size===required.length;
 const completed=coverageReady?required.filter(k=>steps?.[k]===true).length:0;
 const checklistReady=coverageReady&&completed===required.length;
 const verificationReady=policy.gate==="manual"||(
 verification?.authoritative===true&&verification?.passed===true&&
 verification?.gate===policy.gate&&verification?.environment===env&&
 typeof verification?.checkedAt==="string"&&Number.isFinite(Date.parse(verification.checkedAt))&&
 Date.parse(verification.checkedAt)<=Date.now()
 );
 const blockers=[];
 if(env==="UNVERIFIED")blockers.push("Environment not verified");
 if(!coverageReady)blockers.push("Full manual coverage audit pending");
 else if(!checklistReady)blockers.push("Required checklist incomplete");
 if(!verificationReady)blockers.push("Actual connectivity verification pending");
 return {eligible:!blockers.length,environment:env,completed,total:coverageReady?required.length:null,blockers};
}
