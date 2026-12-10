// Production-only Stripe Connect publisher disbursement. Never infer a bank payment from a transfer.
import {productionMarketplace} from "./marketplaceSubscriptions.mjs";
import {initMarketplace} from "./appMarketplace.mjs";
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const enabled=env=>productionMarketplace(env)&&env.MARKETPLACE_STRIPE_LIVE_PAYOUTS==="true"&&/^sk_live_[A-Za-z0-9_]{10,250}$/.test(env.MARKETPLACE_STRIPE_LIVE_SECRET||"");
const account=v=>typeof v==="string"&&/^acct_[A-Za-z0-9]{8,80}$/.test(v),bank=v=>typeof v==="string"&&/^ba_[A-Za-z0-9]{8,80}$/.test(v);
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const schema=[
"CREATE TABLE IF NOT EXISTS app_market_live_destinations(publisher_store_id INTEGER PRIMARY KEY,account TEXT NOT NULL UNIQUE,bank TEXT NOT NULL,revision INTEGER NOT NULL,updated_at INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS app_market_live_payouts(id TEXT PRIMARY KEY,settlement_id TEXT NOT NULL UNIQUE,store_id INTEGER NOT NULL,publisher_store_id INTEGER NOT NULL,amount INTEGER NOT NULL,account TEXT NOT NULL,bank TEXT NOT NULL,destination_revision INTEGER NOT NULL,settlement_revision INTEGER NOT NULL,status TEXT NOT NULL,transfer_id TEXT UNIQUE,payout_id TEXT UNIQUE,error TEXT NOT NULL DEFAULT '',updated_at INTEGER NOT NULL)",
"CREATE INDEX IF NOT EXISTS app_market_live_payout_due ON app_market_live_payouts(status,updated_at)"];
const initialized=new WeakSet();
async function init(db){if(initialized.has(db))return;await initMarketplace(db);await db.batch(schema.map(s=>db.prepare(s)));initialized.add(db);}
async function stripe(env,fetcher,path,{account,body,idempotency}={}){
 if(!enabled(env))fail("Production payout provider disabled.",503);
 const response=await fetcher("https://api.stripe.com/v1/"+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+env.MARKETPLACE_STRIPE_LIVE_SECRET,Accept:"application/json",...(account?{"Stripe-Account":account}:{}),...(body?{"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":idempotency}:{})},...(body?{body:new URLSearchParams(body)}:{}),redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!response.ok)fail("Provider response HTTP "+response.status,502);return response.json();
}
async function validateDestination(env,fetcher,a,b){
 const profile=await stripe(env,fetcher,"accounts/"+a);
 if(profile.id!==a||profile.payouts_enabled!==true||profile.capabilities?.transfers!=="active"||profile.settings?.payouts?.schedule?.interval!=="manual")fail("Connected account must have active transfers, payouts and manual payout schedule.");
 const external=await stripe(env,fetcher,"accounts/"+a+"/external_accounts/"+b);
 if(external.id!==b||external.object!=="bank_account"||external.currency!=="pkr"||!["new","validated","verified"].includes(external.status))fail("Provider must confirm an eligible PKR bank destination.");
}
const transferMatches=(v,a)=>v?.object==="transfer"&&v.livemode===true&&/^tr_[A-Za-z0-9]+$/.test(v.id||"")&&v.amount===a.amount&&v.currency==="pkr"&&v.destination===a.account&&v.amount_reversed===0&&v.reversed===false&&v.metadata?.buildzy_attempt===a.id&&typeof v.balance_transaction==="string"&&v.balance_transaction.startsWith("txn_");
const payoutMatches=(v,a)=>v?.object==="payout"&&v.livemode===true&&/^po_[A-Za-z0-9]+$/.test(v.id||"")&&v.amount===a.amount&&v.currency==="pkr"&&v.destination===a.bank&&v.metadata?.buildzy_attempt===a.id&&v.metadata?.buildzy_transfer===a.transfer_id;
export async function marketplaceLivePayouts(env,method,b={},now=Date.now(),fetcher=fetch){
 const db=env.DB;await init(db);
 if(method==="GET"){const destinations=(await db.prepare("SELECT * FROM app_market_live_destinations ORDER BY updated_at DESC LIMIT 200").all()).results,payouts=(await db.prepare("SELECT * FROM app_market_live_payouts ORDER BY updated_at DESC LIMIT 200").all()).results,settlements=(await db.prepare("SELECT install_id,publisher_store_id,publisher_amount,revision FROM app_market_settlements WHERE status='Payable' AND publisher_amount>0 ORDER BY updated_at DESC LIMIT 200").all()).results;return {available:enabled(env),destinations,payouts,settlements};}
 if(!enabled(env))fail("Live payouts require authorized production credentials.",503);
 if(b.confirm!==true)fail("Explicit Executive authorization required.");
 if(b.operation==="destination"){if(!Number.isSafeInteger(b.publisherId)||b.publisherId===0||!account(b.account)||!bank(b.bank)||!Number.isSafeInteger(b.revision))fail("Invalid publisher connected account or bank.",400);const found=await db.prepare("SELECT install_id FROM app_market_settlements WHERE publisher_store_id=? LIMIT 1").bind(b.publisherId).first();if(!found)fail("Publisher settlement unavailable.");await validateDestination(env,fetcher,b.account,b.bank);
 const old=await db.prepare("SELECT revision FROM app_market_live_destinations WHERE publisher_store_id=?").bind(b.publisherId).first();if((old?.revision||0)!==b.revision)fail("Destination changed.");const result=await db.prepare("INSERT INTO app_market_live_destinations(publisher_store_id,account,bank,revision,updated_at) VALUES(?,?,?,1,?) ON CONFLICT(publisher_store_id) DO UPDATE SET account=excluded.account,bank=excluded.bank,revision=app_market_live_destinations.revision+1,updated_at=excluded.updated_at WHERE app_market_live_destinations.revision=?").bind(b.publisherId,b.account,b.bank,now,b.revision).run();if(result.meta?.changes!==1)fail("Destination changed.");return {ok:true};}
 if(b.operation==="queue"){if(!uuid(b.settlementId)||!Number.isSafeInteger(b.destinationRevision)||!Number.isSafeInteger(b.settlementRevision))fail("Select current settlement and destination.",400);const id=crypto.randomUUID();const z=await db.batch([
 db.prepare("INSERT INTO app_market_live_payouts(id,settlement_id,store_id,publisher_store_id,amount,account,bank,destination_revision,settlement_revision,status,updated_at) SELECT ?,s.install_id,s.store_id,s.publisher_store_id,s.publisher_amount*100,d.account,d.bank,d.revision,s.revision+1,'Queued',? FROM app_market_settlements s JOIN app_market_live_destinations d ON d.publisher_store_id=s.publisher_store_id WHERE s.install_id=? AND s.status='Payable' AND s.revision=? AND s.publisher_amount BETWEEN 1 AND 1000000 AND d.revision=? ON CONFLICT(settlement_id) DO NOTHING").bind(id,now,b.settlementId,b.settlementRevision,b.destinationRevision),
 db.prepare("UPDATE app_market_settlements SET status='Provider payout',revision=revision+1,updated_at=? WHERE install_id=? AND status='Payable' AND revision=? AND EXISTS(SELECT 1 FROM app_market_live_payouts WHERE id=? AND settlement_id=?)").bind(now,b.settlementId,b.settlementRevision,id,b.settlementId)]);
 if(z[0].meta?.changes!==1||z[1].meta?.changes!==1)fail("Settlement or destination changed.");return {ok:true};}
 if(b.operation==="dispatch"){await runMarketplaceLivePayouts(env,{fetcher,now});return {ok:true};}
 fail("Unknown live payout operation.",400);
}
export async function runMarketplaceLivePayouts(env,{fetcher=fetch,now=Date.now(),guard=async(id,fn)=>fn()}={}){
 if(!enabled(env))return;const db=env.DB;await init(db);
 await db.prepare("UPDATE app_market_live_payouts SET status='Review',error='Provider outcome unknown; do not retry',updated_at=? WHERE status IN ('Transferring','Paying') AND updated_at<?").bind(now,now-120000).run();
 const rows=(await db.prepare("SELECT * FROM app_market_live_payouts WHERE status IN ('Queued','Transferred','Bank pending') ORDER BY updated_at,id LIMIT 3").all()).results;
 for(const a of rows)await guard(a.store_id,async()=>{
  const settlement=await db.prepare("SELECT * FROM app_market_settlements WHERE install_id=? AND status='Provider payout' AND revision=? AND publisher_amount*100=?").bind(a.settlement_id,a.settlement_revision,a.amount).first();
  if(!settlement){await db.prepare("UPDATE app_market_live_payouts SET status='Review',error='Settlement changed',updated_at=? WHERE id=? AND status=?").bind(now,a.id,a.status).run();return;}
  const review=async message=>db.prepare("UPDATE app_market_live_payouts SET status='Review',error=?,updated_at=? WHERE id=? AND status IN ('Queued','Transferring','Transferred','Paying','Bank pending')").bind(message,now,a.id).run();
  if(a.status==="Queued"){
   try{await validateDestination(env,fetcher,a.account,a.bank);}catch{await review("Destination eligibility needs review");return;}
   const z=await db.prepare("UPDATE app_market_live_payouts SET status='Transferring',updated_at=? WHERE id=? AND status='Queued' AND EXISTS(SELECT 1 FROM app_market_live_destinations WHERE publisher_store_id=? AND revision=? AND account=? AND bank=?)").bind(now,a.id,a.publisher_store_id,a.destination_revision,a.account,a.bank).run();if(z.meta?.changes!==1)return;
   try{const v=await stripe(env,fetcher,"transfers",{body:{amount:String(a.amount),currency:"pkr",destination:a.account,"metadata[buildzy_attempt]":a.id},idempotency:"bz-live-transfer-"+a.id});if(!transferMatches(v,a))fail("Transfer evidence mismatch.");await db.prepare("UPDATE app_market_live_payouts SET status='Transferred',transfer_id=?,updated_at=? WHERE id=? AND status='Transferring'").bind(v.id,now,a.id).run();}catch{await review("Transfer outcome uncertain; reconcile in provider dashboard.");}return;
  }
  if(a.status==="Transferred"){
   try{await validateDestination(env,fetcher,a.account,a.bank);const v=await stripe(env,fetcher,"transfers/"+a.transfer_id);if(v.id!==a.transfer_id||!transferMatches(v,a))fail("Transfer evidence mismatch.");const balance=await stripe(env,fetcher,"balance",{account:a.account});if(balance.livemode!==true||!balance.available?.some(x=>x.currency==="pkr"&&x.amount>=a.amount)){await db.prepare("UPDATE app_market_live_payouts SET updated_at=? WHERE id=? AND status='Transferred'").bind(now,a.id).run();return;}}catch{await review("Transfer or destination evidence needs review.");return;}
   const z=await db.prepare("UPDATE app_market_live_payouts SET status='Paying',updated_at=? WHERE id=? AND status='Transferred' AND EXISTS(SELECT 1 FROM app_market_live_destinations WHERE publisher_store_id=? AND revision=? AND account=? AND bank=?)").bind(now,a.id,a.publisher_store_id,a.destination_revision,a.account,a.bank).run();if(z.meta?.changes!==1)return;
   try{const p=await stripe(env,fetcher,"payouts",{account:a.account,body:{amount:String(a.amount),currency:"pkr",destination:a.bank,method:"standard","metadata[buildzy_attempt]":a.id,"metadata[buildzy_transfer]":a.transfer_id},idempotency:"bz-live-bank-"+a.id});if(!payoutMatches(p,a))fail("Payout evidence mismatch.");await db.prepare("UPDATE app_market_live_payouts SET status='Bank pending',payout_id=?,updated_at=? WHERE id=? AND status='Paying'").bind(p.id,now,a.id).run();}catch{await review("Bank payout outcome uncertain; reconcile in provider dashboard.");}return;
  }
  try{const p=await stripe(env,fetcher,"payouts/"+a.payout_id,{account:a.account});if(p.id!==a.payout_id||!payoutMatches(p,a))fail("Payout evidence mismatch.");if(p.status==="paid"){await db.batch([db.prepare("UPDATE app_market_settlements SET status='Paid',payout_reference=?,revision=revision+1,updated_at=? WHERE install_id=? AND status='Provider payout' AND revision=? AND EXISTS(SELECT 1 FROM app_market_live_payouts WHERE id=? AND status='Bank pending' AND payout_id=?)").bind(p.id,now,a.settlement_id,a.settlement_revision,a.id,p.id),db.prepare("UPDATE app_market_live_payouts SET status='Bank paid',updated_at=? WHERE id=? AND status='Bank pending' AND EXISTS(SELECT 1 FROM app_market_settlements WHERE install_id=? AND status='Paid' AND payout_reference=?)").bind(now,a.id,a.settlement_id,p.id)]);}else if(["failed","canceled"].includes(p.status))await review("Provider reports bank payout failed or canceled.");else await db.prepare("UPDATE app_market_live_payouts SET updated_at=? WHERE id=? AND status='Bank pending'").bind(now,a.id).run();}catch{await review("Bank payout evidence unavailable; reconcile before retrying.");}
 });
}
