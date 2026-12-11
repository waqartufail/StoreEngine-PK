// DEV-only Product Master pilot: no fake marks, no automatic production approval.
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {certificationCatalog,approvedCertificationCoverage,certificationCoverageFor,devProductChecklist,evaluateCertification} from "../../checkout-service/manualCertification.mjs";
import {candidateCertificationCoverage} from "../src/manualCertificationCoverage.mjs";
import {issueEligibleCertificates,certificationStatus,certificateDocument} from "../../cloudflare/certificationRegistry.mjs";
import {updateManualProgress,readManualProgress} from "../../cloudflare/manualProgress.mjs";
const policy=certificationCatalog.find(p=>p.key==="products");
const keys=candidateCertificationCoverage.products.screens.flatMap(s=>s.steps.map(t=>t.progressKey));
assert.deepEqual(keys,devProductChecklist.requiredSteps);
assert.equal(keys.length,14);
assert.deepEqual(approvedCertificationCoverage,{});
const dbSql=new DatabaseSync(":memory:");
const prepare=(sql,args=[])=>({bind:(...values)=>prepare(sql,values),run:async()=>dbSql.prepare(sql).run(...args),all:async()=>({results:dbSql.prepare(sql).all(...args)}),first:async()=>dbSql.prepare(sql).get(...args)||null,execute:()=>/^SELECT\b/i.test(sql)?{results:dbSql.prepare(sql).all(...args)}:dbSql.prepare(sql).run(...args)});
const db={prepare,async batch(statements){dbSql.exec("BEGIN");try{const r=statements.map(s=>s.execute());dbSql.exec("COMMIT");return r;}catch(e){dbSql.exec("ROLLBACK");throw e;}}};
const a={id:101,adminName:"Test Recipient",name:"Test Store",adminEmail:"test@example.com"},b={...a,id:202};
const dev={FIREBASE_PROJECT_ID:"buildzy-dev",PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev"};
const qa={FIREBASE_PROJECT_ID:"buildzy-qa",PAGES_ORIGIN:"https://storeengine-qa-web.pages.dev"};
const prod={FIREBASE_PROJECT_ID:"buildzy-prod",PAGES_ORIGIN:"https://example.com",CERTIFICATION_ENVIRONMENT:"PROD"};
try{
 for(const key of keys.slice(0,11))await updateManualProgress(db,a,{key,completed:true});
 assert.equal(evaluateCertification({policy,coverage:devProductChecklist,steps:await readManualProgress(db,a),environment:"DEV"}).completed,11);
 assert.deepEqual(await issueEligibleCertificates(db,dev,a,await readManualProgress(db,a)),[]);
 for(const key of keys.slice(11))await updateManualProgress(db,a,{key,completed:true});
 const marks=await readManualProgress(db,a);
 assert.equal(Object.keys(marks).length,14);
 assert.equal(evaluateCertification({policy,coverage:devProductChecklist,steps:marks,environment:"PROD"}).eligible,false);
 assert.equal(certificationCoverageFor(policy,"QA"),null);
 const qaIds=await issueEligibleCertificates(db,qa,a,marks,{},"ur","products");
 assert.equal(qaIds.length,1);assert.match(qaIds[0],/^BZ-QA-/);
 assert.equal((await certificateDocument(db,qa,a,qaIds[0],"en")).language,"ur");
 assert.deepEqual(await issueEligibleCertificates(db,qa,a,marks,{},"fr","products"),[]);
 assert.deepEqual(await issueEligibleCertificates(db,prod,a,marks),[]);
 assert.deepEqual(await issueEligibleCertificates(db,dev,b,await readManualProgress(db,b)),[]);
 assert.equal(dbSql.prepare("SELECT COUNT(*) n FROM certification_registry").get().n,1);
 const ids=await issueEligibleCertificates(db,dev,a,marks);
 assert.equal(ids.length,1);
 assert.match(ids[0],/^BZ-DEV-/);
 assert.deepEqual(await issueEligibleCertificates(db,dev,a,marks),[]);
 const status=await certificationStatus(db,dev,a);
 assert.equal(status.policies.find(p=>p.key==="products").issued.id,ids[0]);
 assert.ok(status.policies.filter(p=>p.key!=="products").every(p=>!p.eligible));
 assert.equal((await certificateDocument(db,dev,a,ids[0])).testOnly,true);
 assert.equal(dbSql.prepare("SELECT COUNT(*) n FROM certification_email_outbox").get().n,2);
 await assert.rejects(certificateDocument(db,dev,b,ids[0]),{status:404});
 dbSql.prepare("UPDATE certification_registry SET revoked_at=? WHERE id=?").run("2026-12-11",ids[0]);
 assert.deepEqual(await issueEligibleCertificates(db,dev,a,marks),[]);
 assert.equal((await certificationStatus(db,dev,a)).policies.find(p=>p.key==="products").eligible,false);
 for(const p of certificationCatalog.filter(p=>p.gate==="manual"&&p.key!=="products")){
 const required=candidateCertificationCoverage[p.key].screens.flatMap(s=>s.steps.filter(t=>t.mandatoryRule.required).map(t=>t.progressKey));
 for(const environment of [dev,qa]){
 const complete=Object.fromEntries(required.map(k=>[k,true]));
 const incomplete={...complete,[required[0]]:false};
 assert.deepEqual(await issueEligibleCertificates(db,environment,b,incomplete,{},"en",p.key),[]);
 const ids=await issueEligibleCertificates(db,environment,b,complete,{},"en",p.key);assert.equal(ids.length,1,p.key);
 assert.deepEqual(await issueEligibleCertificates(db,prod,b,complete,{},"en",p.key),[]);
 }
 }
 console.log("CERT-09/11 DEV Product Master: exact 14 saved marks, retrospective issuance, duplicate protection, tenant isolation and QA issuance and PROD protection passed.");
}finally{dbSql.close();}
