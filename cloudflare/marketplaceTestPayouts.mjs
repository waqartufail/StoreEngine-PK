import {bindingKey} from "./d1Metrics.mjs";
// DEV-only publisher sandbox transfers. Never mark a settlement Paid.
import {sandboxRuntime} from "./paymentAdapters.mjs";
import {payoutAdapter} from "./payoutAdapters.mjs";
import {initMarketplace} from "./appMarketplace.mjs";
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const available=env=>sandboxRuntime(env)&&env.MARKETPLACE_STRIPE_TEST_TRANSFERS==="true"&&typeof env.MARKETPLACE_STRIPE_TEST_SECRET==="string"&&/^sk_test_[A-Za-z0-9_]{10,250}$/.test(env.MARKETPLACE_STRIPE_TEST_SECRET);
const account=v=>typeof v==="string"&&/^acct_[A-Za-z0-9]{8,80}$/.test(v);
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const schema=[
 "CREATE TABLE IF NOT EXISTS app_market_test_destinations(publisher_store_id INTEGER PRIMARY KEY,destination TEXT NOT NULL,revision INTEGER NOT NULL,updated_at INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS app_market_test_transfers(id TEXT PRIMARY KEY,install_id TEXT NOT NULL UNIQUE,store_id INTEGER NOT NULL,publisher_store_id INTEGER NOT NULL,amount INTEGER NOT NULL,destination TEXT NOT NULL,destination_revision INTEGER NOT NULL,status TEXT NOT NULL,reference TEXT NOT NULL DEFAULT '',error TEXT NOT NULL DEFAULT '',updated_at INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS app_market_test_due ON app_market_test_transfers(status,updated_at)"];
const initialized=new WeakSet();
async function init(db){if(initialized.has(bindingKey(db)))return;await initMarketplace(db);await db.batch(schema.map(s=>db.prepare(s)));initialized.add(bindingKey(db));}
export async function marketplaceTestPayouts(env,method,b={},now=Date.now()){
 const db=env.DB;await init(db);
 if(method==="GET"){const destinations=(await db.prepare("SELECT * FROM app_market_test_destinations ORDER BY updated_at DESC LIMIT 200").all()).results,transfers=(await db.prepare("SELECT * FROM app_market_test_transfers ORDER BY updated_at DESC LIMIT 200").all()).results,settlements=(await db.prepare("SELECT install_id,publisher_store_id,publisher_amount,status FROM app_market_settlements WHERE status='Payable' AND publisher_amount>0 ORDER BY updated_at DESC LIMIT 200").all()).results;return {available:available(env),destinations,transfers,settlements};}
 if(!available(env))fail("Marketplace test transfers disabled or missing DEV test credentials.",503);
 if(b.confirm!==true)fail("Confirm sandbox operation.");
 if(b.operation==="destination"){if(!Number.isSafeInteger(b.publisherId)||b.publisherId===0||!account(b.destination))fail("Select publisher and valid Stripe test connected account.",400);const found=await db.prepare("SELECT install_id FROM app_market_settlements WHERE publisher_store_id=? LIMIT 1").bind(b.publisherId).first();if(!found)fail("Publisher settlement unavailable.");const previous=await db.prepare("SELECT revision FROM app_market_test_destinations WHERE publisher_store_id=?").bind(b.publisherId).first();if((previous?.revision||0)!==b.revision)fail("Destination changed.");const z=await db.prepare("INSERT INTO app_market_test_destinations(publisher_store_id,destination,revision,updated_at) VALUES(?,?,1,?) ON CONFLICT(publisher_store_id) DO UPDATE SET destination=excluded.destination,revision=app_market_test_destinations.revision+1,updated_at=excluded.updated_at WHERE app_market_test_destinations.revision=?").bind(b.publisherId,b.destination,now,b.revision).run();if(z.meta?.changes!==1)fail("Destination changed.");return {ok:true};}
 if(b.operation==="queue"){if(!uuid(b.installId))fail("Invalid settlement.",400);const z=await db.prepare("INSERT INTO app_market_test_transfers(id,install_id,store_id,publisher_store_id,amount,destination,destination_revision,status,updated_at) SELECT ?,s.install_id,s.store_id,s.publisher_store_id,s.publisher_amount*100,d.destination,d.revision,'Queued',? FROM app_market_settlements s JOIN app_market_test_destinations d ON d.publisher_store_id=s.publisher_store_id WHERE s.install_id=? AND s.status='Payable' AND s.publisher_amount BETWEEN 1 AND 1000000 AND d.revision=? ON CONFLICT(install_id) DO NOTHING").bind(crypto.randomUUID(),now,b.installId,b.destinationRevision).run();if(z.meta?.changes!==1)fail("Settlement unavailable, destination changed, or test transfer already reserved.");return {ok:true};}
 fail("Unknown sandbox operation.",400);
}
export async function runMarketplaceTestPayouts(env,{fetcher=fetch,now=Date.now(),guard=async(id,fn)=>fn()}={}){
 if(!available(env))return;const db=env.DB;await init(db);
 await db.prepare("UPDATE app_market_test_transfers SET status='Review',error='Transfer outcome unknown; do not retry',updated_at=? WHERE status='Sending' AND updated_at<?").bind(now,now-120000).run();
 const rows=(await db.prepare("SELECT * FROM app_market_test_transfers WHERE status='Queued' ORDER BY updated_at,id LIMIT 3").all()).results;
 for(const row of rows)await guard(row.store_id,async()=>{
  const z=await db.prepare("UPDATE app_market_test_transfers SET status='Sending',updated_at=? WHERE id=? AND status='Queued' AND EXISTS(SELECT 1 FROM app_market_settlements s JOIN app_market_test_destinations d ON d.publisher_store_id=s.publisher_store_id WHERE s.install_id=app_market_test_transfers.install_id AND s.store_id=app_market_test_transfers.store_id AND s.status='Payable' AND s.publisher_amount*100=app_market_test_transfers.amount AND d.revision=app_market_test_transfers.destination_revision AND d.destination=app_market_test_transfers.destination)").bind(now,row.id).run();
  if(z.meta?.changes!==1){await db.prepare("UPDATE app_market_test_transfers SET status='Review',error='Settlement or destination changed',updated_at=? WHERE id=? AND status='Queued'").bind(now,row.id).run();return;}
  let result;try{result=await payoutAdapter("stripe-connect",fetcher).transfer(env.MARKETPLACE_STRIPE_TEST_SECRET,{id:row.id,amount:row.amount,currency:"pkr",destination:row.destination});}catch{result={status:"Review",error:"Transfer outcome unknown; do not retry"};}
  await db.prepare("UPDATE app_market_test_transfers SET status=?,reference=?,error=?,updated_at=? WHERE id=? AND status='Sending'").bind(result.status,result.reference||"",result.error||"",Date.now(),row.id).run();
 });
}
