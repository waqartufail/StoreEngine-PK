import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {certificateDocument,initCertificates,verifyCertificateId} from "../../cloudflare/certificationRegistry.mjs";
import {certificateLanguages,issuedCertificateLocale} from "../../checkout-service/certificateLocales.mjs";
import {certificationCatalog} from "../../checkout-service/manualCertification.mjs";
const sql=new DatabaseSync(":memory:");
const prepare=(query,args=[])=>({bind:(...values)=>prepare(query,values),run:async()=>sql.prepare(query).run(...args),first:async()=>sql.prepare(query).get(...args)||null});
const db={prepare,async batch(statements){sql.exec("BEGIN");try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec("COMMIT");return results;}catch(e){sql.exec("ROLLBACK");throw e;}}};
const dev={FIREBASE_PROJECT_ID:"buildzy-dev",PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev"};
const qa={FIREBASE_PROJECT_ID:"buildzy-qa",PAGES_ORIGIN:"https://storeengine-qa-web.pages.dev"};
const id="BZ-DEV-11111111-1111-4111-8111-111111111111",shop={id:101};
const unavailable={status:404};
try{
 await initCertificates(db);
 await assert.rejects(certificateDocument(db,dev,shop,id),unavailable);
 const insert=sql.prepare("INSERT INTO certification_registry(id,store_id,policy_key,environment,title,provider,recipient,store_name,issued_at) VALUES(?,?,?,?,?,?,?,?,?)");
 insert.run(id,shop.id,"payments:safepay","DEV","Buildzy Payment Integration Specialist","safepay","علی Sharma","测试 Store","2026-12-11T10:00:00.000Z");
 const en=await certificateDocument(db,dev,shop,id);
 assert.equal(en.language,"en");
 assert.equal(en.testOnly,true);
 assert.equal(en.issuer,"Buildzy");
 assert.equal(en.verificationUrl,"https://storeengine-dev-web.pages.dev/api/cert?id="+id);
 const publicRecord=await verifyCertificateId(db,dev,id);
 assert.equal(publicRecord.status,"test-only");assert.equal(publicRecord.id,id);assert.ok(!Object.hasOwn(publicRecord,"recipient")&&!Object.hasOwn(publicRecord,"store"));
 assert.deepEqual(await verifyCertificateId(db,qa,id),{status:"not-found"});
 // Pre-language certificates render in English regardless of a later request.
 assert.equal((await certificateDocument(db,dev,shop,id,"ur")).language,"en");
 const issuedLanguage=sql.prepare("INSERT INTO certification_issued_language(certificate_id,language) VALUES(?,?) ON CONFLICT(certificate_id) DO UPDATE SET language=excluded.language");
 for(const language of Object.keys(certificateLanguages)){
  // Set the fixture's issuance language, then ask for a different valid locale.
  // Rendering must follow the persisted issue, not the download request.
  issuedLanguage.run(id,language);
  const localized=await certificateDocument(db,dev,shop,id,language==="en"?"fr":"en");
  assert.equal((await certificateDocument(db,dev,shop,id)).language,language);
  for(const k of ["id","policyKey","policyId","provider","recipient","store","issuedAt","environment","testOnly","issuer"])assert.equal(localized[k],en[k]);
  assert.equal(localized.language,language);
  assert.equal(localized.dir,["ur","ar"].includes(language)?"rtl":"ltr");
  const locale=issuedCertificateLocale(language);
  for(const key of ["awardedTo","issuedBy","certificateId","issueDate","testNotice","endorsementNotice","print"])assert.ok(locale[key]?.trim());
  for(const policy of certificationCatalog)assert.ok(locale.titles[policy.id]);
 }
 for(const bad of ["roman","ur-Latn","Roman Urdu","",null,"__proto__"])await assert.rejects(certificateDocument(db,dev,shop,id,bad),{status:400});
 await assert.rejects(certificateDocument(db,dev,{id:202},id),unavailable);
 await assert.rejects(certificateDocument(db,qa,shop,id),unavailable);
 await assert.rejects(certificateDocument(db,{},shop,id),{status:409});
 await assert.rejects(certificateDocument(db,dev,{id:0},id),{status:403});
 await assert.rejects(certificateDocument(db,dev,shop,"preview"),unavailable);
 sql.prepare("UPDATE certification_registry SET revoked_at=? WHERE id=?").run("2026-12-11",id);
 await assert.rejects(certificateDocument(db,dev,shop,id,"fr"),unavailable);
 assert.equal((await verifyCertificateId(db,dev,id)).status,"revoked");
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM certification_registry").get().n,1);
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM certification_email_outbox").get().n,0);
 console.log("CERT-12: seven-language issued document resolver, original identity, test marking, Roman Urdu rejection, tenant/environment isolation and revocation assertions passed.");
}finally{sql.close();}
