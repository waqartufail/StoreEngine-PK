// Only explicitly reviewed non-operational report tables can be written by recovery.
// Insert missing records only; never replace newer observations, security or provider ledgers.
const allowed=new Set(["acquisition_spend","report_carts"]);
const fail=m=>{throw Object.assign(Error(m),{status:409});};
export function recoveryOrderChanges(current,archived){
 const before=new Map(current.map(o=>[o.id,o]));
 if(current.length!==archived.length)fail("Missing or additional orders require inventory and payment reconciliation.");
 const editable=new Set(["customerName","phone","city","address"]);
 return archived.map(o=>{
 const live=before.get(o.id);if(!live)fail("Order identity changed.");
 const keys=new Set([...Object.keys(live),...Object.keys(o)]);
 for(const k of keys)if(!editable.has(k)&&JSON.stringify(live[k])!==JSON.stringify(o[k]))fail("Live transaction, identity or integration state differs: order "+o.id+" "+k);
 if([...editable].some(k=>live[k]!==o[k])&&(!live.isCod||live.paymentVerified||live.gatewayPayment||live.tracking||live.trackingCode&&live.booking!=="Unbooked"||live.booking!=="Unbooked"||!["Pending","New"].includes(live.status)))fail("Order changes require payment and shipment reconciliation.");
 return structuredClone(o);
 });
}
export function tenantRecoveryStatements(db,storeId,archived,current){
 if(!Number.isSafeInteger(storeId)||storeId<1||!archived?.tables||!current?.tables)fail("Invalid tenant table snapshot.");
 const statements=[];
 for(const [table,rows] of Object.entries(archived.tables)){
 if(!allowed.has(table))continue;
 const existing=current.tables[table];if(!Array.isArray(rows)||!Array.isArray(existing))fail("Tenant table schema changed.");
 const cols=table==="acquisition_spend"?["store_id","id","date","source","campaign","amount","note"]:["store_id","id","source","campaign","stage","value","firstAt","lastAt","abandonedAt"];
 const by=new Map(existing.map(r=>[r.id,r])),seen=new Set();
 for(const row of rows){
 if(String(row.store_id)!==String(storeId)||typeof row.id!=="string"||!row.id||seen.has(row.id)||Object.keys(row).length!==cols.length||cols.some(k=>!Object.hasOwn(row,k)||row[k]!==null&&!["string","number"].includes(typeof row[k])))fail("Invalid archived tenant row.");
 seen.add(row.id);if(by.has(row.id))continue;
 statements.push(db.prepare("INSERT INTO "+table+" ("+cols.join(",")+") VALUES ("+cols.map(()=>"?").join(",")+") ON CONFLICT(store_id,id) DO NOTHING").bind(...cols.map(k=>row[k])));
 if(statements.length>8)fail("Tenant row recovery exceeds atomic batch limit.");
 }
 }
 return statements;
}
