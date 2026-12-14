import {bindingKey} from "./d1Metrics.mjs";
// Safepay hosted recurring checkout, DEV sandbox only. Test receipts never enter real settlement accounting.
import {sandboxRuntime} from "./paymentAdapters.mjs";
import {safepayClient} from "./safepayCheckout.mjs";
import {signedSafepayEvent} from "./safepayEvidence.mjs";
import {initMarketplace} from "./appMarketplace.mjs";
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const DAY=86400000,valid=(prefix,value)=>typeof value==="string"&&new RegExp("^"+prefix+"_[a-zA-Z0-9-]{8,100}$").test(value);
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const testEnabled=env=>sandboxRuntime(env)&&env.MARKETPLACE_SAFEPAY_TEST_SUBSCRIPTIONS==="true"&&valid("sec",env.MARKETPLACE_SAFEPAY_TEST_API_KEY)&&typeof env.MARKETPLACE_SAFEPAY_TEST_SECRET_KEY==="string"&&env.MARKETPLACE_SAFEPAY_TEST_SECRET_KEY.length>=16&&typeof env.MARKETPLACE_SAFEPAY_TEST_WEBHOOK_SECRET==="string"&&env.MARKETPLACE_SAFEPAY_TEST_WEBHOOK_SECRET.length>=16;
export const productionMarketplace=env=>env.PAGES_ORIGIN==="https://storeenginepk.pages.dev"&&env.FIREBASE_PROJECT_ID==="storeengine-cb895";
const liveEnabled=env=>productionMarketplace(env)&&env.MARKETPLACE_SAFEPAY_LIVE_SUBSCRIPTIONS==="true"&&valid("sec",env.MARKETPLACE_SAFEPAY_LIVE_API_KEY)&&typeof env.MARKETPLACE_SAFEPAY_LIVE_SECRET_KEY==="string"&&env.MARKETPLACE_SAFEPAY_LIVE_SECRET_KEY.length>=16&&typeof env.MARKETPLACE_SAFEPAY_LIVE_WEBHOOK_SECRET==="string"&&env.MARKETPLACE_SAFEPAY_LIVE_WEBHOOK_SECRET.length>=16;
const live=env=>productionMarketplace(env),enabled=env=>live(env)?liveEnabled(env):testEnabled(env);
const prefix=env=>live(env)?"sfp-live:":"sfp-test:";
const host=env=>live(env)?"https://api.getsafepay.com":"https://sandbox.api.getsafepay.com";
const config=env=>live(env)?{apiKey:env.MARKETPLACE_SAFEPAY_LIVE_API_KEY,secretKey:env.MARKETPLACE_SAFEPAY_LIVE_SECRET_KEY,webhook:env.MARKETPLACE_SAFEPAY_LIVE_WEBHOOK_SECRET}:{apiKey:env.MARKETPLACE_SAFEPAY_TEST_API_KEY,secretKey:env.MARKETPLACE_SAFEPAY_TEST_SECRET_KEY,webhook:env.MARKETPLACE_SAFEPAY_TEST_WEBHOOK_SECRET};
const schema=[
"CREATE TABLE IF NOT EXISTS app_market_live_receipts(id TEXT PRIMARY KEY,subscription_id TEXT NOT NULL,store_id INTEGER NOT NULL,listing_id TEXT NOT NULL,transaction_id TEXT NOT NULL UNIQUE,cycle INTEGER NOT NULL,price INTEGER NOT NULL,paid_at INTEGER NOT NULL,UNIQUE(subscription_id,cycle))",
"CREATE TABLE IF NOT EXISTS app_market_subscription_plans(listing_id TEXT PRIMARY KEY,plan_id TEXT UNIQUE NOT NULL,amount INTEGER NOT NULL,term_days INTEGER NOT NULL,revision INTEGER NOT NULL,updated_at INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS app_market_provider_subscriptions(id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,listing_id TEXT NOT NULL,install_id TEXT NOT NULL UNIQUE,reference TEXT NOT NULL UNIQUE,plan_id TEXT NOT NULL,amount INTEGER NOT NULL,term_days INTEGER NOT NULL,provider_id TEXT UNIQUE,status TEXT NOT NULL,cycle INTEGER NOT NULL DEFAULT 0,expires_at INTEGER NOT NULL DEFAULT 0,last_event INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL,UNIQUE(store_id,listing_id))",
"CREATE TABLE IF NOT EXISTS app_market_subscription_events(event_id TEXT PRIMARY KEY,subscription_id TEXT NOT NULL,store_id INTEGER NOT NULL,transaction_id TEXT UNIQUE,type TEXT NOT NULL,cycle INTEGER NOT NULL,event_at INTEGER NOT NULL,status TEXT NOT NULL)",
"CREATE INDEX IF NOT EXISTS app_market_subscription_store ON app_market_provider_subscriptions(store_id,updated_at)"];
const initialized=new WeakSet();
async function init(db){if(initialized.has(bindingKey(db)))return;await initMarketplace(db);await db.batch(schema.map(s=>db.prepare(s)));initialized.add(bindingKey(db));}
const listing=(db,id)=>db.prepare("SELECT l.id,l.name,l.status,l.price,l.revision,b.term_days FROM app_market_listings l JOIN app_market_billing b ON b.listing_id=l.id WHERE l.id=?").bind(id).first();
const projectRow=s=>({id:s.id,listingId:s.listing_id,installId:s.install_id,status:s.status,cycle:s.cycle,expiresAt:s.expires_at,termDays:s.term_days,amount:s.amount/100,providerId:s.provider_id||null});
export async function marketplaceSubscriptionOwner(env,method,b={},now=Date.now()){
 const db=env.DB;await init(db);
 if(method==="GET"){const plans=(await db.prepare("SELECT p.*,l.name,l.status FROM app_market_subscription_plans p JOIN app_market_listings l ON l.id=p.listing_id ORDER BY p.updated_at DESC LIMIT 200").all()).results,listings=(await db.prepare("SELECT l.id,l.name,l.price,l.revision,b.term_days FROM app_market_listings l JOIN app_market_billing b ON b.listing_id=l.id WHERE l.status='Published' AND l.price>0 AND b.term_days IN (30,365) ORDER BY l.updated_at DESC LIMIT 200").all()).results,subscriptions=(await db.prepare("SELECT * FROM app_market_provider_subscriptions ORDER BY updated_at DESC LIMIT 200").all()).results;return {available:enabled(env),mode:live(env)?"live":"sandbox",plans,listings,subscriptions:subscriptions.map(s=>({...projectRow(s),storeId:s.store_id}))};}
 if(!enabled(env))fail("Safepay subscription credentials are not configured.",503);
 if(b.confirm!==true||b.operation!=="plan"||!uuid(b.listingId)||!valid("plan",b.planId)||b.reviewed!==true)fail("Confirm the exact provider plan configured in Safepay.",400);
 const l=await listing(db,b.listingId);if(!l||l.status!=="Published"||l.revision!==b.listingRevision||l.price<=0||![30,365].includes(l.term_days))fail("Reviewed recurring listing unavailable.");
 const old=await db.prepare("SELECT * FROM app_market_subscription_plans WHERE listing_id=?").bind(l.id).first();if(old){if(old.plan_id===b.planId&&old.amount===l.price*100&&old.term_days===l.term_days)return {ok:true};fail("Plan mapping is immutable; submit a reviewed new listing.");}
 await db.prepare("INSERT INTO app_market_subscription_plans(listing_id,plan_id,amount,term_days,revision,updated_at) VALUES(?,?,?,?,1,?)").bind(l.id,b.planId,l.price*100,l.term_days,now).run();return {ok:true};
}
export async function marketplaceSubscriptionMerchant(env,shop,method,b={},now=Date.now(),fetcher=fetch){
 const db=env.DB;await init(db);
 if(method==="GET"){const plans=(await db.prepare("SELECT p.listing_id,p.amount,p.term_days,l.name,l.revision FROM app_market_subscription_plans p JOIN app_market_listings l ON l.id=p.listing_id WHERE l.status='Published' ORDER BY l.updated_at DESC LIMIT 200").all()).results,subs=(await db.prepare("SELECT * FROM app_market_provider_subscriptions WHERE store_id=? ORDER BY updated_at DESC LIMIT 100").bind(shop.id).all()).results;return {available:enabled(env),mode:live(env)?"live":"sandbox",plans,subscriptions:subs.map(projectRow)};}
 if(!enabled(env))fail("Safepay subscriptions are not configured.",503);
 if(b.confirm!==true||!uuid(b.listingId))fail("Confirm subscription operation.",400);
 let s=await db.prepare("SELECT * FROM app_market_provider_subscriptions WHERE store_id=? AND listing_id=?").bind(shop.id,b.listingId).first();
 if(b.operation==="cancel"){
  if(!s||!s.reference.startsWith(prefix(env))||!valid("sub",s.provider_id)||!["Active","Payment failed","Pending"].includes(s.status))fail("Subscription unavailable or cancellation already requested.");
  const changed=await db.prepare("UPDATE app_market_provider_subscriptions SET status='Cancel requested',updated_at=? WHERE id=? AND store_id=? AND status=?").bind(now,s.id,shop.id,s.status).run();if(changed.meta?.changes!==1)fail("Subscription changed.");
  try{const response=await fetcher(host(env)+"/client/subscriptions/v1/"+encodeURIComponent(s.provider_id)+"/cancel",{method:"POST",headers:{"X-SFPY-MERCHANT-SECRET":config(env).secretKey,"Content-Type":"application/json"},body:"{}",redirect:"manual",signal:AbortSignal.timeout(15000)});if(!response.ok)fail("Provider cancellation response needs review.",502);const data=(await response.json()).data;if((data?.token||data?.id)!==s.provider_id||data.status!=="CANCELED")fail("Provider cancellation evidence needs review.",502);}
  catch{await db.prepare("UPDATE app_market_provider_subscriptions SET status='Cancellation review',updated_at=? WHERE id=? AND status='Cancel requested'").bind(now,s.id).run();fail("Cancellation outcome unknown. Check Safepay dashboard; do not retry blindly.",502);}
  return {status:"Cancel requested",notice:"Awaiting signed provider cancellation event."};
 }
 if(b.operation!=="start")fail("Unknown subscription operation.",400);
 const p=await db.prepare("SELECT p.*,l.revision AS listing_revision,l.status FROM app_market_subscription_plans p JOIN app_market_listings l ON l.id=p.listing_id WHERE p.listing_id=? AND l.status='Published' AND l.price*100=p.amount").bind(b.listingId).first();
 if(!p||p.listing_revision!==b.listingRevision)fail("Reviewed subscription plan unavailable.");
 if(!s){const id=crypto.randomUUID(),installId=crypto.randomUUID(),reference=prefix(env)+id;const z=await db.batch([
 db.prepare("INSERT INTO app_market_installs(id,store_id,listing_id,status,price,reference,revision,created_at,updated_at) SELECT ?,?,id,'Provider pending',price,?,1,?,? FROM app_market_listings WHERE id=? AND revision=? AND status='Published' ON CONFLICT(store_id,listing_id) DO NOTHING").bind(installId,shop.id,reference,now,now,b.listingId,b.listingRevision),
 db.prepare("INSERT INTO app_market_provider_subscriptions(id,store_id,listing_id,install_id,reference,plan_id,amount,term_days,status,updated_at) SELECT ?,i.store_id,i.listing_id,i.id,i.reference,?,?,?,'Reserved',? FROM app_market_installs i WHERE i.id=? AND i.store_id=? AND i.status='Provider pending' ON CONFLICT(store_id,listing_id) DO NOTHING").bind(id,p.plan_id,p.amount,p.term_days,now,installId,shop.id)]);
 if(z[0].meta?.changes!==1||z[1].meta?.changes!==1)fail("Existing purchase or subscription must be resolved first.");s=await db.prepare("SELECT * FROM app_market_provider_subscriptions WHERE id=?").bind(id).first();}
 if(!s.reference.startsWith(prefix(env))||s.status!=="Reserved"||s.plan_id!==p.plan_id)fail("Checkout already issued. Check provider dashboard; do not create a second subscription.");
 const passport=await safepayClient(live(env)?"live":"sandbox",config(env),fetcher).createPassport();if(passport.length>4096)fail("Invalid provider authorization token.",502);
 const changed=await db.prepare("UPDATE app_market_provider_subscriptions SET status='Checkout issued',updated_at=? WHERE id=? AND store_id=? AND status='Reserved'").bind(now,s.id,shop.id).run();if(changed.meta?.changes!==1)fail("Checkout already issued.");
 const back=new URL("/admin.html",env.PAGES_ORIGIN);back.hash="/admin#appMarketplace";const cancel=new URL(back.href);cancel.searchParams.set("marketplaceSubscription","cancelled");back.searchParams.set("marketplaceSubscription","returned");
 const url=new URL(live(env)?"https://getsafepay.com/checkout/subscribe":"https://sandbox.api.getsafepay.com/checkout/auth/login");url.search=new URLSearchParams({plan_id:s.plan_id,auth_token:passport,env:live(env)?"production":"sandbox",reference:s.reference,redirect_url:back.href,cancel_url:cancel.href}).toString();return {checkoutUrl:url.href,status:"Checkout issued",notice:"Redirect is not payment confirmation."};
}
const seconds=v=>Number.isSafeInteger(v?.seconds)&&v.seconds>0&&v.seconds<4102444800?v.seconds*1000:0;
export async function processMarketplaceSubscriptionEvent(env,raw,signature,now=Date.now()){
 if(!enabled(env))fail("DEV subscription webhook unavailable.",503);
 const e=await signedSafepayEvent(raw,signature,config(env).webhook);
 if(e.merchant_api_key!==config(env).apiKey||e.version!=="2.0.0"||!valid("evt",e.token))fail("Webhook merchant or version mismatch.",401);
 const type=e.type;if(!["subscription.created","subscription.payment.succeeded","subscription.payment.failed","subscription.canceled","subscription.cancelled","subscription.ended"].includes(type))return {ignored:true};
 const db=env.DB;await init(db);const old=await db.prepare("SELECT event_id FROM app_market_subscription_events WHERE event_id=?").bind(e.token).first();if(old)return {duplicate:true};
 const d=e.data||{},providerId=d.subscription_id||d.id;if(!valid("sub",providerId)||d.id&&d.subscription_id&&d.id!==d.subscription_id||!valid("plan",d.plan_id)||!Number.isSafeInteger(d.amount)||d.currency!=="PKR")fail("Invalid subscription evidence.",400);
 let s;if(typeof d.reference==="string"&&d.reference.startsWith(prefix(env)))s=await db.prepare("SELECT * FROM app_market_provider_subscriptions WHERE reference=?").bind(d.reference).first();else s=await db.prepare("SELECT * FROM app_market_provider_subscriptions WHERE provider_id=?").bind(providerId).first();
 if(!s||!s.reference.startsWith(prefix(env))||s.provider_id&&s.provider_id!==providerId||s.plan_id!==d.plan_id||s.amount!==d.amount||d.reference&&d.reference!==s.reference)fail("Subscription reference, plan or amount mismatch.");
 if(!s.provider_id&&(d.reference!==s.reference||s.status!=="Checkout issued"))fail("First event must match an issued checkout reference.");
 const at=seconds(e.created_at);if(!at||at>now+300000)fail("Invalid event timestamp.",400);
 const terminal=["Cancelled","Ended"].includes(s.status),success=type==="subscription.payment.succeeded",cancelled=["subscription.canceled","subscription.cancelled","subscription.ended"].includes(type);
 let cycle=s.cycle,expiry=s.expires_at,status=s.status,txn=null;
 if(success){txn=d.transaction_id;const start=seconds(d.current_period_start_date),end=seconds(d.current_period_end_date);if(!valid("txn",txn)||d.transaction_status!=="COMPLETE"||d.status!=="ACTIVE"||!Number.isSafeInteger(d.current_billing_cycle)||d.current_billing_cycle<1||!start||!end||end<=start||Math.abs(end-start-s.term_days*DAY)>3600000||start>now+300000)fail("Payment or billing period evidence mismatch.");
 const prior=await db.prepare("SELECT subscription_id FROM app_market_subscription_events WHERE transaction_id=?").bind(txn).first();if(prior){if(prior.subscription_id!==s.id)fail("Transaction already assigned to a different subscription.",409);return {duplicate:true};}
 if(!terminal&&d.current_billing_cycle>s.cycle&&end>s.expires_at){if(s.cycle>0&&start<s.expires_at-3600000)fail("Paid billing periods overlap.",409);cycle=d.current_billing_cycle;expiry=end;status=["Cancel requested","Cancellation review"].includes(s.status)?s.status:"Active";}
 }else if(cancelled){status=type==="subscription.ended"?"Ended":"Cancelled";expiry=Math.min(s.expires_at,now);}else if(!terminal&&at>=s.last_event&&!["Cancel requested","Cancellation review"].includes(s.status)){if(type==="subscription.created"&&s.cycle===0)status="Pending";if(type==="subscription.payment.failed")status="Payment failed";}
 const changed=await db.batch([
 db.prepare("INSERT INTO app_market_subscription_events(event_id,subscription_id,store_id,transaction_id,type,cycle,event_at,status) SELECT ?,id,store_id,?,?,?,?, 'Pending' FROM app_market_provider_subscriptions WHERE id=? AND status=? AND cycle=? AND last_event=? ON CONFLICT DO NOTHING").bind(e.token,txn,type,cycle,at,s.id,s.status,s.cycle,s.last_event),
 db.prepare("UPDATE app_market_provider_subscriptions SET provider_id=?,status=?,cycle=?,expires_at=?,last_event=max(last_event,?),updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM app_market_subscription_events WHERE event_id=? AND subscription_id=? AND status='Pending')").bind(providerId,status,cycle,expiry,at,now,s.id,e.token,s.id),
 ...(success&&!terminal&&cycle>s.cycle?[db.prepare("UPDATE app_market_installs SET status='Approved',revision=revision+1,updated_at=? WHERE id=? AND store_id=? AND status='Provider pending' AND EXISTS(SELECT 1 FROM app_market_subscription_events WHERE event_id=? AND status='Pending') AND EXISTS(SELECT 1 FROM app_market_listings WHERE id=? AND status='Published')").bind(now,s.install_id,s.store_id,e.token,s.listing_id),db.prepare("INSERT INTO app_market_entitlements(install_id,store_id,expires_at) SELECT i.id,i.store_id,? FROM app_market_installs i WHERE i.id=? AND i.store_id=? AND i.status IN ('Approved','Installed') AND EXISTS(SELECT 1 FROM app_market_subscription_events WHERE event_id=? AND status='Pending') ON CONFLICT(install_id) DO UPDATE SET expires_at=max(app_market_entitlements.expires_at,excluded.expires_at) WHERE app_market_entitlements.store_id=excluded.store_id").bind(expiry,s.install_id,s.store_id,e.token)]:[]),
 ...(live(env)&&success&&!terminal&&cycle>s.cycle?[db.prepare("INSERT INTO app_market_live_receipts(id,subscription_id,store_id,listing_id,transaction_id,cycle,price,paid_at) SELECT ?,id,store_id,listing_id,?,?,amount/100,? FROM app_market_provider_subscriptions WHERE id=? AND EXISTS(SELECT 1 FROM app_market_subscription_events WHERE event_id=? AND status=\'Pending\')").bind(crypto.randomUUID(),txn,cycle,at,s.id,e.token)]:[]),
 ...(cancelled?[db.prepare("UPDATE app_market_entitlements SET expires_at=min(expires_at,?) WHERE install_id=? AND store_id=? AND EXISTS(SELECT 1 FROM app_market_subscription_events WHERE event_id=? AND status='Pending')").bind(now,s.install_id,s.store_id,e.token)]:[]),
 db.prepare("UPDATE app_market_subscription_events SET status='Processed' WHERE event_id=? AND status='Pending'").bind(e.token)]);
 if(changed[0].meta?.changes!==1){const duplicate=await db.prepare("SELECT event_id FROM app_market_subscription_events WHERE event_id=? OR transaction_id=?").bind(e.token,txn).first();if(duplicate)return {duplicate:true};fail("Subscription changed during webhook; retry.",409);}
 return {ok:true};
}
