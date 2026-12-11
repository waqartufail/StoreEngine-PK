// CERT-09-E: per-tenant durable manual checklist marks in D1.
// Only pass the store obtained from a verified primary Admin session.
// No client-selected tenant, no local storage, no full-map replacement.
const schema="CREATE TABLE IF NOT EXISTS manual_guide_progress (store_id INTEGER NOT NULL, step_key TEXT NOT NULL, PRIMARY KEY(store_id,step_key))";
const select="SELECT step_key FROM manual_guide_progress WHERE store_id=? ORDER BY step_key";
const maxSteps=1000;
const keyPattern=/^[A-Za-z0-9_-]{1,80}(?::[A-Za-z0-9_-]{1,80})?:[0-9]{1,2}$/;
function fail(message,status){throw Object.assign(new Error(message),{status});}
function tenantId(shop){
 const id=shop?.id;
 if(!Number.isSafeInteger(id)||id<=0)fail("Authorized store required.",403);
 return id;
}
function snapshot(rows){
 return Object.fromEntries((rows?.results||[]).map(row=>[row.step_key,true]));
}
export async function initManualProgress(db){await db.prepare(schema).run();}
export async function readManualProgress(db,shop){
 const id=tenantId(shop);
 await initManualProgress(db);
 return snapshot(await db.prepare(select).bind(id).all());
}
export async function updateManualProgress(db,shop,body){
 const id=tenantId(shop);
 if(!body||typeof body.key!=="string"||!keyPattern.test(body.key)||typeof body.completed!=="boolean")fail("Invalid guide step.",400);
 // Expected tenant is a stale-page guard only; SQL always uses the session tenant.
 if(Object.hasOwn(body,"expectedStoreId")&&body.expectedStoreId!==id)fail("Store context changed. Reopen the guide.",409);
 if(Object.keys(body).some(k=>!["key","completed","expectedStoreId"].includes(k)))fail("Unexpected guide progress field.",400);
 await initManualProgress(db);
 const key=body.key;
 // A single conditional insert prevents concurrent requests exceeding the cap.
 // D1 batch is transactional: mutate and read this tenant's resulting snapshot.
 const mutation=body.completed
  ?db.prepare("INSERT OR IGNORE INTO manual_guide_progress(store_id,step_key) SELECT ?,? WHERE (SELECT COUNT(*) FROM manual_guide_progress WHERE store_id=?) < ?").bind(id,key,id,maxSteps)
  :db.prepare("DELETE FROM manual_guide_progress WHERE store_id=? AND step_key=?").bind(id,key);
 const result=await db.batch([mutation,db.prepare(select).bind(id)]);
 const steps=snapshot(result[1]);
 // Duplicate completion is successful even at capacity. New writes at cap fail.
 if(body.completed&&!Object.hasOwn(steps,key))fail("Guide progress limit reached.",409);
 return steps;
}
export function manualProgressResponse(shop,steps){
 return {storeId:tenantId(shop),country:shop.businessCountry||"PK",steps};
}
