// Server-only Google Search Console credentials, isolated per tenant in D1.
const scope="https://www.googleapis.com/auth/webmasters.readonly";
const enc=new TextEncoder(),dec=new TextDecoder();
const fail=(m,status=400)=>{throw Object.assign(new Error(m),{status});};
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
const un64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function key(env){return crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",enc.encode(env.GSC_ENCRYPTION_SECRET)),{name:"AES-GCM"},false,["encrypt","decrypt"]);}
async function seal(env,id,value){const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+"."+b64(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(String(id))},await key(env),enc.encode(JSON.stringify(value))));}
async function open(env,id,value){const [iv,cipher]=value.split(".");return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:un64(iv),additionalData:enc.encode(String(id))},await key(env),un64(cipher))));}
async function google(url,options){let r;try{r=await fetch(url,{...options,signal:AbortSignal.timeout(15000)});}catch{fail("Google API is unreachable.",502);}let data;try{data=await r.json();}catch{fail("Google returned an invalid response.",502);}return {status:r.status,ok:r.ok,data};}
export async function searchConsole(env,shop,method,b){
 const configured=!!(env.GSC_CLIENT_ID&&env.GSC_CLIENT_SECRET&&env.GSC_ENCRYPTION_SECRET?.length>=32);
 if(!configured){if(method==="GET")return {configured:false,connected:false};fail("Platform Google OAuth secrets are not configured.",503);}
 const db=env.DB,id=String(shop.id);
 await db.prepare("CREATE TABLE IF NOT EXISTS gsc_credentials (store_id TEXT PRIMARY KEY, sealed TEXT NOT NULL)").run();
 const row=await db.prepare("SELECT sealed FROM gsc_credentials WHERE store_id=?").bind(id).first();
 const save=async value=>db.prepare("INSERT INTO gsc_credentials(store_id,sealed) VALUES(?,?) ON CONFLICT(store_id) DO UPDATE SET sealed=excluded.sealed").bind(id,await seal(env,id,value)).run();
 let credentials=row?await open(env,id,row.sealed):null;
 if(method==="GET")return {configured:true,connected:!!credentials,clientId:env.GSC_CLIENT_ID};
 if(b.action==="disconnect"){if(credentials){const rev=await fetch("https://oauth2.googleapis.com/revoke",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({token:credentials.refresh_token}),signal:AbortSignal.timeout(10000)}).catch(()=>null);if(!rev?.ok&&rev?.status!==400)fail("Google revocation failed; retry disconnect.",502);}await db.prepare("DELETE FROM gsc_credentials WHERE store_id=?").bind(id).run();return {connected:false};}
 async function exchange(params){return google("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({...params,client_id:env.GSC_CLIENT_ID,client_secret:env.GSC_CLIENT_SECRET})});}
 if(b.action==="connect"){if(typeof b.code!=="string"||b.code.length>4096||!b.code)fail("Authorization code required.");const t=await exchange({code:b.code,grant_type:"authorization_code",redirect_uri:env.PAGES_ORIGIN});if(!t.ok||!t.data.refresh_token)fail("Google did not grant offline access. Reconnect and grant consent.",400);if(!String(t.data.scope||"").split(" ").includes(scope))fail("Search Console read access is required.",403);credentials={refresh_token:t.data.refresh_token,access_token:t.data.access_token,expires:Date.now()+Number(t.data.expires_in||3600)*1000};await save(credentials);return {connected:true};}
 if(!credentials)fail("Connect Google Search Console first.",409);
 async function access(force=false){if(!force&&credentials.access_token&&credentials.expires>Date.now()+60000)return credentials.access_token;const t=await exchange({grant_type:"refresh_token",refresh_token:credentials.refresh_token});if(!t.ok){if(t.data.error==="invalid_grant"){await db.prepare("DELETE FROM gsc_credentials WHERE store_id=?").bind(id).run();fail("Google authorization revoked or expired. Reconnect.",401);}fail("Google token renewal failed.",502);}credentials={...credentials,access_token:t.data.access_token,refresh_token:t.data.refresh_token||credentials.refresh_token,expires:Date.now()+Number(t.data.expires_in||3600)*1000};await save(credentials);return credentials.access_token;}
 async function request(path,body){const url="https://www.googleapis.com/webmasters/v3/"+path;const send=async token=>google(url,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});let r=await send(await access());if(r.status===401)r=await send(await access(true));if(!r.ok)fail("Google Search Console API returned HTTP "+r.status,r.status===403?403:502);return r.data;}
 if(b.action==="keywordSettings"){
  await db.prepare("CREATE TABLE IF NOT EXISTS gsc_keywords(store_id TEXT PRIMARY KEY,settings TEXT NOT NULL)").run();
  const saved=await db.prepare("SELECT settings FROM gsc_keywords WHERE store_id=?").bind(id).first();
  const current=saved?JSON.parse(saved.settings):{keywords:[],property:""};
  const revision=saved?(current.revision??"legacy"):"";
  if(b.save!==true)return {...current,revision};

  const keywords=Array.isArray(b.keywords)?[...new Set(b.keywords.map(v=>typeof v==="string"?v.trim().toLowerCase():"").filter(Boolean))]:[];
  if(keywords.length>50||keywords.some(v=>v.length>120))fail("Maximum 50 keywords of up to 120 characters.");
  if(typeof b.property!=="string"||b.property.length>512)fail("Invalid property.");
  const conflict=()=>fail("Watchlist changed. Refresh connection and review the saved keywords before retrying.",409);
  if((b.revision??"")!==revision)conflict();
  const sites=(await request("sites")).siteEntry||[];
  if(!sites.some(x=>x.siteUrl===b.property&&x.permissionLevel!=="siteUnverifiedUser"))fail("Google property is not authorized.",403);

  // Google verification can overlap another save. Compare the exact snapshot in the write.
  const next={keywords,property:b.property,revision:crypto.randomUUID()};
  const json=JSON.stringify(next);
  const result=saved
   ?await db.prepare("UPDATE gsc_keywords SET settings=? WHERE store_id=? AND settings=?").bind(json,id,saved.settings).run()
   :await db.prepare("INSERT INTO gsc_keywords(store_id,settings) VALUES(?,?) ON CONFLICT(store_id) DO NOTHING").bind(id,json).run();
  if(result.meta?.changes!==1)conflict();
  return next;
 }
 if(!["test","report","keywords"].includes(b.action))fail("Unknown Search Console action.");
 const sites=(await request("sites")).siteEntry||[];const properties=sites.filter(x=>x.permissionLevel!=="siteUnverifiedUser");
 if(b.action==="test")return {connected:true,properties,checkedAt:new Date().toISOString(),tokenExpiresAt:new Date(credentials.expires).toISOString(),status:"Google Search Console API connected"};
 if(!properties.some(x=>x.siteUrl===b.property))fail("Google property is not authorized.",403);
 const days=[7,30,90].includes(b.days)?b.days:30,end=new Date(Date.now()-3*86400000),start=new Date(end.getTime()-(days-1)*86400000);
 if(b.action==="keywords"){const keywords=Array.isArray(b.keywords)?[...new Set(b.keywords.map(x=>typeof x==="string"?x.trim().toLowerCase():"").filter(Boolean))]:[];if(!keywords.length||keywords.length>50||keywords.some(x=>x.length>120))fail("Select 1–50 valid keywords.");const endDate=end.toISOString().slice(0,10),startDate=start.toISOString().slice(0,10),queryPath="sites/"+encodeURIComponent(b.property)+"/searchAnalytics/query";const escape=x=>Array.from(x).map(c=>"\\.^$|?*+()[]{}".includes(c)?"\\"+c:c).join("");const rows=[];for(let i=0;i<keywords.length;i+=10){const batch=keywords.slice(i,i+10);const expression="(?i)^(?:"+batch.map(escape).join("|")+")$";const report=await request(queryPath,{startDate,endDate,dimensions:["query","date"],dimensionFilterGroups:[{filters:[{dimension:"query",operator:"includingRegex",expression}]}],rowLimit:25000,dataState:"final"});rows.push(...(report.rows||[]));}return {rows,startDate,endDate,checkedAt:new Date().toISOString()};}
 const report=await request("sites/"+encodeURIComponent(b.property)+"/searchAnalytics/query",{startDate:start.toISOString().slice(0,10),endDate:end.toISOString().slice(0,10),dimensions:["query"],rowLimit:250});return {rows:report.rows||[],checkedAt:new Date().toISOString()};
}
