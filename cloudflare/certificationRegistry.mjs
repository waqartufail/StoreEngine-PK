import {certificateLanguages,defaultCertificateLanguage,certificateLocale,issuedCertificateLocale} from "../checkout-service/certificateLocales.mjs";
import {candidateCertificationCoverage} from "../frontend/src/manualCertificationCoverage.mjs";
import {manualLearningProgress} from "./manualLearningProgress.mjs";
import {readManualProgress} from "./manualProgress.mjs";
import {certificationCatalog,evaluateCertification,certificationCoverageFor} from "../checkout-service/manualCertification.mjs";
export function certificateEnvironment(env){
 const id=env.FIREBASE_PROJECT_ID,origin=env.PAGES_ORIGIN;
 if(id==="buildzy-dev"&&origin==="https://storeengine-dev-web.pages.dev")return "DEV";
 if(id==="buildzy-qa"&&origin==="https://storeengine-qa-web.pages.dev")return "QA";
 // Production must be configured explicitly; never infer it from unknown deployment.
 if(env.CERTIFICATION_ENVIRONMENT==="PROD"&&id&&!["buildzy-dev","buildzy-qa"].includes(id)&&origin)return "PROD";
 return "UNVERIFIED";
}
export async function initCertificates(db){
 await db.batch([
 db.prepare("CREATE TABLE IF NOT EXISTS manual_guide_progress (store_id INTEGER NOT NULL, step_key TEXT NOT NULL, PRIMARY KEY(store_id,step_key))"),
 db.prepare("CREATE TABLE IF NOT EXISTS certification_registry (id TEXT PRIMARY KEY, store_id INTEGER NOT NULL, policy_key TEXT NOT NULL, environment TEXT NOT NULL, title TEXT NOT NULL, provider TEXT NOT NULL, recipient TEXT NOT NULL, store_name TEXT NOT NULL, issued_at TEXT NOT NULL, revoked_at TEXT, UNIQUE(store_id,policy_key,environment))"),
 db.prepare("CREATE TABLE IF NOT EXISTS certification_issued_language (certificate_id TEXT PRIMARY KEY, language TEXT NOT NULL)"),
 db.prepare("CREATE TABLE IF NOT EXISTS certification_email_outbox (certificate_id TEXT PRIMARY KEY, store_id INTEGER NOT NULL, email TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Pending', attempts INTEGER NOT NULL DEFAULT 0, next_attempt INTEGER NOT NULL DEFAULT 0)")
 ]);
}
function effectiveCoverage(policy,environment){
 const existing=certificationCoverageFor(policy,environment);
 if(existing||policy.gate!=="manual"||!["DEV","QA"].includes(environment))return existing;
 const candidate=candidateCertificationCoverage[policy.key];
 if(!candidate?.screens?.length||candidate.missingGuides.length)return null;
 const required=candidate.screens.flatMap(s=>s.steps.filter(t=>t.mandatoryRule?.required).map(t=>t.progressKey));
 if(!required.length||required.some(k=>!k))return null;
 return {testPilot:true,policyKey:policy.key,requiredSteps:[...new Set(required)]};
}
export async function certificationStatus(db,env,shop,steps=null,state=null,language=defaultCertificateLanguage){
 const locale=certificateLocale(language);
 await initCertificates(db);
 if(!steps)steps=await readManualProgress(db,shop);
 const environment=certificateEnvironment(env);
 const rows=await db.prepare("SELECT r.*, COALESCE(l.language,'en') AS language FROM certification_registry r LEFT JOIN certification_issued_language l ON l.certificate_id=r.id WHERE r.store_id=? AND r.environment=? ORDER BY r.issued_at DESC").bind(shop.id,environment).all();
 const issued=(rows.results||[]).map(row=>({...row,title:issuedCertificateLocale(row.language).titles[certificationCatalog.find(p=>p.key===row.policy_key)?.id]||row.title}));
 const learningProgress=state?manualLearningProgress(state,shop,steps):null;
 const identityReady=Boolean(String(shop.adminName||"").trim()&&String(shop.brand?.name||shop.name||"").trim()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(shop.adminEmail||shop.email||"").trim()));
 const policies=certificationCatalog.map(policy=>{
  const eligibility=evaluateCertification({policy,coverage:effectiveCoverage(policy,environment),steps,verification:null,environment});
  const row=issued.find(r=>r.policy_key===policy.key);
  const blockers=[...eligibility.blockers,...(!identityReady?["Recipient, store name or email missing"]:[]),...(row?.revoked_at?["Certificate revoked"]:[])];
  return {...policy,localizedTitle:locale.titles[policy.id],...eligibility,eligible:blockers.length===0,blockers,issued:row&&!row.revoked_at?row:null};
 });
 return {environment,issued,recipient:shop.adminName||"",store:shop.brand?.name||shop.name||"",learningProgress,certificateLanguage:locale.language,defaultCertificateLanguage,certificateLanguages,certificateDirection:locale.dir,policies};
}
// Only trusted server code may supply verified evidence, never request bodies.
// Coverage remains closed until approved canonical guide requirements are registered.
export async function issueEligibleCertificates(db,env,shop,steps,verificationByKey={},language=defaultCertificateLanguage,policyKey=null){
 const environment=certificateEnvironment(env);
 const issuedLanguage=issuedCertificateLocale(language).language;
 const email=String(shop.adminEmail||shop.email||"").trim();
 const recipient=String(shop.adminName||"").trim(),name=String(shop.brand?.name||shop.name||"").trim();
 if(!recipient||!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return [];
 const issued=[];
 for(const policy of certificationCatalog){
 if(policyKey&&policy.key!==policyKey)continue;
 const result=evaluateCertification({policy,coverage:effectiveCoverage(policy,environment),steps,verification:verificationByKey[policy.key],environment});
 if(!result.eligible)continue;
 await initCertificates(db);
 const id="BZ-"+environment+"-"+crypto.randomUUID(),now=new Date().toISOString();
 await db.batch([
 db.prepare("INSERT OR IGNORE INTO certification_registry(id,store_id,policy_key,environment,title,provider,recipient,store_name,issued_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(id,shop.id,policy.key,environment,policy.title,policy.provider,recipient,name,now),
 db.prepare("INSERT OR IGNORE INTO certification_issued_language(certificate_id,language) SELECT id,? FROM certification_registry WHERE id=?").bind(issuedLanguage,id),
 db.prepare("INSERT OR IGNORE INTO certification_email_outbox(certificate_id,store_id,email) SELECT id,store_id,? FROM certification_registry WHERE id=?").bind(email,id)
 ]);
 const row=await db.prepare("SELECT id FROM certification_registry WHERE id=?").bind(id).first();if(row)issued.push(id);
 }
 return issued;
}

// CERT-12: only an existing, non-revoked certificate belonging to the session
// tenant and current deployment can be rendered. No client supplied names,
// policy, dates, provider or environment; no issuance side effects.
export async function certificateDocument(db,env,shop,id,language){
 if(language!==undefined)issuedCertificateLocale(language);
 const fail=(message,status)=>{throw Object.assign(new Error(message),{status});};
 const environment=certificateEnvironment(env);
 if(environment==="UNVERIFIED")fail("Certificate environment not verified.",409);
 if(!Number.isSafeInteger(shop?.id)||shop.id<=0)fail("Authorized store required.",403);
 if(typeof id!=="string"||!/^BZ-(DEV|QA|PROD)-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))fail("Certificate unavailable.",404);
 await initCertificates(db);
 const row=await db.prepare("SELECT r.*,COALESCE(l.language,'en') AS language FROM certification_registry r LEFT JOIN certification_issued_language l ON l.certificate_id=r.id WHERE r.id=? AND r.store_id=? AND r.environment=? AND r.revoked_at IS NULL").bind(id,shop.id,environment).first();
 if(!row||row.environment!==environment||row.id!==id||!row.id.startsWith("BZ-"+environment+"-"))fail("Certificate unavailable.",404);
 const locale=issuedCertificateLocale(row.language);
 const policy=certificationCatalog.find(p=>p.key===row.policy_key);
 if(!policy||policy.provider!==row.provider||!row.recipient||!row.store_name||!Number.isFinite(Date.parse(row.issued_at)))fail("Certificate record requires review.",409);
 return {id:row.id,policyKey:policy.key,policyId:policy.id,provider:row.provider,recipient:row.recipient,store:row.store_name,issuedAt:row.issued_at,environment,language:locale.language,dir:locale.dir,title:locale.titles[policy.id],testOnly:environment!=="PROD",issuer:"Buildzy",verificationUrl:certificateVerificationUrl(env,row.id)};
}

export function certificateVerificationUrl(env,id){
 const url=new URL("/api/cert",env.PAGES_ORIGIN);
 if(url.protocol!=="https:"||url.username||url.password)throw Object.assign(Error("Certificate verification origin unavailable."),{status:409});
 url.searchParams.set("id",id);
 return url.href;
}
// Public ID lookup deliberately omits merchant names, email and store identifiers.
// It confirms record status, not possession of a PDF or third-party endorsement.
export async function verifyCertificateId(db,env,id){
 const environment=certificateEnvironment(env);
 if(environment==="UNVERIFIED")throw Object.assign(Error("Certificate verification unavailable."),{status:503});
 if(typeof id!=="string"||!/^BZ-(DEV|QA|PROD)-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)||!id.startsWith("BZ-"+environment+"-"))return {status:"not-found"};
 await initCertificates(db);
 const row=await db.prepare("SELECT id,policy_key,environment,provider,issued_at,revoked_at FROM certification_registry WHERE id=? AND environment=?").bind(id,environment).first();
 if(!row)return {status:"not-found"};
 const policy=certificationCatalog.find(p=>p.key===row.policy_key&&p.provider===row.provider);
 if(!policy||!Number.isFinite(Date.parse(row.issued_at)))return {status:"unavailable"};
 return {status:row.revoked_at?"revoked":environment==="PROD"?"issued":"test-only",id:row.id,title:policy.title,provider:row.provider,issuedAt:row.issued_at,environment,issuer:"Buildzy",testOnly:environment!=="PROD"};
}
