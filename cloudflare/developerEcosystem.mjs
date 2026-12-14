import {bindingKey} from "./d1Metrics.mjs";
import {assertMarketplaceGrant,marketplaceAppStates} from "./appMarketplace.mjs";
// Private developer applications. Explicit merchant consent and PKCE S256.
// Only hashed authorization codes/tokens are persisted. No cross-tenant grants.
import {initPublicApi,scopes} from "./publicApi.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const bytes=new TextEncoder(),hex=a=>Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",bytes.encode(s)));
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
export const pkceChallenge=async v=>b64(await crypto.subtle.digest("SHA-256",bytes.encode(v)));
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const missing=e=>/no such table/i.test(String(e?.message||e));
const schema=[
"CREATE TABLE IF NOT EXISTS developer_callbacks(app_id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,redirect_uri TEXT NOT NULL)",
"CREATE TABLE IF NOT EXISTS developer_refresh_grants(app_id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,token_hash TEXT NOT NULL UNIQUE,expires_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS developer_apps(id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,scopes TEXT NOT NULL,enabled INTEGER NOT NULL,revision INTEGER NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,code_hash TEXT,challenge TEXT,code_expires INTEGER,grant_scopes TEXT)",
"CREATE INDEX IF NOT EXISTS developer_apps_store ON developer_apps(store_id,created_at)",
"CREATE TABLE IF NOT EXISTS developer_app_audit(id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,app_id TEXT NOT NULL,action TEXT NOT NULL,at INTEGER NOT NULL)",
"CREATE INDEX IF NOT EXISTS developer_app_audit_store ON developer_app_audit(store_id,at DESC)"];
const initialized=new WeakSet();
export async function initDeveloperEcosystem(db){if(initialized.has(bindingKey(db)))return;await initPublicApi(db);await db.batch(schema.map(s=>db.prepare(s)));initialized.add(bindingKey(db));}
const publicRow=r=>({id:r.id,redirectUri:r.redirect_uri||"",name:r.name,description:r.description,scopes:JSON.parse(r.scopes),enabled:r.enabled===1,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at,authorizationPending:!!r.code_hash&&r.code_expires>Date.now(),tokenExpiresAt:r.revoked_at?null:r.expires_at||null,refreshExpiresAt:r.revoked_at?null:r.refresh_expires_at||null});
const audit=(db,store,id,action,now)=>db.prepare("INSERT INTO developer_app_audit(id,store_id,app_id,action,at) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),store,id,action,now);
const cleanup=(db,id,now)=>db.prepare("DELETE FROM developer_app_audit WHERE store_id=? AND (at<? OR id IN (SELECT id FROM developer_app_audit WHERE store_id=? ORDER BY at DESC,id DESC LIMIT -1 OFFSET 500))").bind(id,now-30*86400000,id);
const validatedScopes=v=>Array.isArray(v)&&v.length>0&&new Set(v).size===v.length&&v.every(x=>scopes.includes(x));
export function callbackUri(value){
 if(typeof value!=="string"||value.length>1500)fail("Invalid callback URL.");let u;try{u=new URL(value);}catch{fail("Invalid callback URL.");}
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||u.search||u.href!==value||! /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(u.hostname)||/(?:^|\.)(?:localhost|local|internal|invalid|test|onion)$/.test(u.hostname))fail("Register an exact public HTTPS callback URL without query or fragment.");return value;
}
const callbackOf=async(db,id,store)=> (await db.prepare("SELECT redirect_uri FROM developer_callbacks WHERE app_id=? AND store_id=?").bind(id,store).first())?.redirect_uri||"";
const boundChallenge=async(challenge,uri)=>uri?challenge+"."+await hash(uri):challenge;
function config(b){if(typeof b.name!=="string"||!b.name.trim()||b.name.trim().length>80||typeof b.description!=="string"||b.description.length>500||!validatedScopes(b.scopes)||typeof b.enabled!=="boolean")fail("Check name, description, scopes and status.");}
export async function developerManagement(db,shop,method,b,environment,origin,now=Date.now()){
 await initDeveloperEcosystem(db);const id=shop.id;
 if(method==="GET"){const rows=(await db.prepare("SELECT a.*,k.expires_at,k.revoked_at,g.expires_at AS refresh_expires_at,cb.redirect_uri FROM developer_apps a LEFT JOIN public_api_keys k ON k.id=a.id AND k.store_id=a.store_id LEFT JOIN developer_refresh_grants g ON g.app_id=a.id AND g.store_id=a.store_id LEFT JOIN developer_callbacks cb ON cb.app_id=a.id AND cb.store_id=a.store_id WHERE a.store_id=? ORDER BY a.created_at DESC").bind(id).all()).results;const logs=(await db.prepare("SELECT id,app_id,action,at FROM developer_app_audit WHERE store_id=? ORDER BY at DESC,id DESC LIMIT 100").bind(id).all()).results;const policy=await db.prepare("SELECT enabled FROM public_api_policy WHERE store_id=?").bind(id).first();const market=await marketplaceAppStates(db,id),byId=new Map(market.map(x=>[x.app_id,x]));return {apps:rows.map(x=>{const a=publicRow(x),i=byId.get(x.id);return i?{...a,marketplace:true,enabled:a.enabled&&i.status==="Installed"&&i.listing_status==="Published"}:a;}),audit:logs,apiEnabled:policy?.enabled===1,scopes,environment,baseUrl:origin+"/api/v1",tokenUrl:origin+"/api/developer/token"};}
 if(b.confirm!==true)fail("Explicit merchant confirmation required.");
 if(b.operation==="create"){config(b);const redirectUri=b.redirectUri?callbackUri(b.redirectUri):"";const count=await db.prepare("SELECT COUNT(*) AS n FROM developer_apps WHERE store_id=?").bind(id).first();if(count.n>=20)fail("Maximum 20 private applications per store.",409);const row={id:crypto.randomUUID(),store_id:id,name:b.name.trim(),description:b.description.trim(),scopes:JSON.stringify(b.scopes),enabled:b.enabled?1:0,revision:1,created_at:now,updated_at:now,redirect_uri:redirectUri};await db.batch([db.prepare("INSERT INTO developer_apps(id,store_id,name,description,scopes,enabled,revision,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(row.id,id,row.name,row.description,row.scopes,row.enabled,1,now,now),...(redirectUri?[db.prepare("INSERT INTO developer_callbacks(app_id,store_id,redirect_uri) VALUES(?,?,?)").bind(row.id,id,redirectUri)]:[]),audit(db,id,row.id,"Created",now),cleanup(db,id,now)]);return {app:publicRow(row)};}
 if(!uuid(b.id)||!integer(b.revision,1,Number.MAX_SAFE_INTEGER))fail("Invalid app reference.");
 const row=await db.prepare("SELECT * FROM developer_apps WHERE id=? AND store_id=?").bind(b.id,id).first();if(!row||row.revision!==b.revision)fail("Application unavailable or changed.",409);await assertMarketplaceGrant(db,row.id,id,!["authorize","browserAuthorize","browserDeny"].includes(b.operation));
 if(b.operation==="authorize"||b.operation==="browserAuthorize"||b.operation==="browserDeny"){const policy=await db.prepare("SELECT enabled FROM public_api_policy WHERE store_id=?").bind(id).first();if(!row.enabled||!policy?.enabled)fail("Enable the app and Public API first.",409);if(!validatedScopes(b.scopes)||b.scopes.some(x=>!JSON.parse(row.scopes).includes(x))||typeof b.challenge!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(b.challenge))fail("Select permitted scopes and enter a PKCE S256 challenge.");const browser=b.operation!=="authorize";let uri="",state="";if(browser){uri=callbackUri(b.redirectUri);if(uri!==await callbackOf(db,row.id,id)||typeof b.state!=="string"||! /^[A-Za-z0-9._~-]{16,256}$/.test(b.state)||b.responseType!=="code"||b.challengeMethod!=="S256")fail("Authorization request does not match registered callback.");state=b.state;if(b.operation==="browserDeny"){const target=new URL(uri);target.searchParams.set("error","access_denied");target.searchParams.set("state",state);return {redirect:target.href};}}const challenge=await boundChallenge(b.challenge,uri),code=random(),digest=await hash(code);const changed=await db.prepare("UPDATE developer_apps SET code_hash=?,challenge=?,code_expires=?,grant_scopes=?,revision=revision+1,updated_at=? WHERE id=? AND store_id=? AND revision=? AND enabled=1").bind(digest,challenge,now+300000,JSON.stringify(b.scopes),now,row.id,id,row.revision).run();if(changed.meta?.changes!==1)fail("Application changed.",409);await db.batch([audit(db,id,row.id,"Grant approved",now),cleanup(db,id,now)]);if(browser){const target=new URL(uri);target.searchParams.set("code",code);target.searchParams.set("state",state);return {redirect:target.href,expiresIn:300};}return {code,clientId:row.id,expiresIn:300,scopes:b.scopes};}
 if(!["update","revoke","delete"].includes(b.operation))fail("Unknown developer operation.");
 if(b.operation==="delete"&&row.enabled)fail("Disable the application before deletion.",409);
 let name=row.name,description=row.description,requested=row.scopes,enabled=0,redirectUri=await callbackOf(db,row.id,id);
 if(b.operation==="update"){config(b);name=b.name.trim();description=b.description.trim();requested=JSON.stringify(b.scopes);enabled=b.enabled?1:0;if(b.redirectUri!==undefined)redirectUri=b.redirectUri?callbackUri(b.redirectUri):"";}
 const result=await db.batch([
 db.prepare("UPDATE developer_apps SET name=?,description=?,scopes=?,enabled=?,revision=revision+1,updated_at=?,code_hash=NULL,challenge=NULL,code_expires=NULL,grant_scopes=NULL WHERE id=? AND store_id=? AND revision=?").bind(name,description,requested,enabled,now,row.id,id,row.revision),
 db.prepare("UPDATE public_api_keys SET revoked_at=?,revision=revision+1 WHERE id=? AND store_id=? AND EXISTS(SELECT 1 FROM developer_apps WHERE id=? AND store_id=? AND revision=? AND updated_at=?)").bind(now,row.id,id,row.id,id,row.revision+1,now),
 db.prepare("DELETE FROM developer_refresh_grants WHERE app_id=? AND store_id=? AND EXISTS(SELECT 1 FROM developer_apps WHERE id=? AND store_id=? AND revision=? AND updated_at=?)").bind(row.id,id,row.id,id,row.revision+1,now),
 ...(b.operation==="update"&&redirectUri?[db.prepare("INSERT INTO developer_callbacks(app_id,store_id,redirect_uri) SELECT id,store_id,? FROM developer_apps WHERE id=? AND store_id=? AND revision=? AND updated_at=? ON CONFLICT(app_id) DO UPDATE SET redirect_uri=excluded.redirect_uri WHERE developer_callbacks.store_id=excluded.store_id").bind(redirectUri,row.id,id,row.revision+1,now)]:b.operation==="delete"||b.operation==="update"?[db.prepare("DELETE FROM developer_callbacks WHERE app_id=? AND store_id=? AND EXISTS(SELECT 1 FROM developer_apps WHERE id=? AND store_id=? AND revision=? AND updated_at=?)").bind(row.id,id,row.id,id,row.revision+1,now)]:[]),
 ...(b.operation==="delete"?[db.prepare("DELETE FROM public_api_keys WHERE id=? AND store_id=? AND revoked_at IS NOT NULL AND EXISTS(SELECT 1 FROM developer_apps WHERE id=? AND store_id=? AND revision=? AND enabled=0 AND updated_at=?)").bind(row.id,id,row.id,id,row.revision+1,now),db.prepare("DELETE FROM developer_apps WHERE id=? AND store_id=? AND revision=? AND enabled=0 AND updated_at=?").bind(row.id,id,row.revision+1,now)]:[]),
 audit(db,id,row.id,b.operation,now),cleanup(db,id,now)]);
 if(result[0].meta?.changes!==1)fail("Application changed.",409);return {ok:true};
}
export async function developerCodeStore(db,b,now=Date.now()){
 if(b.grant_type!=="authorization_code"||!uuid(b.client_id)||typeof b.code!=="string"||! /^[a-f0-9]{64}$/.test(b.code)||typeof b.code_verifier!=="string"||! /^[A-Za-z0-9._~-]{43,128}$/.test(b.code_verifier))fail("Invalid authorization grant.",400);
 const digest=await hash(b.code),challenge=await boundChallenge(await pkceChallenge(b.code_verifier),b.redirect_uri===undefined?"":callbackUri(b.redirect_uri));
 let row;try{row=await db.prepare("SELECT * FROM developer_apps WHERE id=? AND enabled=1 AND code_hash=? AND challenge=? AND code_expires>?").bind(b.client_id,digest,challenge,now).first();}catch(e){if(!missing(e))throw e;}
 if(!row)fail("Invalid or expired authorization grant.",400);await assertMarketplaceGrant(db,row.id,row.store_id);return {...row,digest,challenge};
}
export async function exchangeDeveloperCode(db,b,environment,admission,now=Date.now()){
 if(b.grant_type==="refresh_token")return refreshDeveloperToken(db,b,environment,admission,now);
 const row=await developerCodeStore(db,b,now);await admission(row.store_id);await initDeveloperEcosystem(db);const token="bza_"+environment+"_"+random(),expires=now+3600000,digest=await hash(token),refresh="bzr_"+environment+"_"+random(),refreshDigest=await hash(refresh),refreshExpires=now+30*86400000;
 // Single transactional batch: insert/upsert only if the exact pending grant still
 // exists, then consume it. Concurrent exchanges cannot both mint an active key.
 const result=await db.batch([
 db.prepare("INSERT INTO public_api_keys(id,store_id,name,token_hash,prefix,scopes,rate,created_at,expires_at,revision) SELECT a.id,a.store_id,a.name,?,?,a.grant_scopes,60,?,?,1 FROM developer_apps a JOIN public_api_policy p ON p.store_id=a.store_id AND p.enabled=1 WHERE a.id=? AND a.store_id=? AND a.revision=? AND a.enabled=1 AND a.code_hash=? AND a.challenge=? AND a.code_expires>? ON CONFLICT(id) DO UPDATE SET name=excluded.name,token_hash=excluded.token_hash,prefix=excluded.prefix,scopes=excluded.scopes,rate=excluded.rate,expires_at=excluded.expires_at,revoked_at=NULL,revision=public_api_keys.revision+1,window_end=0,count=0 WHERE public_api_keys.store_id=excluded.store_id AND public_api_keys.prefix LIKE 'bza_%'").bind(digest,token.slice(0,18),now,expires,row.id,row.store_id,row.revision,row.digest,row.challenge,now),
 db.prepare("UPDATE developer_apps SET code_hash=NULL,challenge=NULL,code_expires=NULL,grant_scopes=NULL,revision=revision+1,updated_at=? WHERE id=? AND store_id=? AND revision=? AND code_hash=? AND EXISTS(SELECT 1 FROM public_api_keys WHERE id=? AND store_id=? AND token_hash=?)").bind(now,row.id,row.store_id,row.revision,row.digest,row.id,row.store_id,digest),
 db.prepare("INSERT INTO developer_refresh_grants(app_id,store_id,token_hash,expires_at,updated_at) SELECT id,store_id,?,?,? FROM public_api_keys WHERE id=? AND store_id=? AND token_hash=? ON CONFLICT(app_id) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at,updated_at=excluded.updated_at WHERE developer_refresh_grants.store_id=excluded.store_id").bind(refreshDigest,refreshExpires,now,row.id,row.store_id,digest),
 audit(db,row.store_id,row.id,"Token exchange",now),cleanup(db,row.store_id,now)]);
 if(result[0].meta?.changes!==1||result[1].meta?.changes!==1||result[2].meta?.changes!==1)fail("Invalid or expired authorization grant.",400);
 return {access_token:token,token_type:"Bearer",expires_in:3600,refresh_token:refresh,refresh_expires_in:30*86400,scope:JSON.parse(row.grant_scopes).join(" ")};
}
async function refreshDeveloperToken(db,b,environment,admission,now){
 if(!uuid(b.client_id)||typeof b.refresh_token!=="string"||!new RegExp("^bzr_"+environment+"_[a-f0-9]{64}$").test(b.refresh_token))fail("Invalid refresh grant.",400);
 const prior=await hash(b.refresh_token);let row;try{row=await db.prepare("SELECT g.*,k.scopes,k.revision AS key_revision FROM developer_refresh_grants g JOIN developer_apps a ON a.id=g.app_id AND a.store_id=g.store_id AND a.enabled=1 JOIN public_api_keys k ON k.id=g.app_id AND k.store_id=g.store_id AND k.revoked_at IS NULL JOIN public_api_policy p ON p.store_id=g.store_id AND p.enabled=1 WHERE g.app_id=? AND g.token_hash=? AND g.expires_at>?").bind(b.client_id,prior,now).first();}catch(e){if(!missing(e))throw e;}
 if(!row)fail("Invalid or expired refresh grant.",400);await assertMarketplaceGrant(db,row.app_id,row.store_id);await admission(row.store_id);
 const access="bza_"+environment+"_"+random(),refresh="bzr_"+environment+"_"+random(),accessHash=await hash(access),refreshHash=await hash(refresh),expires=now+3600000,refreshExpires=now+30*86400000;
 const result=await db.batch([
 db.prepare("UPDATE public_api_keys SET token_hash=?,prefix=?,expires_at=?,revision=revision+1,window_end=0,count=0 WHERE id=? AND store_id=? AND revision=? AND revoked_at IS NULL AND EXISTS(SELECT 1 FROM developer_refresh_grants g JOIN developer_apps a ON a.id=g.app_id AND a.store_id=g.store_id AND a.enabled=1 JOIN public_api_policy p ON p.store_id=g.store_id AND p.enabled=1 WHERE g.app_id=? AND g.store_id=? AND g.token_hash=? AND g.expires_at>?)").bind(accessHash,access.slice(0,18),expires,row.app_id,row.store_id,row.key_revision,row.app_id,row.store_id,prior,now),
 db.prepare("UPDATE developer_refresh_grants SET token_hash=?,expires_at=?,updated_at=? WHERE app_id=? AND store_id=? AND token_hash=? AND EXISTS(SELECT 1 FROM public_api_keys WHERE id=? AND store_id=? AND token_hash=?)").bind(refreshHash,refreshExpires,now,row.app_id,row.store_id,prior,row.app_id,row.store_id,accessHash),
 audit(db,row.store_id,row.app_id,"Token refreshed",now),cleanup(db,row.store_id,now)]);
 if(result[0].meta?.changes!==1||result[1].meta?.changes!==1)fail("Refresh grant already used or revoked.",400);
 return {access_token:access,token_type:"Bearer",expires_in:3600,refresh_token:refresh,refresh_expires_in:30*86400,scope:JSON.parse(row.scopes).join(" ")};
}
export async function assertDeveloperGrant(db,key){
 if(!key.prefix.startsWith("bza_"))return;await assertMarketplaceGrant(db,key.id,key.store_id);
 let row;try{row=await db.prepare("SELECT enabled,scopes FROM developer_apps WHERE id=? AND store_id=?").bind(key.id,key.store_id).first();}catch(e){if(!missing(e))throw e;}
 if(!row?.enabled||JSON.parse(key.scopes).some(s=>!JSON.parse(row.scopes).includes(s)))fail("Application access revoked.",401);
}
export const developerManifest=(origin,environment)=>({name:"Buildzy Developer Center",version:"1.0.0",environment,apiBase:origin+"/api/v1",openapi:origin+"/api/v1/openapi.json",tokenEndpoint:origin+"/api/developer/token",sandbox:origin+"/api/developer/sandbox",authorization:{type:"merchant-approved authorization code",authorizationEndpoint:origin+"/admin.html",browserConsent:true,challengeMethod:"S256",codeLifetime:300,accessTokenLifetime:3600,refreshTokenLifetime:2592000,refreshRotation:true},sdk:{javascript:origin+"/developer-sdk/buildzy.mjs",python:origin+"/developer-sdk/buildzy.py",guide:origin+"/developer-sdk/README.md"},scopes,changes:[{version:"1.0.0",features:["Scoped private apps","PKCE grants","API v1","Webhook integration","JavaScript and Python SDKs","Synthetic sandbox"]}]});
export function sandboxExample(b){
 const products=[{id:1,name:"Sample tea",sku:"DEMO-TEA",price:250,stock:25,version:1,published:true},{id:2,name:"Sample honey",sku:"DEMO-HONEY",price:900,stock:10,version:1,published:true}];
 if(b.operation==="store")return {synthetic:true,data:{id:0,name:"Buildzy sandbox",currency:"PKR",country:"PK"}};
 if(b.operation==="products")return {synthetic:true,data:products,nextCursor:null};
 if(b.operation==="inventory"){return {synthetic:true,data:products.map(p=>({id:p.id,stock:p.stock,available:p.stock,version:p.version})),nextCursor:null};}
 if(b.operation==="orders")return {synthetic:true,data:[{id:1,status:"Pending",total:250,country:"PK",items:[{productId:1,quantity:1,unitPrice:250}]}],nextCursor:null};
 if(b.operation==="quote"){if(!Array.isArray(b.items)||b.items.length<1||b.items.length>10)fail("Provide 1 to 10 synthetic order lines.");const seen=new Set();let subtotal=0;for(const i of b.items){const p=products.find(p=>p.id===i.productId);if(!p||!integer(i.quantity,1,p.stock)||seen.has(i.productId))fail("Invalid demo item or quantity.");seen.add(i.productId);subtotal+=p.price*i.quantity;}return {synthetic:true,subtotal,shipping:100,tax:0,total:subtotal+100,notice:"Fixture only; no checkout, payment, stock change or live order."};}
 if(b.operation==="webhook")return {synthetic:true,id:"demo-event",type:"order.created",apiVersion:"v1",storeId:0,data:{id:1,status:"Pending",total:250}};
 fail("Unknown sandbox operation.",404);
}
