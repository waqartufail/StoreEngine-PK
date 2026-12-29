import {deploymentKey} from "./d1Metrics.mjs";
import {ensureSchema} from "./staticCache.mjs";
import {packageFeatures} from "../checkout-service/packageFeatures.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export const devPackageDefaults=env=>env?.FIREBASE_PROJECT_ID==="buildzy-dev"&&env?.PAGES_ORIGIN==="https://storeengine-dev-web.pages.dev";
const marker="dev-all-three-plans-v1";
export async function ensurePackagePolicy(db,env){return ensureSchema(db,"package-policy",async()=>{
 await db.prepare("CREATE TABLE IF NOT EXISTS package_feature_policy (plan TEXT NOT NULL, feature TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), PRIMARY KEY(plan,feature))").run();
 if(!devPackageDefaults(env))return;
 await db.prepare("CREATE TABLE IF NOT EXISTS package_policy_migrations (id TEXT PRIMARY KEY)").run();
 if(await db.prepare("SELECT id FROM package_policy_migrations WHERE id=?").bind(marker).first())return;
 // Atomic one-time DEV reset. Missing policy rows already default to enabled.
 await db.batch([db.prepare("UPDATE package_feature_policy SET enabled=1 WHERE plan IN ('Trial','Monthly','Yearly') AND NOT EXISTS (SELECT 1 FROM package_policy_migrations WHERE id=?)").bind(marker),db.prepare("INSERT OR IGNORE INTO package_policy_migrations(id) VALUES(?)").bind(marker)]);
},{scope:deploymentKey(env)});}
export function validatePackageChanges(plans,raw){
 const keys=new Set(packageFeatures.map(f=>f.key)),seen=new Set();
 if(!Array.isArray(raw)||!raw.length||raw.length>plans.length*keys.size||raw.length>20000)fail("Select valid package permission changes.");
 return raw.map(x=>{if(!x||!plans.includes(x.plan)||!keys.has(x.feature)||typeof x.enabled!=="boolean")fail("Invalid package feature configuration.");const id=JSON.stringify([x.plan,x.feature]);if(seen.has(id))fail("Duplicate package permission change.");seen.add(id);return {plan:x.plan,feature:x.feature,enabled:Number(x.enabled)};});
}
export async function savePackageChanges(db,plans,raw){
 const changes=validatePackageChanges(plans,raw);
 // One SQL statement applies the entire validated draft or none of it.
 await db.prepare("INSERT INTO package_feature_policy(plan,feature,enabled) SELECT json_extract(value,'$.plan'),json_extract(value,'$.feature'),json_extract(value,'$.enabled') FROM json_each(?) WHERE 1 ON CONFLICT(plan,feature) DO UPDATE SET enabled=excluded.enabled").bind(JSON.stringify(changes)).run();
}
