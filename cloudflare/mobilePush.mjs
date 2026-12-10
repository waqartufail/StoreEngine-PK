import {nativeEndpoint,nativeInfo,nativeConfigured,sendNativePush} from "./nativePush.mjs";
// Payload-free Web Push: no customer names, amounts, identifiers or URLs leave the tenant.
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const enc=new TextEncoder(),b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0));
const digest=async s=>b64(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s))));
export function pushEndpoint(value){
 if(typeof value!=="string"||value.length>2048)fail("Invalid push subscription.");
 let u;try{u=new URL(value);}catch{fail("Invalid push subscription.");}
 const host=u.hostname,allowed=host==="fcm.googleapis.com"&&/^\/(fcm\/send|wp)\//.test(u.pathname)||host==="updates.push.services.mozilla.com"&&/^\/wpush\//.test(u.pathname)||host==="web.push.apple.com"||/^[a-z0-9-]+\.push\.apple\.com$/.test(host)||/^[a-z0-9-]+\.notify\.windows\.com$/.test(host);
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||!allowed||u.pathname.length<12)fail("Unsupported push provider.");
 return u.href;
}
function keys(env){try{const j=JSON.parse(env.MOBILE_VAPID_JWK||"");if(j.kty!=="EC"||j.crv!=="P-256"||[j.x,j.y,j.d].some(v=>typeof v!=="string"||!/^[-_a-zA-Z0-9]{43}$/.test(v))||!/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.MOBILE_VAPID_CONTACT||""))return null;return {j,publicKey:b64(Uint8Array.from([4,...decode(j.x),...decode(j.y)]))};}catch{return null;}}
export const pushInfo=env=>({configured:!!keys(env),publicKey:keys(env)?.publicKey||null});
export async function sendPush(env,endpoint,fetcher=fetch,now=Date.now()){
 const k=keys(env);if(!k)fail("Push provider not configured.",503);const url=pushEndpoint(endpoint),claims={aud:new URL(url).origin,exp:Math.floor(now/1000)+3600,sub:env.MOBILE_VAPID_CONTACT};
 const unsigned=b64(enc.encode(JSON.stringify({typ:"JWT",alg:"ES256"})))+"."+b64(enc.encode(JSON.stringify(claims)));
 const key=await crypto.subtle.importKey("jwk",{...k.j,ext:true},{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 const jwt=unsigned+"."+b64(new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,enc.encode(unsigned))));
 const r=await fetcher(url,{method:"POST",headers:{Authorization:"vapid t="+jwt+", k="+k.publicKey,TTL:"300",Urgency:"normal"},redirect:"error",signal:AbortSignal.timeout(7000),body:new Uint8Array()});
 return r.status;
}
export async function fingerprint(shop,role,uid){
 const own=o=>role==="admin"||o.customerUid===uid;
 const orders=(shop.orders||[]).filter(own).slice(0,100).map(o=>[o.id,o.status,o.paymentVerified,o.updatedAt||o.createdAt]);
 const tickets=(shop.supportTickets||[]).filter(t=>role==="admin"||t.uid===uid).slice(0,100).map(t=>[t.id,t.status,t.revision]);
 return digest(JSON.stringify([orders,tickets]));
}
const pairingSchema="CREATE TABLE IF NOT EXISTS mobile_native_pairs(code_hash TEXT PRIMARY KEY, endpoint TEXT NOT NULL, expires_at INTEGER NOT NULL)";
export async function createNativePair(db,env,b,now=Date.now()){const endpoint=nativeEndpoint(b.platform,b.role,b.token);if(!nativeConfigured(env,endpoint))fail("Native notification provider not configured.",503);await db.prepare(pairingSchema).run();await db.prepare("DELETE FROM mobile_native_pairs WHERE expires_at<=?").bind(now).run();const code=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");await db.prepare("INSERT INTO mobile_native_pairs(code_hash,endpoint,expires_at) VALUES(?,?,?)").bind(await digest(code),endpoint,now+600000).run();return {code,expiresIn:600};}
const schema="CREATE TABLE IF NOT EXISTS mobile_push_devices(endpoint_id TEXT PRIMARY KEY, endpoint TEXT NOT NULL, store_id INTEGER NOT NULL, role TEXT NOT NULL, principal TEXT NOT NULL, fingerprint TEXT NOT NULL, expires_at INTEGER NOT NULL, next_check INTEGER NOT NULL)";
async function init(db){await db.prepare(schema).run();await db.prepare("CREATE INDEX IF NOT EXISTS mobile_push_due ON mobile_push_devices(next_check)").run();}
export async function managePush(db,env,shop,role,principal,b,now=Date.now()){
 if(b.operation==="info")return {...pushInfo(env),native:nativeInfo(env),enabled:shop.mobileApp?.pushEnabled===true};
 await init(db);
 if(b.operation==="devices"){const rows=(await db.prepare("SELECT endpoint_id,endpoint,expires_at FROM mobile_push_devices WHERE store_id=? AND role=? AND principal=?").bind(shop.id,role,String(principal)).all()).results;return {devices:rows.map(r=>({id:r.endpoint_id,type:r.endpoint.startsWith("native:android:")?"Android":r.endpoint.startsWith("native:ios:")?"iOS":"Browser",expiresAt:new Date(r.expires_at).toISOString()}))};}
 if(b.operation==="revoke"){if(typeof b.id!=="string"||!/^[-_a-zA-Z0-9]{43}$/.test(b.id))fail("Invalid device.");await db.prepare("DELETE FROM mobile_push_devices WHERE endpoint_id=? AND store_id=? AND role=? AND principal=?").bind(b.id,shop.id,role,String(principal)).run();return {ok:true};}
 let endpoint;if(b.operation==="pair"){if(!shop.mobileApp?.pushEnabled||!/^([a-f0-9]{32})$/.test(b.code||""))fail("Invalid or expired pairing code.");await db.prepare(pairingSchema).run();const row=await db.prepare("SELECT endpoint FROM mobile_native_pairs WHERE code_hash=? AND expires_at>?").bind(await digest(b.code),now).first();if(!row||!nativeConfigured(env,row.endpoint)||!row.endpoint.startsWith("native:android:"+(role==="admin"?"merchant":"customer")+":")&&!row.endpoint.startsWith("native:ios:"+(role==="admin"?"merchant":"customer")+":"))fail("Invalid or expired pairing code.");endpoint=row.endpoint;}else endpoint=pushEndpoint(b.endpoint);const id=await digest(endpoint);
 if(b.operation==="remove"){await db.prepare("DELETE FROM mobile_push_devices WHERE endpoint_id=? AND store_id=? AND role=? AND principal=?").bind(id,shop.id,role,String(principal)).run();return {enabled:false};}
 if(!shop.mobileApp?.pushEnabled||b.operation!=="pair"&&!keys(env))fail("Push notifications are not enabled.",409);
 if(!["subscribe","pair"].includes(b.operation))fail("Unknown notification operation.");
 const count=await db.prepare("SELECT COUNT(*) AS n FROM mobile_push_devices WHERE store_id=? AND endpoint_id<>?").bind(shop.id,id).first();if(count.n>=1000)fail("Store notification device limit reached.",409);
 const fp=await fingerprint(shop,role,principal);
 const insert=db.prepare("INSERT INTO mobile_push_devices(endpoint_id,endpoint,store_id,role,principal,fingerprint,expires_at,next_check) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(endpoint_id) DO UPDATE SET endpoint=excluded.endpoint,store_id=excluded.store_id,role=excluded.role,principal=excluded.principal,fingerprint=excluded.fingerprint,expires_at=excluded.expires_at,next_check=excluded.next_check").bind(id,endpoint,shop.id,role,String(principal),fp,now+30*86400000,now+300000);
 if(b.operation==="pair"){const used=await db.prepare("DELETE FROM mobile_native_pairs WHERE code_hash=? AND expires_at>?").bind(await digest(b.code),now).run();if(!used.meta?.changes)fail("Pairing code already used.");}await insert.run();
 return {enabled:true,expiresAt:new Date(now+30*86400000).toISOString()};
}
export async function runMobilePush(env,load,now=Date.now()){
 if(!keys(env)&&!Object.values(nativeInfo(env)).some(Boolean))return;const db=env.DB;await init(db);await db.prepare(pairingSchema).run();await db.prepare("DELETE FROM mobile_native_pairs WHERE expires_at<=?").bind(now).run();
 await db.prepare("DELETE FROM mobile_push_devices WHERE expires_at<=?").bind(now).run();
 const due=(await db.prepare("SELECT * FROM mobile_push_devices WHERE next_check<=? ORDER BY next_check LIMIT 15").bind(now).all()).results;
 const cache=new Map();
 for(const r of due){const claim=await db.prepare("UPDATE mobile_push_devices SET next_check=? WHERE endpoint_id=? AND next_check=? AND principal=?").bind(now+300000,r.endpoint_id,r.next_check,r.principal).run();if(!claim.meta?.changes)continue;
  try{if(!cache.has(r.store_id))cache.set(r.store_id,await load(r.store_id));const s=cache.get(r.store_id);
   const valid=s?.mobileApp?.pushEnabled===true&&(r.role==="admin"?String(s.sessionVersion)===r.principal:r.role==="customer"&&s.customerAccounts?.some(c=>c.uid===r.principal));
   if(!valid){await db.prepare("DELETE FROM mobile_push_devices WHERE endpoint_id=? AND principal=? AND next_check=?").bind(r.endpoint_id,r.principal,now+300000).run();continue;}
   const fp=await fingerprint(s,r.role,r.principal);if(fp===r.fingerprint)continue;
   const status=r.endpoint.startsWith("native:")?await sendNativePush(env,r.endpoint):await sendPush(env,r.endpoint);
   if(status===404||status===410){await db.prepare("DELETE FROM mobile_push_devices WHERE endpoint_id=? AND principal=? AND next_check=?").bind(r.endpoint_id,r.principal,now+300000).run();continue;}
   if(status>=200&&status<300)await db.prepare("UPDATE mobile_push_devices SET fingerprint=? WHERE endpoint_id=? AND principal=? AND next_check=?").bind(fp,r.endpoint_id,r.principal,now+300000).run();
  }catch{console.error("Mobile notification check failed");}
 }
}
