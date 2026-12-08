// Versioned Buildzy supplier contract; only platform-approved HTTPS origins.
// Credentials are encrypted per tenant, supplier and connection revision.
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=x=>btoa(String.fromCharCode(...new Uint8Array(x))),bytes=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
const validId=x=>typeof x==="string"&&/^[A-Za-z0-9._-]{1,120}$/.test(x);
const schema="CREATE TABLE IF NOT EXISTS supplier_api_credentials (store_id TEXT NOT NULL,supplier_id TEXT NOT NULL,revision TEXT NOT NULL,iv TEXT NOT NULL,cipher TEXT NOT NULL,PRIMARY KEY(store_id,supplier_id))";
function config(s){return s.supplierProcurement||{suppliers:[],orders:[]};}
function endpoint(env,value){
 let u;try{u=new URL(value);}catch{fail("Enter approved HTTPS supplier API base URL.");}
 const allowed=String(env.SUPPLIER_API_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
 if(u.protocol!=="https:"||u.username||u.password||u.search||u.hash||u.port||!allowed.includes(u.origin)||!/^\/[A-Za-z0-9/_-]*$/.test(u.pathname)||u.pathname.includes("//"))fail("Supplier API origin must be explicitly approved by the platform.",403);
 return u.origin+u.pathname.replace(/\/$/,"");
}
async function key(env){const s=env.MARKETING_ENCRYPTION_SECRET||env.PAYMENT_ENCRYPTION_SECRET;if(typeof s!=="string"||s.length<32)fail("Supplier encryption not configured.",503);return crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",enc.encode("buildzy:supplier-api:v1:"+s)),"AES-GCM",false,["encrypt","decrypt"]);}
const aad=(store,id,revision)=>enc.encode(JSON.stringify([String(store),id,revision]));
export async function supplierConnectionView(env,s){await env.DB.prepare(schema).run();const r=await env.DB.prepare("SELECT supplier_id,revision FROM supplier_api_credentials WHERE store_id=?").bind(String(s.id)).all();return {connections:r.results.filter(x=>config(s).suppliers.some(y=>y.id===x.supplier_id)).map(x=>({supplierId:x.supplier_id,revision:x.revision})),allowedOrigins:String(env.SUPPLIER_API_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean)};}
export async function configureSupplierConnection(env,s,b){if(!config(s).suppliers.some(x=>x.id===b.supplierId)||b.confirm!==true)fail("Select supplier and confirm connection.");const id=String(s.id),supplier=b.supplierId;await env.DB.prepare(schema).run();
 if(config(s).orders.some(o=>o.supplierId===supplier&&["API queued","API sending","API review"].includes(o.status)))fail("Resolve outstanding API submissions before changing connection.",409);
 const old=await env.DB.prepare("SELECT revision FROM supplier_api_credentials WHERE store_id=? AND supplier_id=?").bind(id,supplier).first();if((old?.revision||null)!==(b.expectedRevision||null))fail("Connection changed. Refresh.",409);
 if(b.clear===true){await env.DB.prepare("DELETE FROM supplier_api_credentials WHERE store_id=? AND supplier_id=? AND revision=?").bind(id,supplier,old?.revision||"").run();return supplierConnectionView(env,s);}
 const base=endpoint(env,b.baseUrl);if(typeof b.token!=="string"||!/^[\x21-\x7e]{8,2048}$/.test(b.token))fail("Enter supplier bearer token.");
 const revision=crypto.randomUUID(),iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad(id,supplier,revision)},await key(env),enc.encode(JSON.stringify({base,token:b.token})));
 const result=old?await env.DB.prepare("UPDATE supplier_api_credentials SET revision=?,iv=?,cipher=? WHERE store_id=? AND supplier_id=? AND revision=?").bind(revision,b64(iv),b64(cipher),id,supplier,old.revision).run():await env.DB.prepare("INSERT OR IGNORE INTO supplier_api_credentials VALUES(?,?,?,?,?)").bind(id,supplier,revision,b64(iv),b64(cipher)).run();
 if(result.meta?.changes!==1)fail("Connection changed. Refresh.",409);return supplierConnectionView(env,s);
}
export async function supplierCredentials(env,s,id,revision){await env.DB.prepare(schema).run();const row=await env.DB.prepare("SELECT * FROM supplier_api_credentials WHERE store_id=? AND supplier_id=?").bind(String(s.id),id).first();if(!row||row.revision!==revision)fail("Supplier connection changed.",409);const c=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(row.iv),additionalData:aad(s.id,id,revision)},await key(env),bytes(row.cipher))));return {...c,base:endpoint(env,c.base)};}
export async function supplierRevision(env,s,id){await env.DB.prepare(schema).run();return (await env.DB.prepare("SELECT revision FROM supplier_api_credentials WHERE store_id=? AND supplier_id=?").bind(String(s.id),id).first())?.revision||null;}
export function queueSupplierOrder(s,b,revision){const c=config(s),o=c.orders.find(x=>x.id===b.id);if(b.revision!==c.revision||b.confirm!==true||!revision||!o||o.status!=="Draft"||!c.suppliers.some(x=>x.id===o.supplierId&&x.enabled)||o.received)fail("Select unchanged draft and connected supplier.",409);o.status="API queued";o.api={connection:revision,requestId:o.id};c.revision++;return o;}
export function nextSupplierOrder(s){return config(s).orders.find(o=>o.status==="API queued"&&o.api?.connection)||null;}
export function reserveSupplierOrder(s,a,revision,at=new Date().toISOString()){const c=config(s),o=c.orders.find(x=>x.id===a.id);if(!o||o.status!=="API queued"||o.api.connection!==revision||JSON.stringify(o)!==JSON.stringify(a)||!c.suppliers.some(x=>x.id===o.supplierId&&x.enabled))return null;o.status="API sending";o.api.attemptAt=at;c.revision++;return structuredClone(o);}
export function supplierOrderValid(s,a){const o=config(s).orders.find(x=>x.id===a.id);return !!o&&o.status==="API sending"&&JSON.stringify(o)===JSON.stringify(a)&&config(s).suppliers.some(x=>x.id===o.supplierId&&x.enabled);}
export function finishSupplierOrder(s,a,result){const c=config(s),o=c.orders.find(x=>x.id===a.id);if(!o||o.status!=="API sending"||o.api?.attemptAt!==a.api.attemptAt)return;o.status=result.status==="Accepted"?"Ordered":"API review";o.api.reference=result.reference||"";o.api.checkedAt=new Date().toISOString();if(o.status==="Ordered")o.orderedAt=o.api.checkedAt;c.revision++;}
export function cancelSupplierQueue(s,b){const c=config(s),o=c.orders.find(x=>x.id===b.id);if(b.revision!==c.revision||b.confirm!==true||o?.status!=="API queued")fail("Only unsent API requests can be cancelled.",409);o.status="Draft";delete o.api;c.revision++;}
export function markSupplierReviewed(s,b){const c=config(s),o=c.orders.find(x=>x.id===b.id);if(b.revision!==c.revision||b.confirm!==true||!o||!(o.status==="API review"||o.status==="API sending"&&Date.now()-Date.parse(o.api?.attemptAt)>900000)||!["accepted","notOrdered"].includes(b.outcome))fail("Verify supplier order manually before resolving.",409);if(b.outcome==="accepted"&&!validId(b.reference))fail("Enter verified supplier order reference.");o.status=b.outcome==="accepted"?"Ordered":"Cancelled";o.api.reference=b.reference||"";o.api.reviewedAt=new Date().toISOString();if(o.status==="Ordered")o.orderedAt=o.api.reviewedAt;c.revision++;}
function exact(o,x){return x&&x.clientOrderId===o.id&&x.supplierSku===o.supplierSku&&x.quantity===o.quantity&&x.currency===o.currency&&x.unitCostMinor===Math.round(o.unitCost*100)&&validId(x.orderId)&&["accepted","processing","shipped","delivered"].includes(x.status);}
export async function submitSupplierOrder(c,o,guard,fetcher=fetch){const review={status:"Review"};const opts={redirect:"manual",signal:AbortSignal.timeout(10000),headers:{Authorization:"Bearer "+c.token,Accept:"application/json","Content-Type":"application/json","Idempotency-Key":o.id}};
 const url=c.base+"/purchase-orders",read=()=>fetcher(url+"/"+encodeURIComponent(o.id),opts);
 const prior=await read();if(prior.ok){const x=await prior.json();return exact(o,x)?{status:"Accepted",reference:x.orderId}:review;}if(prior.status!==404||!await guard())return review;
 const body={clientOrderId:o.id,supplierSku:o.supplierSku,quantity:o.quantity,currency:o.currency,unitCostMinor:Math.round(o.unitCost*100),warehouseReference:o.warehouseId};
 const response=await fetcher(url,{...opts,method:"POST",body:JSON.stringify(body)});if(![200,201,202,409].includes(response.status))return review;
 const after=await read();if(!after.ok)return review;const x=await after.json();return exact(o,x)?{status:"Accepted",reference:x.orderId}:review;
}
