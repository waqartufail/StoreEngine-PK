// Local integration tests without network access or a Cloudflare account.
// Node >= 22 includes node:sqlite (experimental on some versions).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import worker from "./worker.mjs";
import {onRequest as pagesApi} from "../functions/api/[[path]].js";
import { hash, seed, store } from "../checkout-service/engine.mjs";
import { menuValidationError, readStoreMenu } from "../frontend/src/menuConfig.js";
import { shippingCents, validCityRates } from "../frontend/src/shippingRates.js";
import { inlineParts, descriptionBlocks } from "../frontend/src/descriptionBlocks.js";
import { readSharePlatforms, shareProductUrl } from "../frontend/src/shareConfig.js";

class Statement {
  constructor(db, sql, parameters = []) { this.db = db; this.sql = sql; this.parameters = parameters; }
  bind(...parameters) { return new Statement(this.db, this.sql, parameters); }
  async first() { return this.db.prepare(this.sql).get(...this.parameters) ?? null; }
  async all() { return { results: this.db.prepare(this.sql).all(...this.parameters) }; }
  async run() { return { meta: this.db.prepare(this.sql).run(...this.parameters) }; }
}
class TestD1 {
  constructor() { this.db = new DatabaseSync(":memory:"); }
  prepare(sql) { return new Statement(this.db, sql); }
  async batch(statements) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const results = statements.map((stmt) => {
        const prepared = this.db.prepare(stmt.sql);
        return /^\s*SELECT\b/i.test(stmt.sql)
          ? { results: prepared.all(...stmt.parameters) }
          : { meta: prepared.run(...stmt.parameters), results: [] };
      });
      this.db.exec("COMMIT");
      return results;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
}
const database = new TestD1();
database.db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
const env = {
  DB: database,
  PAGES_ORIGIN: "https://waqartufail.github.io",
  BOOTSTRAP_TOKEN: "test-secret",
  FIREBASE_PROJECT_ID: "storeengine-test",
  FIREBASE_API_KEY: "public-test-key",
};
const users = new Map([
  ["exec-1", { email: "executive@example.com", emailVerified: true }],
  ["merchant-1", { email: "merchant@example.com", emailVerified: true }],
  ["new-1", { email: "new@example.com", emailVerified: false }],
  ["new-dev-1", { email: "new-dev@example.com", emailVerified: false }],
]);
function firebaseToken(uid) {
  const base64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return [
    base64({ alg: "RS256" }),
    base64({
      aud: env.FIREBASE_PROJECT_ID,
      iss: "https://securetoken.google.com/" + env.FIREBASE_PROJECT_ID,
      exp: Math.floor(Date.now() / 1000) + 3000,
      sub: uid,
      firebase:{sign_in_provider:users.get(uid)?.provider||"password"},
    }),
    "test-signature".repeat(12),
  ].join(".");
}
const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  if (String(url).includes("identitytoolkit.googleapis.com")) {
    const userId = globalThis.__testAuthUid;
    const user = users.get(userId);
    return user ? Response.json({ users: [{ localId: userId, ...user }] }) :
      Response.json({ error: { message: "INVALID_ID_TOKEN" } }, { status: 401 });
  }
  return realFetch(url);
};
async function withUser(uid, fn) {
  globalThis.__testAuthUid = uid;
  try { return await fn(); }
  finally { globalThis.__testAuthUid = null; }
}
async function api(path, method = "GET", body, token, origin = "https://waqartufail.github.io") {
  const headers = { "Origin": origin, "X-NW-Request": "portal" };
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const fullPath = path === "/health" || path.startsWith("/internal/") ? path : "/api" + path;
  const response = await worker.fetch(new Request("https://storeengine-api.test" + fullPath, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  }), env);
  return { code: response.status, data: response.status === 204 ? null : await response.json() };
}
assert.deepEqual(await api("/health"), { code: 200, data: { status: "ok", database: "connected", initialized: false } });
const shop = store(1, "Test Store", "Owner", "merchant@example.com", await hash("merchant-password-123"), "test-store");
shop.status = "Active";
shop.plan = "Lifetime";
shop.products = [{
  id: 1, name: "Test Product", stock: 1, version: 0, price: 500, salePrice: 500,
  shippingCharge: 0, weightKg: 0.5, promoLabel: "", netQuantity: 0, netUnit: "",
}];
const initial = {
  ...seed(),
  googleClientId: "legacy-workspace.apps.googleusercontent.com",
  origin: env.PAGES_ORIGIN,
  executive: { email: "executive@example.com", identity: await hash("executive-password-123") },
  stores: [shop], nextStore: 2, nextProduct: 2,
};
const secretHeaders = { Authorization: "Bearer test-secret", "Content-Type": "application/json" };
const bootstrap = await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap", {
  method: "POST", headers: secretHeaders, body: JSON.stringify(initial),
}), env);
assert.equal(bootstrap.status, 200);
assert.equal((await api("/health")).data.initialized, true);
// Same-origin DEV gateway must route to DEV and reject cross-environment bindings.
{
 const devOrigin="https://storeengine-dev-web.pages.dev";
 const previewOrigin="https://build-check.storeengine-dev-web.pages.dev";
 const devEnv={...env,PAGES_ORIGIN:devOrigin,FIREBASE_PROJECT_ID:"buildzy-dev",GOOGLE_CLIENT_ID:"dev-firebase.apps.googleusercontent.com",CUSTOM_DOMAIN_API_HOST:"storeengine-api-dev.samar4250.workers.dev"};
 const binding={API:{fetch:req=>worker.fetch(req,devEnv)}};
 const request=(path,options={})=>new Request(previewOrigin+path,options);
 const call=(path,options={},bindings=binding)=>pagesApi({request:request(path,options),env:bindings});
 const limited=await call("/api/connection-health",{},{API:{fetch:async()=>Response.json({code:"D1_DAILY_QUOTA",message:"sensitive"},{status:503,headers:{"X-Buildzy-Environment":"dev","Retry-After":"125"}})}});
 assert.equal(limited.status,503);assert.equal(limited.headers.get("Retry-After"),"125");
 assert.equal(limited.headers.get("Cache-Control"),"no-store");assert.doesNotMatch(await limited.text(),/sensitive/);
 const health=await call("/api/connection-health");assert.equal(health.status,200);assert.equal((await health.json()).environment,"dev");
 assert.equal((await call("/api/directory")).status,200);
 const google=await call("/api/auth/owner/google");assert.equal(google.status,200);assert.equal((await google.json()).clientId,devEnv.GOOGLE_CLIENT_ID);
 const legacyGoogle=await api("/auth/owner/google");assert.equal(legacyGoogle.data.clientId,"legacy-workspace.apps.googleusercontent.com");
 const missingGoogle={API:{fetch:req=>worker.fetch(req,{...devEnv,GOOGLE_CLIENT_ID:""})}};
 assert.equal((await (await call("/api/auth/owner/google",{},missingGoogle)).json()).clientId,"");
 assert.equal((await call("/api/connection-health",{},{})).status,503);
 assert.equal((await call("/api/directory",{headers:{Origin:"https://other.example"}})).status,403);
 assert.equal((await call("/api/admin/settings")).status,401);
 const wrong={API:{fetch:req=>worker.fetch(req,env)}};
 assert.equal((await call("/api/connection-health",{},wrong)).status,503);
 assert.equal((await call("/api/stores/test-store/search-analytics",{method:"POST",headers:{"Content-Type":"application/json","X-NW-Request":"portal",Origin:previewOrigin},body:JSON.stringify({term:"test",noResults:false})},wrong)).status,409);
 const mutation=await call("/api/stores/test-store/search-analytics",{method:"POST",headers:{"Content-Type":"application/json","X-NW-Request":"portal",Origin:previewOrigin},body:JSON.stringify({term:"gateway-test",noResults:false})});
 assert.equal(mutation.status,200);
 database.db.exec("DELETE FROM search_daily"); // Do not alter later analytics expectations.
}
assert.equal((await api("/directory")).data[0].slug, "test-store");
{
 // QA must never use imported DEV/production or workspace OAuth audiences.
 const qaOrigin="https://storeengine-qa-web.pages.dev";
 const qaEnv={...env,PAGES_ORIGIN:qaOrigin,FIREBASE_PROJECT_ID:"buildzy-qa",GOOGLE_CLIENT_ID:"1023340707006-cmgc7tber4oake10070rpfiupgk5r8l8.apps.googleusercontent.com",CUSTOM_DOMAIN_API_HOST:"storeengine-api-qa.samar4250.workers.dev"};
 const qaCall=(environment)=>worker.fetch(new Request("https://"+environment.CUSTOM_DOMAIN_API_HOST+"/api/auth/owner/google",{headers:{Origin:qaOrigin}}),environment);
 const qaGoogle=await qaCall(qaEnv);assert.equal(qaGoogle.status,200);assert.equal((await qaGoogle.json()).clientId,qaEnv.GOOGLE_CLIENT_ID);
 const qaNoClient=await qaCall({...qaEnv,GOOGLE_CLIENT_ID:""});assert.equal(qaNoClient.status,200);assert.equal((await qaNoClient.json()).clientId,"");
 const existing=await api("/auth/owner/google");assert.equal(existing.data.clientId,"legacy-workspace.apps.googleusercontent.com");
 console.log("QA_GOOGLE_BINDING passed: QA environment client wins stale workspace, missing QA client fails closed, legacy behavior preserved.");
}
// Hosting cutover: an already-initialized workspace follows the new exact
// deployment origin without bootstrap, data import or database changes.
const oldPagesOrigin=env.PAGES_ORIGIN;
env.PAGES_ORIGIN="https://storeenginepk.pages.dev";
env.PAGES_LEGACY_ORIGIN=oldPagesOrigin;
assert.equal((await api("/directory","GET",undefined,undefined,env.PAGES_ORIGIN)).data[0].slug,"test-store");
assert.equal((await api("/directory")).code,200);
assert.equal((await api("/directory","GET",undefined,undefined,"https://storeenginepk.pages.dev.evil.example")).code,403);
const preflight=await worker.fetch(new Request("https://storeengine-api.test/api/admin/settings",{method:"OPTIONS",headers:{Origin:env.PAGES_ORIGIN}}),env);
assert.equal(preflight.status,204);
assert.equal(preflight.headers.get("Access-Control-Allow-Origin"),env.PAGES_ORIGIN);
delete env.PAGES_LEGACY_ORIGIN;
assert.equal((await api("/directory")).code,403);
assert.equal((await api("/directory","GET",undefined,undefined,env.PAGES_ORIGIN)).code,200);
env.PAGES_ORIGIN=oldPagesOrigin;
assert.equal((await api("/auth/owner/login", "POST", { email: "executive@example.com", password: "bad" })).code, 401);
const owner = await withUser("exec-1", () =>
  api("/auth/owner/login", "POST", { firebaseIdToken: firebaseToken("exec-1") }));
assert.equal(owner.code, 200);
{
 users.set("delegate-1",{email:"delegate@example.com",emailVerified:true});
 const added=await withUser("delegate-1",()=>api("/owner/executives","POST",{email:"delegate@example.com",firebaseIdToken:firebaseToken("delegate-1")},owner.data.token));
 assert.equal(added.code,200);
 const login=await withUser("delegate-1",()=>api("/auth/owner/login","POST",{firebaseIdToken:firebaseToken("delegate-1")}));
 assert.equal(login.code,200);const t=login.data.token;
 const access=()=>api("/owner/access","GET",undefined,t);
 const grant=permissions=>api("/owner/executive-permissions","PUT",{email:"delegate@example.com",permissions,confirm:true},owner.data.token);
 assert.deepEqual((await access()).data,{primary:false,permissions:[]});
 assert.equal((await api("/owner/package-features","GET",undefined,t)).code,403);
 assert.equal((await api("/owner/executive-permissions","PUT",{email:"delegate@example.com",permissions:["plans.manage"],confirm:true},t)).code,403);
 assert.equal((await grant(["invalid.permission"])).code,400);
 assert.equal((await grant(["plans.manage","payments.manage","stores.lifecycle"])).code,200);
 assert.deepEqual((await access()).data.permissions,["payments.manage","plans.manage","stores.lifecycle"]);
 assert.equal((await api("/owner/package-features","GET",undefined,t)).code,200);
 assert.equal((await api("/owner/payment-methods","GET",undefined,t)).code,200);
 assert.equal((await api("/owner/security-policy","GET",undefined,t)).code,403);
 assert.equal((await api("/owner/stores/1","DELETE",{},t)).code,403);
 assert.equal((await grant([])).code,200);
 assert.equal((await api("/owner/package-features","GET",undefined,t)).code,403);
 assert.equal((await api("/owner/payment-methods","GET",undefined,t)).code,403);
 assert.equal((await api("/owner/stores","GET",undefined,t)).code,200);
 assert.equal((await api("/owner/executive-status","PUT",{email:"delegate@example.com",status:"Suspended",confirm:true},owner.data.token)).code,200);
 assert.equal((await access()).code,401);
 console.log("Executive grant, scope, revocation and primary-only boundaries verified");
}

assert.equal((await api("/owner/stores", "GET", undefined, owner.data.token)).data[0].status, "Active");
let merchant = await withUser("merchant-1", () =>
  api("/auth/admin/login", "POST", { firebaseIdToken: firebaseToken("merchant-1") }));
assert.equal(merchant.code, 200);
assert.equal((await api("/stores/test-store/search-analytics","POST",{term:"Soap",noResults:false})).code,200);
assert.equal((await api("/stores/test-store/search-analytics","POST",{term:"soap",noResults:true})).code,200);
assert.equal((await api("/stores/test-store/search-analytics","POST",{term:"private@example.com",noResults:true})).data.recorded,false);
const searchStats=(await api("/admin/search-analytics?days=7","GET",undefined,merchant.data.token)).data;
assert.equal(searchStats.total,2);assert.equal(searchStats.misses,1);assert.equal(searchStats.uniqueTerms,1);assert.equal(searchStats.popular[0].term,"soap");
assert.equal((await api("/admin/search-analytics")).code,401);
const presence=async()=> (await api("/owner/stores","GET",undefined,owner.data.token)).data.find(s=>s.id===1);
assert.equal((await presence()).adminOnline,true);
assert.equal((await presence()).lastLogoutAt,null);
database.db.exec("UPDATE admin_presence SET last_seen=last_seen-120000 WHERE store_id=1");
assert.equal((await presence()).adminOnline,false);
assert.equal((await presence()).lastLogoutAt,null);
assert.equal((await api("/admin/access","GET",undefined,merchant.data.token)).code,204);
for(const [path,field] of [["/admin/marketplace-oauth","providers"],["/admin/bank-integration","accounts"],["/admin/meta-checkout","enabled"],["/admin/supplier-procurement","rules"],["/admin/supplier-api","connections"]]){
 const result=await api(path,"GET",undefined,merchant.data.token);
 assert.equal(result.code,200,path+" authenticated GET: "+JSON.stringify(result.data));
 assert.ok(Object.hasOwn(result.data,field),path+" response must expose "+field);
 assert.equal((await api(path)).code,401,path+" requires authentication");
}

{
 const settings=(await api("/admin/settings","GET",undefined,merchant.data.token)).data;
 const body={version:settings.version,seo:settings.brand.seo||{}};
 const headers={Origin:env.PAGES_ORIGIN,"X-NW-Request":"portal","Content-Type":"application/json",Authorization:"Bearer "+merchant.data.token,"X-Buildzy-Offline-Id":"12345678-1234-1234-1234-123456789abc"};
 const replay=payload=>worker.fetch(new Request("https://storeengine-api.test/api/admin/seo/store",{method:"PUT",headers,body:JSON.stringify(payload)}),env);
 const first=await replay(body);assert.equal(first.status,200);
 const result=await first.json();const second=await replay(body);assert.equal(second.status,200);assert.deepEqual(await second.json(),result);
 assert.equal((await api("/admin/settings","GET",undefined,merchant.data.token)).data.version,settings.version+1);
 assert.equal((await replay({...body,version:settings.version+1})).status,409);
}

assert.equal((await presence()).adminOnline,true);
const secondSession=await withUser("merchant-1",()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("merchant-1")}));
assert.equal(secondSession.code,200);
assert.equal((await api("/auth/admin/logout","POST",undefined,secondSession.data.token)).code,204);
assert.equal((await presence()).adminOnline,true);
assert.ok((await presence()).lastLogoutAt);

assert.equal((await api("/admin/products", "GET", undefined, merchant.data.token)).data[0].stock, 1);
// The Admin menu editor persists to the same public brand used by connected
// storefronts and exports. No new database schema or store migration is needed.
const menuConfig = readStoreMenu(null);
assert.deepEqual(menuConfig.items.map(item=>item.label),["Home","Shop"]);
assert.equal(menuConfig.enabled,false);
assert.equal(menuConfig.bagDisplay,"text");
const savedMenu = { ...menuConfig, enabled:true,style:"glass",placement:"top",bagDisplay:"both",
  items:[{label:"Home",kind:"home",value:""},{label:"Browse",kind:"catalog",value:""},
    {label:"More",kind:"group",value:"",children:[
      {label:"Soap",kind:"product",value:"1"},
      {label:"Our website",kind:"external",value:"https://example.com/shop"},
    ]}],
};
assert.equal(menuValidationError(savedMenu),"");
assert.ok(menuValidationError({ ...savedMenu,items:[{label:"Unsafe",kind:"external",value:"javascript:alert(1)"}] }));
{
 const bytes=Buffer.from([0,0,0,16,102,116,121,112,105,115,111,109,0,0,0,0]);
 const payload={name:"test.mp4",promo:"data:video/mp4;base64,"+bytes.toString("base64")};
 assert.equal((await api("/admin/media","POST",payload)).code,401);
 assert.equal((await api("/admin/media","POST",{...payload,promo:"data:video/mp4;base64,AAAA"},merchant.data.token)).code,400);
 const upload=await api("/admin/media","POST",payload,merchant.data.token);
 assert.equal(upload.code,200);
 const mediaUrl="https://storeengine-api.test/api/media/"+upload.data.id;
 const saved=await worker.fetch(new Request(mediaUrl),env);
 assert.equal(saved.headers.get("Content-Type"),"video/mp4");
 assert.deepEqual(Buffer.from(await saved.arrayBuffer()),bytes);
 const partial=await worker.fetch(new Request(mediaUrl,{headers:{Range:"bytes=4-7"}}),env);
 assert.equal(partial.status,206);
 assert.equal(partial.headers.get("Content-Range"),"bytes 4-7/16");
 assert.equal(await partial.text(),"ftyp");
 const head=await worker.fetch(new Request(mediaUrl,{method:"HEAD"}),env);
 assert.equal(head.headers.get("Accept-Ranges"),"bytes");assert.equal(head.headers.get("Content-Length"),"16");
 assert.equal((await worker.fetch(new Request(mediaUrl,{headers:{Range:"bytes=100-"}}),env)).status,416);
 assert.equal((await api("/admin/media","GET",undefined,merchant.data.token)).data.items.some(x=>x.id===upload.data.id),false);
 // Exercise the real media route and multi-row storage at the Canvas upload limit.
 const limit=15*1024*1024,large=Buffer.alloc(limit,0x41),part=960*1024;
 bytes.copy(large);large[part-1]=0x42;large[part]=0x43;large[limit-1]=0x44;
 const send=(body,token=merchant.data.token,headers={})=>worker.fetch(new Request("https://storeengine-api.test/api/admin/media?name=large.mp4",{
   method:"POST",headers:{Origin:env.PAGES_ORIGIN,"X-NW-Request":"portal","Content-Type":"video/mp4",...(token?{Authorization:"Bearer "+token}:{}),...headers},body,duplex:"half"
 }),env);
 assert.equal((await send(bytes,"")).status,401);
 assert.equal((await send(bytes,undefined,{"Content-Length":String(limit+1)})).status,413);
 const overflow=new ReadableStream({start(c){c.enqueue(large);c.enqueue(Uint8Array.of(1));c.close();}});
 assert.equal((await send(overflow)).status,413);
 assert.equal((await send(Buffer.alloc(24))).status,400);
 const result=await send(large);
 assert.equal(result.status,200);
 const object=await result.json(),url="https://storeengine-api.test/api/media/"+object.id;
 const rows=database.db.prepare("SELECT id,LENGTH(content) AS n FROM public_media WHERE id>=? AND id<? ORDER BY id").all(object.id,object.id+"/");
 assert.equal(rows.length,17);
 assert.ok(rows.every(r=>r.n<2_000_000));
 const header=await worker.fetch(new Request(url,{method:"HEAD"}),env);
 assert.equal(header.headers.get("Content-Length"),String(limit));
 const crossing=await worker.fetch(new Request(url,{headers:{Range:"bytes="+(part-2)+"-"+(part+1)}}),env);
 assert.equal(crossing.status,206);assert.deepEqual(Buffer.from(await crossing.arrayBuffer()),large.subarray(part-2,part+2));
 const suffix=await worker.fetch(new Request(url,{headers:{Range:"bytes=-4"}}),env);
 assert.deepEqual(Buffer.from(await suffix.arrayBuffer()),large.subarray(-4));
 const complete=await worker.fetch(new Request(url),env);
 assert.equal(complete.status,200);assert.deepEqual(Buffer.from(await complete.arrayBuffer()),large);
 assert.equal((await worker.fetch(new Request(url+".00"),env)).status,404);
 const {tenantBackupQueries}=await import("./workspaceBackups.mjs");
 const {tenantAssetStatements}=await import("./tenantAssetRecovery.mjs");
 const backupPlan=tenantBackupQueries(["store_media","public_media"].flatMap(table_name=>database.db.prepare("SELECT name AS column_name FROM pragma_table_info(?)").all(table_name).map(col=>({...col,table_name}))),shop.id);
 const tables=Object.fromEntries(backupPlan.queries.map(q=>[q.name,database.db.prepare(q.sql).all(...q.args).filter(row=>row.id===object.id||row.id.startsWith(object.id+"."))]));
 assert.equal(tables.public_media.length,17);assert.equal(tables.store_media.length,1);
 const archived={tables},empty={tables:{store_media:[],store_fonts:[]}},restore=new TestD1();
 for(const name of ["public_media","store_media"])restore.db.exec(database.db.prepare("SELECT sql FROM sqlite_master WHERE name=?").get(name).sql);
 await assert.rejects(()=>tenantAssetStatements(restore,shop.id,{tables:{...tables,public_media:tables.public_media.slice(0,-1)}},empty),/Archived media content digest differs/);
 await restore.batch(await tenantAssetStatements(restore,shop.id,archived,empty));
 const {serveMedia}=await import("./media-storage.mjs");
 assert.deepEqual(Buffer.from(await (await serveMedia(restore,object.id)).arrayBuffer()),large);


}

const menuSettings=(await api("/admin/settings","GET",undefined,merchant.data.token)).data;
assert.equal((await api("/admin/brand","PUT",{
  ...menuSettings.brand,version:menuSettings.version,
  homepage:{...menuSettings.brand.homepage,menu:JSON.stringify(savedMenu)},
},merchant.data.token)).code,200);
const publicMenu = (await api("/stores/test-store","GET")).data.brand.homepage.menu;
assert.equal(readStoreMenu(publicMenu).style,"glass");
assert.equal(readStoreMenu(publicMenu).bagDisplay,"both");
assert.equal(readStoreMenu(publicMenu).items[2].children.length,2);
{
 const {readDesign}=await import("../frontend/src/storeDesign.js");
 const {cleanStudio,studioCss}=await import("../frontend/src/universalDesign.js");
 const fixture={pages:{"page-test":{title:"Gaming",published:true}},blocks:{"block-test":{title:"New section",visible:true,page:"page-test",content:[{id:"element-test",kind:"image",url:"https://example.com/banner.webp"}]}},studio:{
   website:{base:{background:"gradient",color:"#000000",color2:"#112233"}},
   catalog:{base:{background:"image",image:"https://example.com/pattern.png",overlay:35},mobile:{padding:12}},
   "page-test":{base:{background:"solid",color:"#123456"}},
   "element-test":{base:{width:80,align:"center"}},
   "checkout-submit":{base:{visibility:"hide",textColor:"#ffffff"}},
   "hero-heading":{base:{fontSize:40,order:2}},
   "unknown-selector":{base:{color:"#ffffff"}},
   story:{base:{image:"https://example.com/x\"}body{display:none"}}
 }};
 const d=readDesign(JSON.stringify(fixture));
 assert.equal(d.pages["page-test"].title,"Gaming");
 assert.equal(d.blocks["block-test"].page,"page-test");
 assert.equal(d.blocks["block-test"].content[0].url,"https://example.com/banner.webp");
 assert.equal(d.studio.catalog.mobile.padding,12);
 assert.equal(d.studio["checkout-submit"].base.visibility,undefined);
 assert.equal(d.studio["unknown-selector"],undefined);
 assert.equal(d.studio.story,undefined);
 assert.equal(d.studio["element-test"].base.width,80);
 const css=studioCss(d.studio,d.blocks,d.pages);
 assert.ok(css.includes(".bzUniversalStore[data-page=page-test]"));
 assert.ok(css.includes("max-width:600px"));
 assert.ok(css.includes("url(\"https://example.com/pattern.png\")"));
 assert.ok(!css.includes("body{display:none"));
 assert.ok(css.includes("[data-studio-element=element-test]"));
 assert.equal(readDesign(JSON.stringify({...d,cardTemplate:"horizontal"})).cardTemplate,"horizontal");
 const settingsResponse=await api("/admin/settings","GET",undefined,merchant.data.token);assert.equal(settingsResponse.code,200);const s=settingsResponse.data;
 const saved=await api("/admin/brand","PUT",{...s.brand,version:s.version,homepage:{...s.brand.homepage,layout:JSON.stringify(fixture)}},merchant.data.token);
 assert.equal(saved.code,200);
 const publicBrand=(await api("/stores/test-store","GET")).data.brand;
 const publicDesign=readDesign(publicBrand.homepage.layout);
 assert.deepEqual(publicDesign.studio,d.studio);
 assert.equal(publicDesign.blocks["block-test"].content.length,1);
 const updated=(await api("/admin/settings","GET",undefined,merchant.data.token)).data;
 assert.equal((await api("/admin/brand","PUT",{...s.brand,version:updated.version},merchant.data.token)).code,200);
}

// Subscription payments only publish Executive-approved destinations; no card data is handled here.
// Missing platform infrastructure must block real purchases and hide payment destinations.
const domainNoMethods = await api("/admin/custom-domains","GET",undefined,merchant.data.token);
assert.equal(domainNoMethods.data.fee,null);
assert.deepEqual(domainNoMethods.data.paymentMethods,[]);
const setupMissing=await api("/owner/custom-domains","GET",undefined,owner.data.token);
assert.equal(setupMissing.data.routingReady,false);
assert.equal(setupMissing.data.setup.missing.length,3);
const domainTestPay={action:"Purchase",fee:2500,paymentMethod:"domain-test",paymentReference:"SIM-TEST-001"};
assert.equal((await api("/admin/custom-domains","PUT",{...domainTestPay,domainTest:true},merchant.data.token)).code,503);
const methods = (await api("/owner/payment-methods", "GET", undefined, owner.data.token)).data;
assert.equal(methods.length, 4);
assert.equal((await api("/owner/payment-methods", "PUT", {methods:methods.map(row=>row.kind === "easypaisa" ? {
  ...row, enabled:true, accountName:"Store Engine", accountNumber:"03001234567", instructions:"Transfer then submit reference",
}:row)},owner.data.token)).code,200);
assert.equal((await api("/owner/fees", "PUT", {name:"Scale",fee:499},owner.data.token)).code,200);
// One-time domain entitlement cannot be granted or bypassed by merchant.
const domainPath="/admin/custom-domains", ownerDomain="/owner/custom-domains";
const adminDomain=(b)=>api(domainPath,"PUT",b,merchant.data.token);
const execDomain=(b)=>api(ownerDomain,"PUT",b,owner.data.token);
assert.equal((await api(domainPath,"GET",undefined,merchant.data.token)).data.license,null);
assert.equal((await adminDomain({action:"Configure",hostname:"www.myshop.com"})).code,403);
env.CUSTOM_DOMAIN_SELF_SERVICE="true";
const selfConfigured=await adminDomain({action:"Configure",hostname:"self.myshop.com"});
assert.equal(selfConfigured.code,200);
assert.equal(selfConfigured.data.selfService,true);
assert.equal(selfConfigured.data.license,null);
assert.equal((await adminDomain({action:"CancelPending",requestId:selfConfigured.data.domain.requestId,confirm:true})).code,200);
delete env.CUSTOM_DOMAIN_SELF_SERVICE;
assert.equal((await api(ownerDomain,"PUT",{action:"Price",fee:2500},merchant.data.token)).code,401);
assert.equal((await execDomain({action:"Price",fee:2500})).code,200);
assert.equal((await adminDomain({action:"Purchase",fee:2500,paymentMethod:"easypaisa",paymentReference:"DOMAIN123"})).code,503);
const savedDomainOrigin=env.PAGES_ORIGIN;
const fakeDomainEnv={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",PAGES_LEGACY_ORIGIN:savedDomainOrigin,CUSTOM_DOMAIN_ACCOUNT_ID:"test-account",CUSTOM_DOMAIN_TOKEN:"test-only"};
Object.assign(env,fakeDomainEnv);
assert.equal((await api(ownerDomain,"GET",undefined,owner.data.token)).data.setup.ready,true);
assert.equal((await api(domainPath,"GET",undefined,merchant.data.token)).data.paymentMethods.length,1);
assert.equal((await adminDomain(domainTestPay)).code,400);
assert.equal((await adminDomain({action:"Purchase",fee:1,paymentMethod:"easypaisa",paymentReference:"DOMAIN123"})).code,409);
const purchase=await adminDomain({action:"Purchase",fee:2500,paymentMethod:"easypaisa",paymentReference:"DOMAIN123"});
assert.equal(purchase.code,200);
assert.equal(purchase.data.license.status,"Pending");
assert.equal((await adminDomain({action:"Configure",hostname:"www.myshop.com"})).code,403);
assert.equal((await execDomain({action:"Approve",shopId:1,requestId:purchase.data.license.requestId})).code,400);
assert.equal((await execDomain({action:"Approve",shopId:1,requestId:purchase.data.license.requestId,confirmPayment:true})).code,200);
assert.equal((await execDomain({action:"Price",fee:3500})).code,200);
assert.equal((await adminDomain({action:"Purchase",fee:3500,paymentMethod:"easypaisa",paymentReference:"DOMAIN456"})).code,409);
assert.equal((await adminDomain({action:"Configure",hostname:"other.pages.dev"})).code,400);
let configured=await adminDomain({action:"Configure",hostname:"www.myshop.com"});
assert.equal(configured.code,200);
assert.equal(configured.data.domain.status,"Pending");
assert.equal(configured.data.license.fee,2500);
delete env.CUSTOM_DOMAIN_TOKEN;
assert.equal((await execDomain({action:"Activate",shopId:1,requestId:configured.data.domain.requestId,verified:true})).code,503);
assert.equal((await api("/stores/test-store")).data.domainAddon,undefined);
// Exercise DNS, SSL, and hostname-scoped routing against fake external services.
Object.assign(env,fakeDomainEnv);
const previousFetch=globalThis.fetch;
let validDNS=false,validSSL=false;
globalThis.fetch=async(input,options)=>{
 const u=new URL(input);
 if(u.hostname==="cloudflare-dns.com"){
   const type=u.searchParams.get("type");
   return Response.json({Answer:type==="TXT"?[{type:16,data:validDNS?JSON.stringify(configured.data.domain.verificationToken):'"wrong"'}]:[{type:5,data:"storeengine-dev-web.pages.dev."}]});
 }
 if(u.hostname==="api.cloudflare.com")return Response.json({success:true,result:{name:configured.data.domain.hostname,id:"fake-id",status:validSSL?"active":"pending"}});
 if(u.hostname==="platform.test")return new Response('<script type="application/json" id="connection-data">{"apiOrigin":"","slug":""}</script>');
 return previousFetch(input,options);
};
try{
 const activation={action:"Activate",shopId:1,requestId:configured.data.domain.requestId};
 const check={...activation,action:"Check"};
 assert.equal((await execDomain(check)).code,409);
 validDNS=true;
 assert.equal((await execDomain(check)).code,409);
 validSSL=true;
 assert.equal((await execDomain(activation)).code,409);
 const checked=await execDomain(check);
 assert.equal(checked.code,200);
 assert.ok(checked.data.stores[0].domain.checkedAt);
 assert.equal(checked.data.routingReady,true);
 assert.equal((await execDomain(activation)).code,200);
 const resolveDomain=async(query)=>(await api("/domain-route?"+new URLSearchParams(query))).data;
 assert.equal((await resolveDomain({host:"www.myshop.com"})).slug,"test-store");
 assert.equal((await resolveDomain({store:"test-store"})).primary,"www.myshop.com");
 assert.equal(await resolveDomain({host:"unregistered.example.com"}),null);
 const old=configured.data.domain;
 assert.equal((await adminDomain({action:"UpdateHostname",hostname:"www.myshop.com",requestId:old.requestId})).code,409);
 assert.equal((await adminDomain({action:"UpdateHostname",hostname:"shop.myshop.com",requestId:"stale"})).code,409);
 configured=await adminDomain({action:"UpdateHostname",hostname:"shop.myshop.com",requestId:old.requestId});
 assert.equal(configured.code,200);
 assert.equal(configured.data.domain.status,"Pending");
 assert.notEqual(configured.data.domain.requestId,old.requestId);
 assert.notEqual(configured.data.domain.verificationToken,old.verificationToken);
 assert.equal(configured.data.domain.checkedAt,undefined);
 assert.equal(configured.data.license.fee,2500);
 assert.equal((await resolveDomain({host:"www.myshop.com"})).primary,"www.myshop.com");
 assert.equal(await resolveDomain({host:"shop.myshop.com"}),null);
 assert.equal((await execDomain(activation)).code,409);
 const newActivation={action:"Activate",shopId:1,requestId:configured.data.domain.requestId};
 assert.equal((await execDomain(newActivation)).code,409);
 assert.equal((await execDomain({...newActivation,action:"Check"})).code,200);
 assert.equal((await execDomain(newActivation)).code,200);
 assert.equal((await resolveDomain({host:"shop.myshop.com"})).primary,"shop.myshop.com");
 assert.equal((await resolveDomain({host:"www.myshop.com"})).redirect,true);
 const pendingThird=await adminDomain({action:"UpdateHostname",hostname:"third.myshop.com",requestId:configured.data.domain.requestId});
 assert.equal(pendingThird.code,200);
 assert.equal((await adminDomain({action:"CancelPending",requestId:pendingThird.data.domain.requestId})).code,400);
 const cancelledThird=await adminDomain({action:"CancelPending",requestId:pendingThird.data.domain.requestId,confirm:true});
 assert.equal(cancelledThird.code,200);
 assert.equal(cancelledThird.data.domain.hostname,"shop.myshop.com");
 assert.equal(cancelledThird.data.domain.status,"Active");
 assert.equal((await resolveDomain({host:"www.myshop.com"})).redirect,true);
 assert.equal(await resolveDomain({host:"third.myshop.com"}),null);
 assert.equal((await execDomain({action:"ConfirmCleanup",shopId:1,requestId:old.requestId,confirmCleanup:true})).code,200);
 assert.equal((await adminDomain({action:"RestoreDefault",requestId:newActivation.requestId,confirm:true})).code,200);
 assert.equal((await resolveDomain({store:"test-store"})).primary,"");
 // Pages middleware owns hostname routing; check the Worker lookup after disconnect.
 assert.equal(await resolveDomain({host:"shop.myshop.com"}),null);
 const {onRequest}=await import("../functions/_middleware.js");
 const disconnectedResponse=await onRequest({
  request:new Request("https://shop.myshop.com/"),
  env:{API:{fetch:async(request)=>{const u=new URL(request.url);return worker.fetch(new Request("https://storeengine-api.test"+u.pathname+u.search,request),env);}}},
  next:()=>{throw Error("Disconnected hostname must not reach static assets");}
 });
 assert.equal(disconnectedResponse.status,404);
 assert.equal((await api(domainPath,"GET",undefined,merchant.data.token)).data.license.status,"Approved");
 const reconnected=await adminDomain({action:"Configure",hostname:"shop.myshop.com"});
 assert.equal(reconnected.code,200);
 assert.equal(reconnected.data.domain.status,"Pending");
 assert.notEqual(reconnected.data.domain.requestId,configured.data.domain.requestId);
 assert.notEqual(reconnected.data.domain.verificationToken,configured.data.domain.verificationToken);
 assert.equal(await resolveDomain({host:"shop.myshop.com"}),null);
 assert.ok(reconnected.data.retiredDomains.some(x=>x.hostname==="shop.myshop.com"&&x.reclaimedAt&&!x.redirect));
 assert.equal((await adminDomain({action:"CancelPending",requestId:reconnected.data.domain.requestId,confirm:true})).code,200);
}finally{
 globalThis.fetch=previousFetch;
 for(const key of ["CUSTOM_DOMAIN_ACCOUNT_ID","CUSTOM_DOMAIN_TOKEN","PAGES_LEGACY_ORIGIN"])delete env[key];
 env.PAGES_ORIGIN=savedDomainOrigin;
}
const availablePlans = (await api("/admin/plans", "GET", undefined, merchant.data.token)).data;
assert.equal(availablePlans.paymentMethods.length,1);
assert.equal((await api("/admin/plans", "PUT", {name:"Scale",fee:499,paymentMethod:"card",paymentReference:"ABC1234"},merchant.data.token)).code,400);
assert.equal((await api("/admin/plans", "PUT", {name:"Scale",fee:499,paymentMethod:"easypaisa",paymentReference:"EASY1234"},merchant.data.token)).code,200);
assert.equal((await api("/owner/stores", "GET", undefined, owner.data.token)).data[0].requestedPayment.reference,"EASY1234");
assert.equal((await api("/owner/stores/1", "PUT", {action:"Set plan",plan:"Scale"},owner.data.token)).code,204);
assert.equal((await api("/owner/stores", "GET", undefined, owner.data.token)).data[0].requestedPayment,null);
merchant=await withUser("merchant-1",()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("merchant-1")}));
assert.equal(merchant.code,200);
const order = (uuid) => ({
  customerName: "Buyer", phone: "03001234567", city: "Lahore", address: "Test address",
  paymentMethod: "Cash on Delivery", expectedTotal: 700, requestId: uuid,
  items: [{ productId: 1, quantity: 1 }],
});
const [a, b] = await Promise.all([
  api("/stores/test-store/orders", "POST", order("0134b060-6a4c-413f-906b-22412ce0a111")),
  api("/stores/test-store/orders", "POST", order("0134b060-6a4c-413f-906b-22412ce0a222")),
]);
assert.deepEqual([a.code, b.code].sort(), [200, 409]);
const products = await api("/admin/products", "GET", undefined, merchant.data.token);
assert.equal(products.data[0].stock, 0);
assert.equal((await api("/admin/orders", "GET", undefined, merchant.data.token)).data.length, 1);
// Template Studio persists only catalogue settings. It cannot mutate stock or orders.
const allTemplates = await api("/owner/templates", "GET", undefined, owner.data.token);
assert.equal(allTemplates.code, 200);
assert.equal(allTemplates.data.catalog.length, 200);
assert.equal(allTemplates.data.catalog.filter(t=>t.collection==="premium").length,75);
assert.ok(allTemplates.data.catalog.every(t=>t.free));
assert.equal(allTemplates.data.catalog.filter(t=>t.collection==="essential").length,75);
assert.equal(allTemplates.data.catalog.filter(t=>t.collection==="professional").length,50);
assert.equal(new Set(allTemplates.data.catalog.map((item) => item.id)).size, 200);
const {templateArtwork,applyTemplateArtwork,isTemplatePattern,builtInArtworkIds}=await import("../checkout-service/templateArtwork.mjs");
const {readDesign:readTemplateDesign}=await import("../frontend/src/storeDesign.js");
assert.deepEqual([...builtInArtworkIds].sort(),allTemplates.data.catalog.map(x=>x.id).sort());
for(const item of allTemplates.data.catalog){
 const art=templateArtwork(item);
 assert.ok(art.hero.startsWith("data:image/svg+xml;base64,"));
 assert.ok(atob(art.hero.split(",")[1]).startsWith('<svg '));
 assert.ok(isTemplatePattern(art.background)&&isTemplatePattern(art.header));
 assert.notEqual(art.background,art.header);
 assert.equal(art.slides.length,item.experience?.style==="slider"?2:0);
 const brand=applyTemplateArtwork({name:"Merchant",slug:"merchant",logo:"logo",homepage:{}},item,{...item.layout,studio:{}});
 assert.equal(brand.name,"Merchant");assert.equal(brand.logo,"logo");assert.equal(brand.slug,"merchant");
 assert.match(brand.banner,/^https:\/\/images\.pexels\.com\/photos\//);assert.equal(brand.homepage.templatePhoto.fallback,art.hero);
 assert.equal(readTemplateDesign(brand.homepage.layout).studio.website.base.background,"theme");
}
assert.equal(isTemplatePattern("data:image/svg+xml;base64,PHN2Zy8+"),false);
assert.equal(templateArtwork({industry:"Pet supplies"}).key,"pets");
assert.notEqual(templateArtwork({id:"pantry"}).hero,templateArtwork({id:"tech"}).hero);

assert.equal((await api("/owner/templates")).code, 401);
const newPresets=allTemplates.data.catalog.filter(t=>t.id.startsWith("bz-"));
assert.equal(new Set(newPresets.map(t=>templateArtwork(t).hero)).size,150);
assert.equal(new Set(newPresets.map(t=>t.industry)).size,25);
assert.equal((await api("/owner/templates","PUT",{action:"Price",id:"bz-coffee-signature",fee:1500},owner.data.token)).code,200);
assert.equal((await api("/admin/templates","GET",undefined,merchant.data.token)).data.rows.find(t=>t.id==="bz-coffee-signature").free,false);
assert.equal((await api("/owner/templates","PUT",{action:"Price",id:"bz-coffee-signature",fee:0},owner.data.token)).code,200);
const unpricedGold=(await api("/admin/templates","GET",undefined,merchant.data.token)).data.rows.find(t=>t.id==="bz-coffee-signature");
assert.equal(unpricedGold.free,false);assert.equal(unpricedGold.fee,null);assert.equal(unpricedGold.canApply,false);
const original = allTemplates.data.catalog.find((item) => item.id === "pantry");
const paidPantry = { ...original, free: false, name: "Pantry Plus", published: true };
assert.equal((await api("/owner/templates", "PUT", {
  action: "Save", id: "pantry", template: paidPantry, fee: 1200,
}, owner.data.token)).code, 200);
const merchantGallery = (await api("/admin/templates", "GET", undefined, merchant.data.token)).data;
assert.equal(merchantGallery.rows.length, 200);
assert.equal(merchantGallery.rows.find((item) => item.id === "pantry").fee, 1200);
assert.equal(merchantGallery.rows.find((item) => item.id === "pantry").free, false);
assert.equal((await api("/admin/templates", "PUT", {
  action: "Request", id: "pantry", fee: 1200,
}, merchant.data.token)).code, 200);
const pendingTemplate = (await api("/owner/templates", "GET", undefined, owner.data.token)).data.requests
  .find((item) => item.id === "pantry");
assert.ok(pendingTemplate?.requestId);
assert.equal((await api("/owner/templates", "PUT", {
  action: "Approve", id: "pantry", shopId: pendingTemplate.shopId, requestId: pendingTemplate.requestId,
}, owner.data.token)).code, 200);
const originalVersion = (await api("/admin/settings", "GET", undefined, merchant.data.token)).data.version;
assert.equal((await api("/admin/templates", "PUT", {
  action: "Apply", id: "pantry", version: originalVersion,
}, merchant.data.token)).code, 200);
assert.equal((await api("/admin/settings", "GET", undefined, merchant.data.token)).data.brand.homepage.templateExperience.style, "classic");
const appliedArtwork=(await api("/admin/settings","GET",undefined,merchant.data.token)).data.brand;
assert.match(appliedArtwork.banner,/^https:\/\/images\.pexels\.com\/photos\//);
assert.equal(appliedArtwork.homepage.templatePhoto.fallback,templateArtwork(original).hero);
assert.equal(appliedArtwork.homepage.templatePhoto.tier,"Silver");
const variantSettings=(await api("/admin/settings","GET",undefined,merchant.data.token)).data;
const variantLayout=JSON.parse(variantSettings.brand.homepage.layout);
variantLayout.cardVariantMode="checkbox";
assert.ok([200,204].includes((await api("/admin/brand","PUT",{...variantSettings.brand,version:variantSettings.version,homepage:{...variantSettings.brand.homepage,layout:JSON.stringify(variantLayout)}},merchant.data.token)).code));
const savedVariantLayout=(await api("/admin/settings","GET",undefined,merchant.data.token)).data.brand.homepage.layout;
assert.equal(readTemplateDesign(savedVariantLayout).cardVariantMode,"checkbox");


assert.equal(readStoreMenu((await api("/admin/settings", "GET", undefined, merchant.data.token)).data.brand.homepage.menu).bagDisplay, "both");
assert.equal((await api("/admin/orders", "GET", undefined, merchant.data.token)).data.length, 1);
assert.equal((await api("/admin/products", "GET", undefined, merchant.data.token)).data[0].stock, 0);
assert.equal((await api("/owner/templates", "PUT", {
  action: "Save", id: "pantry", template: { ...paidPantry, free: true },
}, owner.data.token)).code, 200);
const studioBase = allTemplates.data.catalog.find((item) => item.id === "glass-aurora");
assert.equal((await api("/owner/templates", "PUT", {
  action: "Save", template: { ...studioBase, name: "Custom Glass Studio", published: false },
}, owner.data.token)).code, 200);
const customCatalog = (await api("/owner/templates", "GET", undefined, owner.data.token)).data.catalog;
assert.equal(customCatalog.length, 201);
const custom = customCatalog.find((item) => item.name === "Custom Glass Studio");
assert.ok(custom?.id.startsWith("custom-"));
assert.equal((await api("/admin/templates", "GET", undefined, merchant.data.token)).data.rows.some((item) => item.id === custom.id), false);
assert.equal((await api("/owner/templates", "PUT", {
  action: "Visibility", id: custom.id, published: true,
}, owner.data.token)).code, 200);
assert.equal((await api("/admin/templates", "GET", undefined, merchant.data.token)).data.rows.some((item) => item.id === custom.id), true);
assert.equal((await api("/owner/templates", "PUT", { action: "Duplicate", id: custom.id }, owner.data.token)).code, 200);
assert.equal((await api("/owner/templates", "GET", undefined, owner.data.token)).data.catalog.length, 202);
assert.equal((await api("/owner/templates", "PUT", {
  action: "Save", template: { ...studioBase, theme: "unsafe-injection", name: "Bad palette" },
}, owner.data.token)).code, 400);
// Basic application grants a tenant-specific entitlement that survives repricing.
// Gold remains locked until priced and approved, including for Apex.
const premiumId="bz-coffee-signature";
const freeId=allTemplates.data.catalog.find(t=>t.collection==="essential"&&t.id!=="pantry").id;
const applyForTest=async(id)=>api("/admin/templates","PUT",{id,action:"Apply",version:(await api("/admin/settings","GET",undefined,merchant.data.token)).data.version},merchant.data.token);
assert.equal((await applyForTest(premiumId)).code,409);
assert.equal((await applyForTest(freeId)).code,200);
assert.equal((await applyForTest("pantry")).code,200);
assert.equal((await api("/owner/templates","PUT",{action:"Price",id:freeId,fee:2500},owner.data.token)).code,200);
const repriced=(await api("/admin/templates","GET",undefined,merchant.data.token)).data.rows.find(t=>t.id===freeId);
assert.equal(repriced.free,false);assert.equal(repriced.status,"Approved");assert.equal(repriced.grantedFree,true);
assert.equal((await applyForTest(freeId)).code,200);
assert.equal((await api("/owner/templates","PUT",{action:"Price",id:freeId,fee:0},owner.data.token)).code,200);
assert.equal((await applyForTest("pantry")).code,200);

assert.equal((await api("/admin/orders", "GET", undefined, merchant.data.token)).data.length, 1);
// Duplicate checkout request must return the prior receipt, without a second deduction.
const successful = a.code === 200 ? "0134b060-6a4c-413f-906b-22412ce0a111" : "0134b060-6a4c-413f-906b-22412ce0a222";
assert.equal((await api("/stores/test-store/orders", "POST", order(successful))).code, 200);
assert.equal((await api("/admin/orders", "GET", undefined, merchant.data.token)).data.length, 1);
assert.equal((await api("/owner/stores/1", "PUT", { action: "Deactivate" }, owner.data.token)).code, 204);
assert.equal((await api("/admin/products", "GET", undefined, merchant.data.token)).code, 401);
assert.equal((await api("/stores/test-store", "GET")).code, 404);
const freshSignup = await withUser("new-1", () => api("/auth/signup", "POST", {
  name: "New Shop", adminName: "New Owner", email: "new@example.com", firebaseIdToken: firebaseToken("new-1"),
}));
assert.equal(freshSignup.code, 200);
assert.equal(freshSignup.data.slug,"new-shop");assert.equal(freshSignup.data.approvalRequired,false);
assert.equal(freshSignup.data.verificationRequired,true);assert.equal(freshSignup.data.trialActive,false);
const stores = (await api("/owner/stores", "GET", undefined, owner.data.token)).data;
assert.equal(stores.find((s) => s.email === "new@example.com").status, "AwaitingVerification");
assert.equal((await api("/owner/stores/"+stores.find(s=>s.email==="new@example.com").id,"PUT",{action:"Activate",plan:"Trial"},owner.data.token)).code,409);
assert.equal((await api("/owner/global-markets","GET")).code,401);
const globalRows=(await api("/owner/global-markets","GET",undefined,owner.data.token)).data;assert.equal(globalRows.length,6);
assert.equal((await api("/owner/global-markets","PUT",{...globalRows.find(m=>m.country==="AE"),registrationOpen:true},owner.data.token)).code,409);
assert.deepEqual((await api("/registration-markets")).data,[{country:"PK",name:"Pakistan",currency:"PKR"}]);
assert.equal((await withUser("new-1",()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("new-1")}))).code,403);
const originalAuthEnv={PAGES_ORIGIN:env.PAGES_ORIGIN,FIREBASE_PROJECT_ID:env.FIREBASE_PROJECT_ID,FIREBASE_REQUIRE_EMAIL_VERIFICATION:env.FIREBASE_REQUIRE_EMAIL_VERIFICATION};
env.PAGES_ORIGIN="https://storeengine-dev-web.pages.dev";
env.FIREBASE_PROJECT_ID="buildzy-dev";
env.FIREBASE_REQUIRE_EMAIL_VERIFICATION="false";
const devSignup=await withUser("new-dev-1",()=>api("/auth/signup","POST",{
 name:"Dev Trial Test",adminName:"Trial Test",email:"new-dev@example.com",firebaseIdToken:firebaseToken("new-dev-1")
},undefined,env.PAGES_ORIGIN));
assert.equal(devSignup.code,200);
assert.equal(devSignup.data.verificationRequired,false);
assert.equal(devSignup.data.approvalRequired,false);
assert.equal(devSignup.data.trialActive,false);assert.equal(devSignup.data.planSelectionRequired,true);
const devLogin=await withUser("new-dev-1",()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("new-dev-1")},undefined,env.PAGES_ORIGIN));
assert.equal(devLogin.code,200);
assert.equal((await api("/stores/"+devSignup.data.slug,"GET",undefined,undefined,env.PAGES_ORIGIN)).code,404);
assert.equal((await api("/admin/settings","GET",undefined,devLogin.data.token,env.PAGES_ORIGIN)).data.planSelectionRequired,true);
assert.equal((await api("/admin/products","GET",undefined,devLogin.data.token,env.PAGES_ORIGIN)).code,401);
assert.equal((await api("/admin/start-tier-trial","POST",{name:"Apex"},devLogin.data.token,env.PAGES_ORIGIN)).code,409);
assert.equal((await api("/admin/start-tier-trial","POST",{name:"Launch"},devLogin.data.token,env.PAGES_ORIGIN)).code,200);
assert.equal((await api("/admin/start-tier-trial","POST",{name:"Momentum"},devLogin.data.token,env.PAGES_ORIGIN)).code,409);
Object.assign(env,originalAuthEnv);
const devTrial=(await api("/owner/stores","GET",undefined,owner.data.token)).data.find(s=>s.slug===devSignup.data.slug);
assert.equal(devTrial.status,"Active");assert.equal(devTrial.plan,"Launch");
// Permanent deletion requires an explicit suspension; retain the active-store safety guard.
assert.equal((await api("/owner/stores/"+devTrial.id,"DELETE",{action:"Delete",confirmationName:"Dev Trial Test",confirmationSlug:devSignup.data.slug},owner.data.token)).code,409);
assert.equal((await api("/owner/stores/"+devTrial.id,"PUT",{action:"Suspend"},owner.data.token)).code,204);
assert.equal((await api("/owner/stores/"+devTrial.id,"DELETE",{action:"Delete",confirmationName:"Dev Trial Test",confirmationSlug:devSignup.data.slug},owner.data.token)).code,200);
assert.equal((await api("/stores/new-shop","GET")).code,404);
users.get("new-1").emailVerified=true;
const newMerchant=await withUser("new-1",()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("new-1")}));
assert.equal(newMerchant.code,200);
assert.equal((await api("/admin/settings","GET",undefined,newMerchant.data.token)).data.planSelectionRequired,true);
assert.equal((await api("/admin/start-tier-trial","POST",{name:"Launch"},newMerchant.data.token)).code,200);
const autoTrial=(await api("/owner/stores","GET",undefined,owner.data.token)).data.find(s=>s.slug==="new-shop");
assert.equal(autoTrial.plan,"Launch");
assert.equal(autoTrial.status,"Active");assert.equal(autoTrial.businessCountry,"PK");
assert.equal((await api("/stores/new-shop","GET")).code,200);
assert.equal((await withUser("new-1",()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("new-1")}))).code,200);
assert.equal((await api("/owner/stores","GET",undefined,owner.data.token)).data.find(s=>s.slug==="new-shop").expiresAt,autoTrial.expiresAt);
assert.ok(new Date(autoTrial.expiresAt).getTime()>Date.now()+2*86400000);
// The remaining integration suite exercises the entire application using this test merchant.
// Prove tier enforcement first, then explicitly grant test-only access as Executive.
assert.equal((await api("/admin/staff-access","GET",undefined,newMerchant.data.token)).code,403);
const tierPolicy=(await api("/owner/package-features","GET",undefined,owner.data.token));assert.equal(tierPolicy.code,200);
const launchGrants=tierPolicy.data.plans.find(p=>p.name==="Launch").features;
assert.equal(launchGrants["staff.staff-access"],false);assert.equal(launchGrants["developers.public-api"],false);
const testGrants=Object.entries(launchGrants).filter(([,enabled])=>!enabled).map(([feature])=>({plan:"Launch",feature,enabled:true}));
assert.equal((await api("/owner/package-features","PUT",{changes:testGrants},owner.data.token)).code,200);
assert.equal((await api("/admin/staff-access","GET",undefined,newMerchant.data.token)).code,200);
{
 const {changeTenantMaintenance,acquireTenantOperation,releaseTenantOperation}=await import("./tenantMaintenance.mjs");
 const list=(await api("/owner/stores","GET",undefined,owner.data.token)).data,storeId=autoTrial.id;
 const start=await acquireTenantOperation(database,storeId);
 assert.equal((await api("/owner/tenant-maintenance","GET",undefined,newMerchant.data.token)).code,401);
 assert.equal((await api("/owner/tenant-maintenance","POST",{action:"enable",storeId,revision:0,reason:"Recovery",confirmation:"MAINTAIN-"+storeId},owner.data.token)).code>=400,true);
 await changeTenantMaintenance(database,list,"executive@example.com",{action:"enable",storeId,revision:0,reason:"Recovery",confirmation:"MAINTAIN-"+storeId},async()=>{});
 const view=await api("/owner/tenant-maintenance","GET",undefined,owner.data.token);assert.equal(view.code,200);assert.equal(view.data.stores.find(x=>x.id===storeId).phase,"Draining");
 for(const [route,method,body,token] of [["/stores/new-shop","GET"],["/stores/new-shop/revision","GET"],["/stores/new-shop/orders","POST",{}],["/stores/new-shop/payment-status","POST",{}],["/stores/new-shop/payment-webhook","POST",{}],["/admin/overview","GET",undefined,newMerchant.data.token],["/admin/products?page=1&pageSize=10","GET",undefined,newMerchant.data.token],["/admin/media","POST",{image:"invalid"},newMerchant.data.token],["/owner/stores/"+storeId,"PUT",{action:"Deactivate"},owner.data.token]]){const blocked=await api(route,method,body,token);assert.equal(blocked.code,503,route);assert.equal(blocked.data.status,"tenant-maintenance",route);}
 const login=await withUser("new-1",()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("new-1")}));assert.equal(login.code,503);
 const other=await api("/stores/test-store","GET");assert.notEqual(other.code,503); // plan/account status is independent
 const blockedResume=()=>changeTenantMaintenance(database,list,"executive@example.com",{action:"resume",storeId,revision:1,confirmation:"RESUME-"+storeId},async()=>{});await assert.rejects(blockedResume);
 await releaseTenantOperation(database,start);assert.equal((await api("/owner/tenant-maintenance","GET",undefined,owner.data.token)).data.stores.find(x=>x.id===storeId).phase,"Ready");
 await blockedResume();assert.equal((await api("/stores/new-shop","GET")).code,200);assert.equal((await api("/admin/overview","GET",undefined,newMerchant.data.token)).code,200);
 const offline=await import("../frontend/local/offlineSync.js");assert.equal(offline.transient({status:503,tenantMaintenance:true}),false);
}

// City delivery: authoritative totals, backward compatibility, one shipment.
const providerSpec={action:"save",name:"Example gateway",environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"}};
const merchantProvider=await api("/admin/payment-providers","PUT",providerSpec,newMerchant.data.token);
assert.equal(merchantProvider.code,200);
assert.equal(merchantProvider.data[0].enabled,false);
assert.equal((await api("/owner/payment-providers","GET",undefined,owner.data.token)).data.length,0);
assert.equal((await api("/owner/payment-providers","PUT",providerSpec,owner.data.token)).code,200);
assert.equal((await api("/admin/payment-providers","GET",undefined,newMerchant.data.token)).data.length,1);
const modeRecord=(await api("/admin/payment-providers","GET",undefined,newMerchant.data.token)).data[0];
assert.equal(modeRecord.checkoutMode,"hosted");assert.equal(modeRecord.adapterId,"custom");assert.equal(modeRecord.adapterStatus,"review-required");assert.equal((await api("/admin/payment-providers","PUT",{...providerSpec,id:modeRecord.id,adapterId:"safepay"},newMerchant.data.token)).code,409);
const embeddedPreference=await api("/admin/payment-providers","PUT",{...providerSpec,id:modeRecord.id,checkoutMode:"embedded"},newMerchant.data.token);
assert.equal(embeddedPreference.code,200);assert.equal(embeddedPreference.data[0].checkoutMode,"embedded");assert.equal(embeddedPreference.data[0].enabled,false);
assert.equal((await api("/admin/payment-providers","PUT",{...providerSpec,id:modeRecord.id,checkoutMode:"unsupported"},newMerchant.data.token)).code,400);
assert.equal((await api("/admin/payment-providers","PUT",{...providerSpec,name:"Invalid",createUrl:"http://gateway.example.com"},newMerchant.data.token)).code,400);
assert.equal((await api("/admin/payment-providers","PUT",{...providerSpec,name:"Second gateway"},newMerchant.data.token)).code,409);
const removedGateway=await api("/admin/payment-providers","PUT",{action:"remove",id:modeRecord.id},newMerchant.data.token);assert.equal(removedGateway.code,200);assert.ok(!removedGateway.data.some(p=>p.id===modeRecord.id));assert.ok(!(await api("/admin/payment-providers","GET",undefined,newMerchant.data.token)).data.some(p=>p.id===modeRecord.id));

const platformMethods=(await api("/owner/payment-methods","GET",undefined,owner.data.token)).data;
const customMethod={kind:"custom-0134b060-6a4c-413f-906b-22412ce0b999",type:"hosted",enabled:true,label:"Example hosted",accountName:"",accountNumber:"",checkoutUrl:"https://gateway.example.com/pay",instructions:"Pay and submit reference"};
assert.equal((await api("/owner/payment-methods","PUT",{methods:[...platformMethods,customMethod]},owner.data.token)).code,200);
assert.ok((await api("/admin/plans","GET",undefined,newMerchant.data.token)).data.paymentMethods.some(m=>m.kind===customMethod.kind));
assert.equal((await api("/owner/payment-methods","PUT",{methods:platformMethods},owner.data.token)).code,200);
const citySettings = (await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
const cityRate = { ...citySettings.config.shipping, homeCity:"Lahore", homeCityCharge:100, outCityCharge:200, includedWeight:5, extraPerKg:50 };
assert.equal(validCityRates(cityRate),true);
assert.equal(validCityRates({...cityRate,outCityCharge:50}),false);
assert.equal(shippingCents(cityRate,6000,99900," lahore "),15000);
assert.equal(shippingCents(cityRate,3000,99900,"Karachi"),20000);
assert.equal(shippingCents({...cityRate,homeCity:""},6000,99900,"Lahore"),104900);
assert.equal((await api("/admin/settings","PUT",{version:citySettings.version,config:{...citySettings.config,shipping:{...cityRate,outCityCharge:50}}},newMerchant.data.token)).code,400);
assert.equal((await api("/admin/settings","PUT",{version:citySettings.version,config:{...citySettings.config,shipping:cityRate}},newMerchant.data.token)).code,200);
const cityProduct = await api("/admin/products","POST",{name:"City test product",description:"Test",category:"General",price:100,stock:3,weightKg:3,shippingCharge:999,promoKind:"None",promoValue:0,promoLabel:"",netQuantity:null,netUnit:"",imageUrl:""},newMerchant.data.token);
assert.equal(cityProduct.code,200);
const cityOrder = (requestId,city,quantity,expectedTotal) => ({...order(requestId),city,expectedTotal,items:[{productId:cityProduct.data.id,quantity}]});
users.set("buyer-1",{email:"buyer@example.com",emailVerified:true});
users.set("buyer-2",{email:"otherbuyer@example.com",emailVerified:true});
users.set("buyer-unverified",{email:"unverified@example.com",emailVerified:false});
const buyerCall=(uid,path,body={})=>withUser(uid,()=>api(path,"POST",{...body,firebaseIdToken:firebaseToken(uid)}));
const accountPath="/stores/new-shop/customer/account",historyPath="/stores/new-shop/customer/history";
assert.equal((await buyerCall("buyer-unverified",accountPath)).code,403);
assert.equal((await buyerCall("buyer-1",accountPath)).code,200);
assert.equal((await buyerCall("buyer-2",accountPath)).code,200);
const {cleanCustomerAuth,googleCustomerAllowed,authStyle}=await import("../checkout-service/customerAuthDesign.mjs");
for(const surface of ["theme","solid","gradient","glass"]){
 const config=cleanCustomerAuth({signin:{surface,background:"#123456",background2:"#abcdef",buttonColor:"#112233",textColor:"#ffffff",width:"680",radius:"32"}}).signin;
 const css=authStyle(config);
 assert.ok(css["--bz-auth-bg"].includes("#123456"));
 assert.equal(css["--bz-auth-button"],"#112233");
 assert.equal(css["--bz-auth-width"],"680px");
 assert.equal(css["--bz-auth-radius"],"32px");
}
assert.equal(authStyle(cleanCustomerAuth({}).signin)["--bz-auth-bg"],"var(--surface)");
assert.equal(cleanCustomerAuth({}).googleEnabled,false);
assert.equal(googleCustomerAllowed({},"google.com"),false);
assert.equal(googleCustomerAllowed({},"password"),true);
assert.equal(cleanCustomerAuth({signin:{image:"javascript:alert(1)",background:"red",width:"9999"}}).signin.image,"");
assert.equal(cleanCustomerAuth({signin:{width:"9999"}}).signin.width,"480");
users.set("buyer-google",{email:"googlebuyer@example.com",emailVerified:true,provider:"google.com"});
assert.equal((await buyerCall("buyer-google",accountPath)).code,403);
const {cleanAdvancedStore}=await import("../checkout-service/advancedStore.mjs");
assert.equal(cleanAdvancedStore().footer.enabled,false);
assert.equal(cleanAdvancedStore({categories:{columns:99,items:[{category:"Tea",image:"javascript:alert(1)"}]}}).categories.items[0].image,"");
const advancedSettings=(await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
const advancedDraft={dropdownBorder:"none",announcement:{enabled:true,messages:[{text:"Welcome"}]},header:{layout:"two-row",search:"popup",mega:true},categories:{enabled:true,items:[{category:"Tea",image:"https://example.com/tea.png"}]},collections:[{title:"Best sellers",ids:[cityProduct.data.id]}],footer:{enabled:true,newsletter:true,track:true,links:[{kind:"policy",id:"policy-test",label:"Privacy policy",title:"Privacy policy",body:"## Privacy\\n- Example",published:true}]},wishlist:{enabled:true},banners:{mobile:["https://example.com/mobile.png"]}};
assert.equal((await api("/admin/brand","PUT",{...advancedSettings.brand,version:advancedSettings.version,homepage:{...advancedSettings.brand.homepage,advancedStore:advancedDraft}},newMerchant.data.token)).code,200);
assert.deepEqual((await api("/stores/new-shop")).data.brand.homepage.advancedStore,cleanAdvancedStore(advancedDraft));
assert.equal((await api("/stores/new-shop/newsletter","POST",{plain:true,email:"plain@example.com",consent:false})).code,400);
assert.equal((await api("/stores/new-shop/newsletter","POST",{plain:true,email:"plain@example.com",consent:true})).data.subscribed,true);
assert.equal((await api("/stores/new-shop/newsletter","POST",{plain:true,email:"plain@example.com",consent:true})).data.subscribed,true);
const gallerySettings=(await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
const galleryLayout=JSON.parse(gallerySettings.brand.homepage?.layout||"{}");
galleryLayout.blocks={...galleryLayout.blocks,"block-gallery-test":{title:"Gallery",layout:"vertical",galleryLayout:"mosaic-left",galleryColumns:"4",galleryMobile:"2",galleryRatio:"16/9",galleryGap:18,content:[{id:"element-gallery-test",kind:"image",url:"https://example.com/story.png"}]}};
galleryLayout.studio=galleryLayout.studio||{};
assert.equal((await api("/admin/brand","PUT",{...gallerySettings.brand,version:gallerySettings.version,homepage:{...gallerySettings.brand.homepage,layout:JSON.stringify(galleryLayout)}},newMerchant.data.token)).code,200);
const savedGallery=JSON.parse((await api("/stores/new-shop")).data.brand.homepage.layout).blocks["block-gallery-test"];
assert.equal(savedGallery.galleryLayout,"mosaic-left");assert.equal(savedGallery.galleryMobile,"2");assert.equal(savedGallery.galleryRatio,"16/9");assert.equal(savedGallery.galleryGap,18);
const authSettings=(await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
const authDraft={googleEnabled:true,signin:{title:"Welcome shopper",layout:"split",surface:"glass",width:"680",image:"https://example.com/hero.webp"},signup:{title:"Join this shop",surface:"gradient",background:"#112233"}};
assert.equal((await api("/admin/brand","PUT",{...authSettings.brand,version:authSettings.version,homepage:{...authSettings.brand.homepage,customerAuth:authDraft}},newMerchant.data.token)).code,200);
const authView=(await api("/stores/new-shop")).data;
assert.deepEqual(authView.brand.homepage.customerAuth,cleanCustomerAuth(authDraft));
assert.equal((await buyerCall("buyer-google",accountPath)).code,200);
assert.equal((await buyerCall("buyer-google",historyPath)).code,200);
const authLatest=(await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
assert.equal((await api("/admin/brand","PUT",{...authLatest.brand,version:authLatest.version,homepage:{...authLatest.brand.homepage,customerAuth:{...authDraft,googleEnabled:false}}},newMerchant.data.token)).code,200);
assert.equal((await buyerCall("buyer-google",accountPath)).code,403);
assert.equal((await buyerCall("buyer-google",historyPath)).code,403);
assert.equal((await api("/stores/new-shop")).data.brand.customerGoogleClientId,"");
assert.equal((await buyerCall("buyer-1",historyPath)).code,200);
const {readJourney,formatOrderNumber,flowSteps}=await import("../frontend/src/checkoutJourney.js");
const journeyFixture=readJourney({guest:{entry:"checkout",mode:"custom",steps:["payment","shipping","customer","discounts","review"],coupon:false},signed:{entry:"bag",mode:"sequential"},number:{prefix:"CS",date:"year",digits:6},confirmation:{mode:"popup",heading:"Thanks"}});
assert.equal(journeyFixture.guest.entry,"checkout");assert.equal(flowSteps(journeyFixture.guest).at(-1),"review");assert.equal(formatOrderNumber(12,"2026-12-06",journeyFixture.number),"CS-2026-000012");
const journeySettings=(await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
const journeyLayout=JSON.parse(journeySettings.brand.homepage?.layout||"{}");journeyLayout.journey=journeyFixture;
assert.equal((await api("/admin/brand","PUT",{...journeySettings.brand,version:journeySettings.version,homepage:{...journeySettings.brand.homepage,layout:JSON.stringify(journeyLayout)}},newMerchant.data.token)).code,200);
const paymentPath="/stores/new-shop/customer/payments",preferred=journeySettings.config.payments.find(p=>p.enabled).name;
assert.equal((await buyerCall("buyer-1",paymentPath,{operation:"save",method:preferred})).code,200);
assert.equal((await buyerCall("buyer-1",paymentPath,{operation:"list"})).data.method,preferred);
assert.equal((await buyerCall("buyer-2",paymentPath,{operation:"list"})).data.method,"");
assert.equal((await buyerCall("buyer-1",paymentPath,{operation:"save",method:"unknown-payment"})).code,400);
assert.equal((await api(paymentPath,"POST",{operation:"list"})).code,401);
const cityOrderA = await buyerCall("buyer-1","/stores/new-shop/orders",cityOrder("0134b060-6a4c-413f-906b-22412ce0b111"," LAHORE ",2,350));
assert.equal(cityOrderA.code,200);assert.equal(cityOrderA.data.shipping,150);assert.equal(cityOrderA.data.orderNumber,formatOrderNumber(cityOrderA.data.id,cityOrderA.data.createdAt,journeyFixture.number));
const badCityOrder = await api("/stores/new-shop/orders","POST",cityOrder("0134b060-6a4c-413f-906b-22412ce0b222","Karachi",1,200));
assert.equal(badCityOrder.code,409);
const cityOrderB = await api("/stores/new-shop/orders","POST",cityOrder("0134b060-6a4c-413f-906b-22412ce0b333","Karachi",1,300));
assert.equal(cityOrderB.code,200);assert.equal(cityOrderB.data.shipping,200);
const buyerHistory=await buyerCall("buyer-1",historyPath);
assert.equal(buyerHistory.code,200);
assert.deepEqual(buyerHistory.data.map(o=>o.id),[cityOrderA.data.id]);assert.equal(buyerHistory.data[0].orderNumber,cityOrderA.data.orderNumber);
assert.deepEqual((await buyerCall("buyer-2",historyPath)).data,[]);
assert.equal((await api(historyPath,"POST",{})).code,401);
assert.ok(cityOrderA.data.trackingCode);
const trackPath="/stores/new-shop/tracking";
const tracked=await api(trackPath,"POST",{orderId:cityOrderA.data.id,code:cityOrderA.data.trackingCode});
assert.equal(tracked.code,200);
assert.equal(tracked.data.id,cityOrderA.data.id);
assert.equal(tracked.data.address,undefined);
assert.equal(tracked.data.customerUid,undefined);
assert.equal((await api(trackPath,"POST",{orderId:cityOrderB.data.id,code:cityOrderA.data.trackingCode})).code,404);
assert.equal((await api("/stores/test-store/tracking","POST",{orderId:cityOrderA.data.id,code:cityOrderA.data.trackingCode})).code,404);
assert.equal((await buyerCall("buyer-2","/stores/new-shop/orders",cityOrder("0134b060-6a4c-413f-906b-22412ce0b111"," LAHORE ",2,350))).code,409);

assert.equal((await api("/admin/products","GET",undefined,newMerchant.data.token)).data.find(p=>p.id===cityProduct.data.id).stock,0);
assert.deepEqual(inlineParts("Hello **bold** and *italic*"),[{type:"text",text:"Hello "},{type:"strong",text:"bold"},{type:"text",text:" and "},{type:"em",text:"italic"}]);
assert.equal(descriptionBlocks("Line one\nLine two")[0].content,"Line one\nLine two");
assert.deepEqual(readSharePlatforms(" Instagram, FACEBOOK, invalid, instagram "),["instagram","facebook"]);
assert.equal(shareProductUrl("https://example.test/index.html?store=new-shop#/store/new-shop/products/9","new-shop",9,true),"https://example.test/index.html?store=new-shop&product=9");
// Marketing: rules remain private and orders use authoritative product prices.
const marketingSettings = (await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
const couponRows=[{code:"SAVE10",enabled:true,kind:"Percent",value:10,minimum:100,expires:""},{code:"FLAT50",enabled:true,kind:"Fixed",value:50,minimum:0,expires:"",automatic:true},{code:"MEMBER99",enabled:true,kind:"Fixed",value:99,minimum:0,expires:"",customerLimit:1}];
const popup={enabled:true,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"SAVE10",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"};
assert.equal((await api("/admin/marketing","PUT",{version:marketingSettings.version,coupons:couponRows,popup:{...popup,designId:24}},newMerchant.data.token)).code,400);
assert.equal((await api("/admin/marketing","PUT",{version:marketingSettings.version,coupons:couponRows,popup:{...popup,designMode:"image"}},newMerchant.data.token)).code,400);
assert.equal((await api("/admin/marketing","PUT",{version:marketingSettings.version,coupons:couponRows,popup},newMerchant.data.token)).code,200);
const marketView=(await api("/stores/new-shop")).data;
assert.equal(marketView.couponsAvailable,true);
assert.equal(marketView.coupons,undefined);
assert.equal(marketView.brand.homepage.marketingPopup.title,"Sale");
assert.equal(marketView.brand.homepage.marketingPopup.designId,17);
assert.equal(marketView.brand.homepage.marketingPopup.designMood,"Luxury");
assert.equal(marketView.brand.homepage.marketingPopup.designMode,"auto");
const offerProduct=await api("/admin/products","POST",{name:"Coupon product",description:"Test",category:"General",price:500,stock:3,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",netQuantity:null,netUnit:"",imageUrl:""},newMerchant.data.token);
assert.equal(offerProduct.code,200);
const offerItems=[{productId:offerProduct.data.id,quantity:1}];
assert.equal((await api("/stores/new-shop/coupon","POST",{automatic:true,items:offerItems})).data.code,"FLAT50");
assert.equal((await api("/stores/new-shop/coupon","POST",{code:"MEMBER99",customerUid:"fake",items:offerItems})).code,400);
const quote=await api("/stores/new-shop/coupon","POST",{code:"save10",items:offerItems});
assert.deepEqual(quote,{code:200,data:{code:"SAVE10",discount:50,subtotal:500}});
assert.equal((await api("/stores/new-shop/coupon","POST",{code:"UNKNOWN",items:offerItems})).code,400);
assert.equal((await api("/stores/new-shop/orders","POST",{...order("0134b060-6a4c-413f-906b-22412ce0c111"),city:"Lahore",items:offerItems,couponCode:"SAVE10",expectedTotal:1})).code,409);
const couponOrder=await api("/stores/new-shop/orders","POST",{...order("0134b060-6a4c-413f-906b-22412ce0c222"),city:"Lahore",items:offerItems,couponCode:"SAVE10",expectedTotal:550});
assert.equal(couponOrder.code,200);
assert.equal(couponOrder.data.couponDiscount,50);
assert.equal(couponOrder.data.total,550);
assert.equal((await api("/stores/new-shop/coupon","POST",{code:"FLAT50",items:offerItems})).data.discount,50);
assert.equal((await api("/stores/new-shop/orders","POST",{...order("0134b060-6a4c-413f-906b-22412ce0c333"),city:"Lahore",items:offerItems,couponCode:"FLAT50",newsletterCode:"fake",expectedTotal:550})).code,400);
// Cancellation restores each order's quantities exactly once, with version changes.
const stockOf = async id => (await api("/admin/products","GET",undefined,newMerchant.data.token)).data.find(p=>p.id===id);
const cancel = id => api("/admin/orders/"+id+"/status","PATCH",{status:"Cancelled"},newMerchant.data.token);
const stockBeforeCancel=await stockOf(cityProduct.data.id);
assert.equal(stockBeforeCancel.stock,0);
const revBeforeCancel=(await api("/stores/new-shop/revision")).data;
const duplicateCancels=await Promise.all([cancel(cityOrderA.data.id),cancel(cityOrderA.data.id)]);
assert.ok(duplicateCancels.every(x=>x.code===204));
const restoredCity=await stockOf(cityProduct.data.id);
assert.equal(restoredCity.stock,2);
assert.equal(restoredCity.version,stockBeforeCancel.version+1);
assert.notEqual((await api("/stores/new-shop/revision")).data,revBeforeCancel);
assert.equal((await api("/stores/new-shop")).data.products.find(p=>p.id===cityProduct.data.id).stock,2);
const cancelledCity=(await api("/admin/orders/"+cityOrderA.data.id,"GET",undefined,newMerchant.data.token)).data;
assert.ok(cancelledCity.inventoryRestoredAt);
const crm = await api("/admin/customers","GET",undefined,newMerchant.data.token);
assert.equal(crm.code,200);
const crmContact=crm.data.find(c=>c.orders.some(o=>o.id===cityOrderA.data.id));
assert.ok(crmContact);
assert.ok(crmContact.cancelledCount>=1);
assert.equal(crmContact.nonCancelledOrderValue,crmContact.orders.filter(o=>o.status!=="Cancelled").reduce((sum,o)=>sum+Math.round(o.total*100),0)/100);
assert.equal((await api("/admin/customers")).code,401);

assert.deepEqual(cancelledCity.inventoryRestored,[{productId:cityProduct.data.id,quantity:2}]);
assert.equal((await api("/admin/orders/"+cityOrderA.data.id+"/status","PATCH",{status:"Processing"},newMerchant.data.token)).code,409);
assert.equal((await cancel(cityOrderB.data.id)).code,204);
assert.equal((await stockOf(cityProduct.data.id)).stock,3);
const manualInput=cityOrder("0134b060-6a4c-413f-906b-22412ce0b444","Lahore",1,200);
const draft=await api("/admin/draft-orders","POST",manualInput,newMerchant.data.token);
assert.equal(draft.code,200);
assert.equal((await stockOf(cityProduct.data.id)).stock,3);
const finalized=await api("/admin/draft-orders/"+draft.data.id+"/finalize","POST",{version:draft.data.version,expectedTotal:200},newMerchant.data.token);
assert.equal(finalized.code,200);
assert.equal((await stockOf(cityProduct.data.id)).stock,2);
const finalizedAgain=await api("/admin/draft-orders/"+draft.data.id+"/finalize","POST",{version:draft.data.version,expectedTotal:200},newMerchant.data.token);
assert.equal(finalizedAgain.data.id,finalized.data.id);
const edited=await api("/admin/orders/"+finalized.data.id+"/edit","PATCH",{...manualInput,revision:finalized.data.createdAt,items:[{productId:cityProduct.data.id,quantity:2}],expectedTotal:350},newMerchant.data.token);
assert.equal(edited.code,200);
assert.equal((await stockOf(cityProduct.data.id)).stock,1);
assert.equal((await api("/admin/orders/bulk","POST",{ids:[finalized.data.id],status:"Confirmed"},newMerchant.data.token)).code,200);
assert.equal((await cancel(finalized.data.id)).code,204);
assert.equal((await stockOf(cityProduct.data.id)).stock,3);
const gift=await api("/admin/gift-cards","POST",{requestId:"0134b060-6a4c-413f-906b-22412ce0b555",value:500},newMerchant.data.token);
assert.equal(gift.code,200);
assert.equal(gift.data.balance,500);
const giftOrder=await api("/stores/new-shop/orders","POST",{...cityOrder("0134b060-6a4c-413f-906b-22412ce0b666","Lahore",1,0),giftCardCode:gift.data.code});
assert.equal(giftOrder.code,200);
assert.equal(giftOrder.data.couponDiscount,50);
assert.equal(giftOrder.data.giftCardAmount,150);
assert.equal((await api("/stores/new-shop/gift-card","POST",{code:gift.data.code})).data.balance,350);
assert.equal((await cancel(giftOrder.data.id)).code,204);
assert.equal((await api("/stores/new-shop/gift-card","POST",{code:gift.data.code})).data.balance,500);
assert.equal((await cancel(giftOrder.data.id)).code,204);
assert.equal((await api("/stores/new-shop/gift-card","POST",{code:gift.data.code})).data.balance,500);
const crmRows=(await api("/admin/customers","GET",undefined,newMerchant.data.token)).data;
assert.ok(crmRows.length);
assert.equal((await api("/admin/customers/tags","PUT",{id:crmRows[0].id,tags:["VIP"]},newMerchant.data.token)).code,200);
assert.ok((await api("/admin/customers","GET",undefined,newMerchant.data.token)).data.find(c=>c.id===crmRows[0].id).tags.includes("VIP"));
assert.equal((await api("/stores/new-shop/abandoned","POST",{id:"0134b060-6a4c-413f-906b-22412ce0b777",consent:true,phone:"03001234567",items:[{productId:cityProduct.data.id,quantity:1}]})).code,200);
assert.equal((await api("/admin/abandoned","GET",undefined,newMerchant.data.token)).data.length,0);
const addressPath="/stores/new-shop/customer/addresses";
const savedAddress=await buyerCall("buyer-1",addressPath,{operation:"save",label:"Home",customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address"});
assert.equal(savedAddress.code,200);
assert.equal(savedAddress.data.length,1);
assert.deepEqual((await buyerCall("buyer-2",addressPath,{operation:"list"})).data,[]);
assert.equal((await buyerCall("buyer-1",addressPath,{operation:"remove",id:savedAddress.data[0].id})).data.length,0);

assert.equal((await cancel(couponOrder.data.id)).code,204);
assert.equal((await stockOf(offerProduct.data.id)).stock,3);
assert.equal((await cancel(couponOrder.data.id)).code,204);
assert.equal((await stockOf(offerProduct.data.id)).stock,3);
// Automatic discount was exercised above; isolate subsequent inventory scenarios.
const inventorySettings=(await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
assert.equal((await api("/admin/marketing","PUT",{version:inventorySettings.version,coupons:couponRows.map(c=>({...c,enabled:false})),popup:{...popup,enabled:false,coupon:""}},newMerchant.data.token)).code,200);
const variantProduct=await api("/admin/products","POST",{name:"Variant test",category:"General",price:500,stock:0,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",netQuantity:null,netUnit:"",sku:"VAR-PARENT",variantOptionName:"Flavor",variantPlaceholder:"Choose your flavor",variants:[{id:"black",label:"Black / M",sku:"VAR-B-M",stock:2},{id:"white",label:"White / M",sku:"VAR-W-M",stock:3}]},newMerchant.data.token);
assert.equal(variantProduct.code,200);
assert.equal(variantProduct.data.variantOptionName,"Flavor");
const variantPublic=(await api("/stores/new-shop")).data.products.find(p=>p.id===variantProduct.data.id);
assert.equal(variantPublic.variantPlaceholder,"Choose your flavor");
assert.equal(variantPublic.variantOptionName,"Flavor");
assert.equal(variantProduct.data.stock,5);
const vid=variantProduct.data.id;
const variantOrder=(requestId,items,expectedTotal)=>({...order(requestId),city:"Lahore",items,expectedTotal});
assert.equal((await api("/stores/new-shop/orders","POST",variantOrder("0134b060-6a4c-413f-906b-22412ce0d111",[{productId:vid,quantity:1}],600))).code,409);
const mixed=await api("/stores/new-shop/orders","POST",variantOrder("0134b060-6a4c-413f-906b-22412ce0d222",[{productId:vid,variantId:"black",quantity:1},{productId:vid,variantId:"white",quantity:2}],1600));
assert.equal(mixed.code,200);
const mixedDetails = await api("/admin/orders/"+mixed.data.id,"GET",undefined,newMerchant.data.token);
assert.equal(mixedDetails.code,200);
assert.equal(mixedDetails.data.items[0].variantId,"black");
assert.deepEqual((await stockOf(vid)).variants.map(v=>v.stock),[1,1]);
assert.equal((await stockOf(vid)).stock,2);
assert.equal((await cancel(mixed.data.id)).code,204);
assert.deepEqual((await stockOf(vid)).variants.map(v=>v.stock),[2,3]);
assert.equal((await cancel(mixed.data.id)).code,204);
assert.equal((await stockOf(vid)).stock,5);
const profile=await api("/admin/profile","GET",undefined,newMerchant.data.token);
assert.equal(profile.code,200);
assert.equal((await api("/admin/profile","PUT",{name:"Updated merchant"},newMerchant.data.token)).data.name,"Updated merchant");
const warehouseCreate=await api("/admin/warehouses","PUT",{action:"create",name:"Lahore warehouse"},newMerchant.data.token);
assert.equal(warehouseCreate.code,200);
const warehouseData=await api("/admin/warehouses","GET",undefined,newMerchant.data.token);
assert.equal(warehouseData.code,200);
const warehouseId=warehouseData.data.locations.find(x=>x.name==="Lahore warehouse").id;
const warehouseProduct=await stockOf(vid);
assert.equal((await api("/admin/warehouses","PUT",{action:"transfer",productId:vid,variantId:"black",version:warehouseProduct.version,from:"main",to:warehouseId,quantity:1},newMerchant.data.token)).code,200);
const warehouseAfter=await api("/admin/warehouses","GET",undefined,newMerchant.data.token);
const blackStock=warehouseAfter.data.products.find(p=>p.id===vid).rows.find(r=>r.variantId==="black");
assert.equal(blackStock.allocations.main,1);assert.equal(blackStock.allocations[warehouseId],1);assert.equal(blackStock.stock,2);
const warehouseOrder=await api("/stores/new-shop/orders","POST",{...order("0134b060-6a4c-413f-906b-22412ce0f111"),city:"Lahore",items:[{productId:vid,variantId:"black",quantity:2}],expectedTotal:1100});
assert.equal(warehouseOrder.code,200);
assert.equal((await cancel(warehouseOrder.data.id)).code,204);
const restoredWarehouse=(await api("/admin/warehouses","GET",undefined,newMerchant.data.token)).data.products.find(p=>p.id===vid).rows.find(r=>r.variantId==="black");
assert.equal(restoredWarehouse.allocations.main,1);assert.equal(restoredWarehouse.allocations[warehouseId],1);

const advancedBase={category:"General",price:500,stock:4,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",netQuantity:null,netUnit:"",imageUrl:""};
const component=await api("/admin/products","POST",{...advancedBase,name:"Bundle component"},newMerchant.data.token);
assert.equal(component.code,200);
const bundle=await api("/admin/products","POST",{...advancedBase,name:"Gift bundle",productType:"bundle",bundleItems:[{productId:component.data.id,quantity:2}],customFields:[{label:"Material",value:"Paper"}]},newMerchant.data.token);
assert.equal(bundle.code,200);assert.equal(bundle.data.stock,2);
const bundleSale=await api("/stores/new-shop/orders","POST",{...order("0134b060-6a4c-413f-906b-22412ce0e111"),city:"Lahore",items:[{productId:bundle.data.id,quantity:1}],expectedTotal:600});
assert.equal(bundleSale.code,200);
assert.equal((await stockOf(component.data.id)).stock,2);assert.equal((await stockOf(bundle.data.id)).stock,1);
assert.equal((await cancel(bundleSale.data.id)).code,204);
assert.equal((await stockOf(component.data.id)).stock,4);assert.equal((await stockOf(bundle.data.id)).stock,2);
const scheduled=await api("/admin/products","POST",{...advancedBase,name:"Future launch",publishAt:"2099-01-01T00:00:00.000Z"},newMerchant.data.token);
assert.equal(scheduled.code,200);assert.equal((await api("/stores/new-shop")).data.products.some(p=>p.id===scheduled.data.id),false);
const digital=await api("/admin/products","POST",{...advancedBase,name:"Digital guide",productType:"digital"},newMerchant.data.token);
assert.equal(digital.code,200);
assert.equal((await api("/stores/new-shop/orders","POST",{...order("0134b060-6a4c-413f-906b-22412ce0e222"),city:"Lahore",items:[{productId:digital.data.id,quantity:1}],expectedTotal:500})).code,400);

const bulkCreate=await api("/admin/products/bulk","POST",{mode:"create",rows:[{name:"Bulk A",category:"General",price:100,stock:2,weightKg:1,shippingCharge:0,barcode:"BZ-TEST-A",tags:["CSV Featured"]},{name:"Bulk B",category:"General",price:200,stock:3,weightKg:1,shippingCharge:0,barcode:"BZ-TEST-B"}]},newMerchant.data.token);
assert.equal(bulkCreate.code,200);
const bulkA=bulkCreate.data[0],bulkB=bulkCreate.data[1];
assert.deepEqual(bulkA.tags,["CSV Featured"]);
assert.equal((await api("/admin/products/bulk","POST",{mode:"update",rows:[{id:bulkA.id,version:bulkA.version,changes:{price:300,published:false}},{id:bulkB.id,version:bulkB.version,changes:{price:400}}]},newMerchant.data.token)).code,200);
assert.equal((await stockOf(bulkA.id)).price,300);
const editTagged=await stockOf(bulkB.id);
const tagged=await api("/admin/products/"+bulkB.id,"PUT",{...editTagged,tags:[" Most  Selling ","most selling","Gifts"]},newMerchant.data.token);
assert.equal(tagged.code,200,JSON.stringify(tagged.data));
assert.deepEqual(tagged.data.tags,["Most Selling","Gifts"]);
assert.deepEqual((await stockOf(bulkB.id)).tags,["Most Selling","Gifts"]);
assert.deepEqual((await api("/stores/new-shop")).data.products.find(p=>p.id===bulkB.id).tags,["Most Selling","Gifts"]);
const beforeTagA=await stockOf(bulkA.id),beforeTagB=await stockOf(bulkB.id);
const addTags=await api("/admin/products/bulk","POST",{mode:"update",rows:[beforeTagA,beforeTagB].map(p=>({id:p.id,version:p.version,changes:{addTags:["MOST SELLING","Summer"]}}))},newMerchant.data.token);
assert.equal(addTags.code,200,JSON.stringify(addTags.data));
assert.deepEqual((await stockOf(bulkA.id)).tags,["CSV Featured","MOST SELLING","Summer"]);
assert.deepEqual((await stockOf(bulkB.id)).tags,["Most Selling","Gifts","Summer"]);
const removeTag=await stockOf(bulkB.id);
assert.equal((await api("/admin/products/bulk","POST",{mode:"update",rows:[{id:removeTag.id,version:removeTag.version,changes:{removeTags:[" gifts "]}}]},newMerchant.data.token)).code,200);
assert.deepEqual((await stockOf(bulkB.id)).tags,["Most Selling","Summer"]);
assert.equal((await api("/admin/products/"+bulkB.id,"PUT",{...(await stockOf(bulkB.id)),tags:["x".repeat(49)]},newMerchant.data.token)).code,400);

assert.equal((await api("/stores/new-shop")).data.products.some(p=>p.id===bulkA.id),false);
const priorBulk=await stockOf(bulkB.id);
assert.equal((await api("/admin/products/bulk","POST",{mode:"update",rows:[{id:bulkB.id,version:priorBulk.version,changes:{price:700}},{id:bulkA.id,version:-1,changes:{price:800}}]},newMerchant.data.token)).code,409);
assert.equal((await stockOf(bulkB.id)).price,400);
assert.equal((await api("/admin/products/bulk","POST",{mode:"update",rows:[{id:vid,version:(await stockOf(vid)).version,changes:{stock:5}}]},newMerchant.data.token)).code,400);


// DEV-088/089 end-to-end: actual Worker Firebase mock, staff session, authorized
// stock write, permission denial across direct and cached routes, epoch revocation.
{
 let ownerToken=newMerchant.data.token;const staffUid="staff-dev-088",staffEmail="staff@example.com";
 users.set(staffUid,{email:staffEmail,emailVerified:true});
 const getTeam=()=>api("/admin/staff-access","GET",undefined,ownerToken);
 const change=async body=>api("/admin/staff-access","PUT",{...body,revision:(await getTeam()).data.revision,confirm:true},ownerToken);
 const initial=await getTeam();assert.equal(initial.code,200);
 const role=await change({action:"SaveRole",name:"Inventory test",permissions:["inventory.read","inventory.adjust"]});assert.equal(role.code,200,JSON.stringify(role.data));
 const roleId=role.data.roles.find(r=>r.name==="Inventory test").id;
 assert.equal((await change({action:"Invite",name:"Staff test",email:staffEmail,roleId})).code,409);
 // Exercise the higher-tier staff workflow via the real Executive API and fresh Admin authentication.
 const switchPlan=async plan=>{assert.equal((await api("/owner/stores/"+autoTrial.id,"PUT",{action:"Set plan",plan},owner.data.token)).code,204);const auth=await withUser("new-1",()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("new-1")}));assert.equal(auth.code,200,JSON.stringify(auth.data));ownerToken=auth.data.token;newMerchant.data.token=ownerToken;};
 await switchPlan("Momentum");
 const momentumGrants=tierPolicy.data.plans.find(p=>p.name==="Momentum").features;assert.equal((await api("/owner/package-features","PUT",{changes:Object.entries(momentumGrants).filter(([,v])=>!v).map(([feature])=>({plan:"Momentum",feature,enabled:true}))},owner.data.token)).code,200);
 const invited=await change({action:"Invite",name:"Staff test",email:staffEmail,roleId});assert.equal(invited.code,200,JSON.stringify(invited.data));
 const code=invited.data.invitation.code,staffId=invited.data.staff.find(r=>r.email===staffEmail).id;
 assert.equal((await api("/auth/staff/invite","POST",{email:staffEmail,inviteCode:code})).code,200);
 const login=inviteCode=>withUser(staffUid,()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken(staffUid),inviteCode}));
 assert.equal((await login("bad")).code,401);
 const logged=await login(code);assert.equal(logged.code,200,JSON.stringify(logged.data));const token=logged.data.token;
 const staff=await api("/admin/settings","GET",undefined,token);assert.equal(staff.code,200);assert.equal(staff.data.staff,true);assert.equal(staff.data.config,undefined);assert.equal(staff.data.principal.roleName,"Inventory test");
 assert.equal((await api("/auth/staff/invite","POST",{email:staffEmail,inviteCode:code})).code,401);
 for(const path of ["/admin/staff-access","/admin/payment-providers","/admin/products?page=1&pageSize=10","/admin/orders","/admin/custom-domains","/owner/stores"])assert.ok([401,403].includes((await api(path,"GET",undefined,token)).code),path);
 assert.equal((await api("/admin/media","POST",{image:"invalid"},token)).code,403);
 assert.equal((await api("/admin/staff-workspace?view=orders","GET",undefined,token)).code,403);
 const stock=await stockOf(bulkB.id),changed=await api("/admin/staff-workspace","POST",{action:"stock",id:bulkB.id,variantId:null,version:stock.version,stock:stock.stock+1},token);
 assert.equal(changed.code,200,JSON.stringify(changed.data));assert.equal((await stockOf(bulkB.id)).stock,stock.stock+1);
 assert.equal((await api("/admin/staff-workspace","POST",{action:"editProduct",id:bulkB.id,version:stock.version,changes:{price:1}},token)).code,403);
 assert.equal((await change({action:"SaveRole",roleId,name:"Inventory test",permissions:["inventory.read"]})).code,200);
 assert.equal((await api("/admin/settings","GET",undefined,token)).code,401);
 const again=await login("");assert.equal(again.code,200,JSON.stringify(again.data));const readOnly=again.data.token;
 assert.equal((await api("/admin/staff-workspace","POST",{action:"stock",id:bulkB.id,version:(await stockOf(bulkB.id)).version,stock:1},readOnly)).code,403);
 assert.equal((await change({action:"Revoke",staffId})).code,200);
 assert.equal((await api("/admin/settings","GET",undefined,readOnly)).code,401);
 assert.equal((await login("")).code,401);
 assert.equal((await api("/admin/settings","GET",undefined,ownerToken)).code,200);
 await switchPlan("Launch");
}
// DEV-094: public checkout, exact blocklist, idempotence, hold enforcement,
 // stale review rejection and release on the actual Worker.
{
 const token=newMerchant.data.token,path="/admin/fraud";
 const get=()=>api(path+"?status=All","GET",undefined,token);
 const save=async changes=>api(path,"PUT",{...(await get()).data.policy,...changes},token);
 const policy=await get();assert.equal(policy.code,200);
 const phone="03005555555",payload={...order("0134b060-6a4c-413f-906b-22412ce0fa11"),phone,items:[{productId:vid,variantId:"black",quantity:1}],expectedTotal:600};
 const before=(await stockOf(vid)).stock;
 assert.equal((await save({enabled:true,mode:"hold",blockPhones:[phone],denyBlocked:true})).code,200);
 assert.equal((await api("/stores/new-shop/orders","POST",payload)).code,409);
 assert.equal((await stockOf(vid)).stock,before);
 assert.equal((await save({denyBlocked:false})).code,200);
 const placed=await api("/stores/new-shop/orders","POST",{...payload,fraudRisk:{status:"Approved",score:0}});
 assert.equal(placed.code,200,JSON.stringify(placed.data));assert.equal(placed.data.fraudRisk,undefined);
 const id=placed.data.id,detail=()=>api("/admin/orders/"+id,"GET",undefined,token);
 assert.equal((await detail()).data.fraudRisk.status,"Held");
 const retry=await api("/stores/new-shop/orders","POST",payload);assert.equal(retry.data.id,id);assert.equal((await stockOf(vid)).stock,before-1);
 assert.equal((await api("/admin/orders/"+id+"/status","PATCH",{status:"Confirmed"},token)).code,409);
 assert.equal((await api("/admin/orders/bulk","POST",{ids:[id],status:"Shipped"},token)).code,409);
 assert.equal((await api("/admin/orders/"+id+"/tracking","PATCH",{tracking:"TEST-123"},token)).code,409);
 assert.equal((await api("/admin/orders/"+id+"/book","POST",{},token)).code,409);
 assert.equal((await save({enabled:false})).code,200);
 assert.equal((await api("/admin/orders/"+id+"/status","PATCH",{status:"Confirmed"},token)).code,409);
 const risk=(await detail()).data.fraudRisk;
 const review={orderId:id,revision:risk.revision,action:"Approve",reason:"Confirmed customer contact",confirm:true};
 assert.equal((await api(path,"POST",{...review,revision:0},token)).code,409);
 assert.equal((await api(path,"POST",review,token)).code,200);
 assert.equal((await api("/admin/orders/"+id+"/status","PATCH",{status:"Confirmed"},token)).code,204);
 assert.equal((await detail()).data.fraudRisk.status,"Approved");
 assert.equal((await cancel(id)).code,204);assert.equal((await stockOf(vid)).stock,before);
}
// DEV-104 actual Worker API: guest ticket, private note, reply and
// platform ticket isolation. A guessed access key never opens a ticket.
{
 const token=newMerchant.data.token,admin="/admin/support",pub="/stores/new-shop/support";
 const settings=(await api(admin,"GET",undefined,token)).data.policy;
 assert.equal((await api(admin,"PUT",{...settings,enabled:true},token)).code,200);
 const id=crypto.randomUUID(),key="a".repeat(64),messageId=crypto.randomUUID();
 const payload={operation:"create",id,key,messageId,name:"Customer",email:"support@example.com",subject:"Support test",category:"Delivery",text:"Please help"};
 const created=await api(pub,"POST",payload);assert.equal(created.code,200,JSON.stringify(created.data));assert.equal(created.data.status,"Open");
 assert.equal((await api(pub,"POST",{operation:"read",id,key:"b".repeat(64)})).code,404);
 assert.equal((await api(pub,"POST",payload)).data.id,id);
 assert.equal((await api(admin,"POST",{id,revision:1,operation:"note",text:"Private",messageId:crypto.randomUUID()},token)).code,200);
 assert.equal((await api(admin,"POST",{id,revision:2,operation:"reply",text:"Public reply",messageId:crypto.randomUUID()},token)).code,200);
 const read=await api(pub,"POST",{operation:"read",id,key});assert.equal(read.data.messages.length,2);assert.ok(!JSON.stringify(read.data).includes("Private"));
 assert.equal((await api(pub,"POST",{operation:"reply",id,key,revision:3,text:"Thanks",messageId:crypto.randomUUID()})).data.status,"Waiting staff");
 const merchantId=crypto.randomUUID(),merchant=await api("/admin/platform-support","POST",{...payload,id:merchantId,messageId:crypto.randomUUID(),subject:"Platform issue"},token);
 assert.equal(merchant.code,200,JSON.stringify(merchant.data));assert.equal((await api(pub,"POST",{operation:"read",id:merchantId,key})).code,404);
 const stores=await api("/owner/platform-support","GET",undefined,owner.data.token);assert.equal(stores.code,200);
 const storeId=stores.data.stores.find(s=>s.id===autoTrial.id).id;
 const executive=await api("/owner/platform-support?storeId="+storeId,"GET",undefined,owner.data.token);
 assert.equal(executive.code,200);assert.equal(executive.data.rows.some(t=>t.id===id),false);assert.equal(executive.data.rows.some(t=>t.id===merchantId),true);
 assert.equal((await api("/owner/platform-support","POST",{storeId,id:merchantId,revision:1,operation:"reply",text:"Executive response",messageId:crypto.randomUUID()},owner.data.token)).code,200);
 assert.equal((await api("/admin/platform-support","POST",{operation:"read",id:merchantId},token)).data.messages.length,2);
}
// DEV-096 actual Worker register, quote, inventory, refund and shift reconciliation.
{
 const token=newMerchant.data.token,path="/admin/pos",registerId=crypto.randomUUID(),before=await stockOf(bulkB.id);
 const settings=(await api(path,"GET",undefined,token)).data.settings;
 const config=await api(path,"PUT",{...settings,enabled:true,taxRate:5,maxDiscount:10,registers:[{id:registerId,name:"Retail counter",warehouseId:"main",enabled:true}],confirm:true},token);assert.equal(config.code,200,JSON.stringify(config.data));
 const call=b=>api(path,"POST",{requestId:crypto.randomUUID(),...b},token);
 const opened=await call({operation:"open",registerId,opening:1000});assert.equal(opened.code,200,JSON.stringify(opened.data));const shiftId=opened.data.id;
 assert.equal((await call({operation:"open",registerId,opening:0})).code,409);
 const items=[{productId:bulkB.id,quantity:1}],quote=await call({operation:"quote",shiftId,items,discount:0});assert.equal(quote.code,200,JSON.stringify(quote.data));
 const q=quote.data,requestId=crypto.randomUUID(),body={operation:"sale",requestId,shiftId,items,discount:0,expectedTotal:q.total/100,quoteKey:q.quoteKey,policyRevision:q.policyRevision,tenders:[{method:"Cash",amount:q.total/100,received:q.total/100}],confirm:true};
 const sale=await call(body);assert.equal(sale.code,200,JSON.stringify(sale.data));const r=sale.data;
 assert.equal((await call(body)).data.id,r.id);assert.equal((await stockOf(bulkB.id)).stock,before.stock-1);
 assert.equal((await api("/admin/orders/"+r.id+"/status","PATCH",{status:"Cancelled"},token)).code,409);
 const back={operation:"return",requestId:crypto.randomUUID(),shiftId,orderId:r.id,revision:r.pos.revision,line:0,quantity:1,restock:true,reason:"Test refund",tenders:[{method:"Cash",amount:q.total/100}],confirm:true};
 const returned=await call(back);assert.equal(returned.code,200,JSON.stringify(returned.data));assert.equal(returned.data.refunds[0].amount,q.total/100);assert.equal((await call(back)).code,200);assert.equal((await stockOf(bulkB.id)).stock,before.stock);
 const closed=await call({operation:"close",shiftId,counted:1000,note:""});assert.equal(closed.code,200,JSON.stringify(closed.data));assert.equal(closed.data.difference,0);assert.equal((await api(path+"?view=history","GET",undefined,token)).data.rows[0].id,r.id);
 assert.ok([401,403].includes((await api(path,"GET",undefined,owner.data.token)).code));
}
// DEV-097 actual Worker: private price list, approval, quote conversion and stock.
{
 const token=newMerchant.data.token,admin="/admin/wholesale",pub="/stores/new-shop/wholesale",groupId=crypto.randomUUID(),before=await stockOf(bulkB.id);
 const settings=(await api(admin,"GET",undefined,token)).data.settings;
 const cfg=await api(admin,"PUT",{...settings,enabled:true,confirm:true,quoteHours:24,groups:[{id:groupId,name:"Trade",enabled:true,minimumOrder:100,products:[{productId:bulkB.id,minimum:2,pack:2,tiers:[{quantity:2,price:125}]}]}]},token);assert.equal(cfg.code,200,JSON.stringify(cfg.data));
 const call=b=>buyerCall("buyer-1",pub,b),other=b=>buyerCall("buyer-2",pub,b);
 assert.equal((await call({operation:"catalog"})).code,403);
 const app=await call({operation:"apply",company:"Test Trade",contact:"Buyer",phone:"03001234567"});assert.equal(app.code,200,JSON.stringify(app.data));
 const approval=await api(admin,"POST",{operation:"account",uid:"buyer-1",revision:app.data.revision,status:"Approved",groupId,confirm:true},token);assert.equal(approval.code,200,JSON.stringify(approval.data));
 assert.equal((await other({operation:"catalog"})).code,403);assert.equal((await call({operation:"catalog"})).data.rows[0].tiers[0].price,125);
 const q=await call({operation:"request",id:crypto.randomUUID(),customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",items:[{productId:bulkB.id,quantity:2}]});assert.equal(q.code,200,JSON.stringify(q.data));assert.equal(q.data.summary.subtotal,250);
 assert.equal((await stockOf(bulkB.id)).stock,before.stock);
 assert.equal((await call({operation:"order",id:q.data.id,revision:q.data.revision,confirm:true})).code,409);
 const approved=await api(admin,"POST",{operation:"quote",id:q.data.id,revision:q.data.revision,status:"Approved",confirm:true},token);assert.equal(approved.code,200,JSON.stringify(approved.data));
 const input={operation:"order",id:q.data.id,revision:approved.data.revision,confirm:true};
 assert.equal((await other(input)).code,403);const placed=await call(input);assert.equal(placed.code,200,JSON.stringify(placed.data));assert.equal((await call(input)).data.orderId,placed.data.orderId);
 const detail=await api("/admin/orders/"+placed.data.orderId,"GET",undefined,token);assert.equal(detail.data.source,"B2B");assert.equal(detail.data.items[0].unitPrice,125);assert.equal((await stockOf(bulkB.id)).stock,before.stock-2);
 assert.equal((await api("/admin/orders/"+placed.data.orderId+"/status","PATCH",{status:"Cancelled"},token)).code,204);assert.equal((await stockOf(bulkB.id)).stock,before.stock);
}
// DEV-098 actual Worker public API keys, isolation, scopes, optimistic updates and retry-safe COD creation.
{
 const admin="/admin/public-api",token=newMerchant.data.token,base="/v1",policy=(await api(admin,"GET",undefined,token)).data.policy;
 assert.equal((await api(base+"/products","GET")).code,401);
 assert.equal((await api(admin,"POST",{operation:"policy",...policy,enabled:true,rate:120,confirm:true},token)).code,200);
 const created=await api(admin,"POST",{operation:"create",name:"Integration test",scopes:["products.read","products.write","inventory.read","inventory.write","orders.read","orders.write"],rate:120,days:1,confirm:true},token);assert.equal(created.code,200,JSON.stringify(created.data));
 const key=created.data.token,call=(path,method="GET",body)=>api(base+path,method,body,key);
 assert.equal((await api("/admin/settings","GET",undefined,key)).code,401);
 assert.equal((await call("/products/1")).code,404);
 assert.equal((await call("/customers")).code,403);
 const products=await call("/products?limit=1");assert.equal(products.code,200,JSON.stringify(products.data));assert.equal(products.data.data.length,1);assert.equal(products.data.data[0].costPrice,undefined);
 const before=await stockOf(bulkB.id),updated=await call("/inventory/"+bulkB.id,"PATCH",{version:before.version,stock:before.stock+1});assert.equal(updated.code,200,JSON.stringify(updated.data));assert.equal((await stockOf(bulkB.id)).stock,before.stock+1);assert.equal((await call("/inventory/"+bulkB.id,"PATCH",{version:before.version,stock:before.stock})).code,409);
 const product={requestId:crypto.randomUUID(),name:"API created test",category:"Tea",price:250,stock:10,weightKg:.1,shippingCharge:0,sku:"API-TEST-"+crypto.randomUUID().slice(0,8),published:true};
 const added=await call("/products","POST",product);assert.equal(added.code,200,JSON.stringify(added.data));assert.equal((await call("/products","POST",product)).data.id,added.data.id);assert.equal((await call("/products","POST",{...product,price:251})).code,409);
 const order={requestId:crypto.randomUUID(),customerName:"API Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",items:[{productId:added.data.id,quantity:1}]};
 const quote=await call("/orders/quote","POST",order);assert.equal(quote.code,200,JSON.stringify(quote.data));assert.equal((await stockOf(added.data.id)).stock,10);
 const body={...order,quoteKey:quote.data.quoteKey,expectedTotal:quote.data.total};const placed=await call("/orders","POST",body);assert.equal(placed.code,200,JSON.stringify(placed.data));assert.equal(placed.data.source,"API");assert.equal(placed.data.phone,undefined);assert.equal((await call("/orders","POST",body)).data.id,placed.data.id);assert.equal((await stockOf(added.data.id)).stock,9);
 const read=(await api(admin,"GET",undefined,token)).data;assert.ok(read.logs.length>=8);assert.ok(!JSON.stringify(read).includes(key));
 const rotate=await api(admin,"POST",{operation:"rotate",id:created.data.id,revision:1,confirm:true},token);assert.equal(rotate.code,200);assert.equal((await call("/products")).code,401);
 assert.equal((await api(base+"/products","GET",undefined,rotate.data.token)).code,200);
 assert.equal((await api(admin,"POST",{operation:"revoke",id:created.data.id,revision:2,confirm:true},token)).code,200);
 assert.equal((await api(base+"/products","GET",undefined,rotate.data.token)).code,401);
}
// DEV-099 actual Worker: tenant subscriptions and commerce transaction outbox.
{
 const token=newMerchant.data.token,admin="/admin/webhooks",old={sign:env.WEBHOOK_SIGNING_SECRET,origins:env.WEBHOOK_ALLOWED_ORIGINS};
 env.WEBHOOK_SIGNING_SECRET="test-webhook-signing-master-01234567890123456789";env.WEBHOOK_ALLOWED_ORIGINS="https://receiver.example.com";
 try{
  assert.equal((await api(admin,"GET")).code,401);
  const b={operation:"create",name:"ERP",url:"https://receiver.example.com/hook",topics:["product.updated","inventory.updated"],enabled:true,confirm:true};
  assert.equal((await api(admin,"POST",{...b,url:"https://unapproved.example.net/hook"},token)).code,403);
  const created=await api(admin,"POST",b,token);assert.equal(created.code,200,JSON.stringify(created.data));
  const sub=created.data.subscription;
  assert.ok(created.data.secret.startsWith("whsec_"));assert.ok(!JSON.stringify((await api(admin,"GET",undefined,token)).data).includes(created.data.secret));
  assert.equal((await api(admin,"POST",{operation:"test",id:sub.id,revision:1,confirm:true},token)).code,200);
  const before=await stockOf(bulkB.id);
  const changed=await api("/admin/products/bulk","POST",{mode:"update",rows:[{id:bulkB.id,version:before.version,changes:{stock:before.stock+1}}]},token);assert.equal(changed.code,200,JSON.stringify(changed.data));
  const logs=(await api(admin,"GET",undefined,token)).data;assert.deepEqual(new Set(logs.deliveries.map(x=>x.topic)),new Set(["webhook.test","product.updated","inventory.updated"]));
  const event=logs.deliveries.find(x=>x.topic==="inventory.updated");const inspect=await api(admin,"POST",{operation:"inspectDelivery",deliveryId:event.id,confirm:true},token);assert.equal(inspect.code,200);assert.equal(inspect.data.payload.data.stock,before.stock+1);assert.equal(inspect.data.payload.data.id,bulkB.id);
  const stale=await api("/admin/products/bulk","POST",{mode:"update",rows:[{id:bulkB.id,version:before.version,changes:{stock:before.stock+2}}]},token);assert.equal(stale.code,409);
  assert.equal((await api(admin,"GET",undefined,token)).data.deliveries.length,logs.deliveries.length);
  const disabled=await api(admin,"POST",{...sub,operation:"update",enabled:false,confirm:true},token);assert.equal(disabled.code,200,JSON.stringify(disabled.data));assert.ok((await api(admin,"GET",undefined,token)).data.deliveries.every(x=>x.status==="Cancelled"));
 }finally{if(old.sign===undefined)delete env.WEBHOOK_SIGNING_SECRET;else env.WEBHOOK_SIGNING_SECRET=old.sign;if(old.origins===undefined)delete env.WEBHOOK_ALLOWED_ORIGINS;else env.WEBHOOK_ALLOWED_ORIGINS=old.origins;}
}
// DEV-103 actual Worker: private merchant grant, one-use token, scope and revocation.
{
 const admin="/admin/developer-center",token=newMerchant.data.token;
 assert.equal((await api(admin,"GET")).code,401);
 const app=await api(admin,"POST",{operation:"create",name:"Private ERP",description:"Integration",enabled:true,scopes:["products.read","inventory.read"],confirm:true},token);assert.equal(app.code,200,JSON.stringify(app.data));
 const {pkceChallenge}=await import("./developerEcosystem.mjs"),verifier="a".repeat(64),challenge=await pkceChallenge(verifier);
 const authorize={operation:"authorize",id:app.data.app.id,revision:1,challenge,scopes:["products.read"],confirm:true};
 assert.equal((await api(admin,"POST",{...authorize,scopes:["orders.write"]},token)).code,400);
 const grant=await api(admin,"POST",authorize,token);assert.equal(grant.code,200,JSON.stringify(grant.data));
 const body={grant_type:"authorization_code",client_id:grant.data.clientId,code:grant.data.code,code_verifier:verifier};
 assert.equal((await api("/developer/token","POST",{...body,code_verifier:"b".repeat(64)})).code,400);
 const exchanged=await api("/developer/token","POST",body);assert.equal(exchanged.code,200,JSON.stringify(exchanged.data));
 const access=exchanged.data.access_token;assert.ok(access.startsWith("bza_production_"));
 assert.equal((await api("/developer/token","POST",body)).code,400);
 assert.equal((await api("/v1/products","GET",undefined,access)).code,200);
 assert.equal((await api("/v1/inventory","GET",undefined,access)).code,403);
 const list=(await api(admin,"GET",undefined,token)).data;assert.equal(list.apps.length,1);assert.ok(!JSON.stringify(list).includes(grant.data.code));assert.ok(!JSON.stringify(list).includes(access));
 const revoke=await api(admin,"POST",{operation:"revoke",id:app.data.app.id,revision:list.apps[0].revision,confirm:true},token);assert.equal(revoke.code,200,JSON.stringify(revoke.data));
 assert.equal((await api("/v1/products","GET",undefined,access)).code,401);
 const browser=await api(admin,"POST",{operation:"create",name:"Browser ERP",description:"Browser consent",enabled:true,scopes:["products.read"],redirectUri:"https://erp.example.com/callback",confirm:true},token);assert.equal(browser.code,200,JSON.stringify(browser.data));const browserGrant=await api(admin,"POST",{operation:"browserAuthorize",id:browser.data.app.id,revision:1,challenge,challengeMethod:"S256",responseType:"code",state:"s".repeat(32),redirectUri:"https://erp.example.com/callback",scopes:["products.read"],confirm:true},token);assert.equal(browserGrant.code,200,JSON.stringify(browserGrant.data));const redirected=new URL(browserGrant.data.redirect);const form=new URLSearchParams({grant_type:"authorization_code",client_id:browser.data.app.id,code:redirected.searchParams.get("code"),code_verifier:verifier,redirect_uri:"https://erp.example.com/callback"});const response=await worker.fetch(new Request("https://storeengine-api.test/api/developer/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form}),env);assert.equal(response.status,200);const browserToken=await response.json();assert.equal((await api("/v1/products","GET",undefined,browserToken.access_token)).code,200);const demo=await api("/developer/sandbox","POST",{operation:"quote",items:[{productId:1,quantity:2}]});assert.equal(demo.code,200);assert.equal(demo.data.synthetic,true);assert.equal(demo.data.total,600);
}
// DEV-100 actual Worker: Executive listing moderation and tenant-specific installation.
{
 const token=newMerchant.data.token,ownerToken=owner.data.token,route="/admin/app-marketplace",exec="/owner/app-marketplace";
 assert.equal((await api(route,"GET")).code,401);
 assert.equal((await api(exec,"GET",undefined,token)).code,401);
 const draft={operation:"submit",name:"Marketplace ERP",description:"Test connector",version:"1.0.0",category:"Inventory",redirectUri:"https://erp.example.com/callback",scopes:["products.read"],price:0,confirm:true};
 const sub=await api(route,"POST",draft,token);assert.equal(sub.code,200,JSON.stringify(sub.data));
 assert.equal((await api(route,"POST",{operation:"install",listingId:sub.data.id,revision:1,scopes:draft.scopes,confirm:true},token)).code,409);
 const publish=await api(exec,"POST",{operation:"listing",listingId:sub.data.id,revision:1,status:"Published",reason:"Reviewed",confirm:true},ownerToken);assert.equal(publish.code,200,JSON.stringify(publish.data));
 const install=await api(route,"POST",{operation:"install",listingId:sub.data.id,revision:2,scopes:draft.scopes,confirm:true},token);assert.equal(install.code,200,JSON.stringify(install.data));
 const center=(await api("/admin/developer-center","GET",undefined,token)).data,app=center.apps.find(x=>x.id===install.data.appId);assert.equal(app.marketplace,true);
 const grant=await api("/admin/developer-center","POST",{operation:"authorize",id:app.id,revision:app.revision,scopes:draft.scopes,challenge:await (await import("./developerEcosystem.mjs")).pkceChallenge("z".repeat(64)),confirm:true},token);assert.equal(grant.code,200,JSON.stringify(grant.data));
 const key=await api("/developer/token","POST",{grant_type:"authorization_code",client_id:app.id,code:grant.data.code,code_verifier:"z".repeat(64)});assert.equal(key.code,200,JSON.stringify(key.data));assert.equal((await api("/v1/products","GET",undefined,key.data.access_token)).code,200);
 const suspend=await api(exec,"POST",{operation:"listing",listingId:sub.data.id,revision:2,status:"Suspended",reason:"Test suspension",confirm:true},ownerToken);assert.equal(suspend.code,200);
 assert.equal((await api("/v1/products","GET",undefined,key.data.access_token)).code,401);
 const list=(await api(route,"GET",undefined,token)).data;assert.ok(list.history.some(h=>h.status==="Suspended"));
 const installed=list.installs.find(x=>x.listingId===sub.data.id);assert.equal((await api(route,"POST",{operation:"uninstall",listingId:sub.data.id,revision:installed.revision,confirm:true},token)).code,200);
}
// DEV-101 actual Worker: primary portal authorization and disabled-provider behavior.
{
 const token=newMerchant.data.token,ownerToken=owner.data.token;
 assert.equal((await api("/admin/ai-center","GET")).code,401);
 const center=await api("/admin/ai-center","GET",undefined,token);assert.equal(center.code,200,JSON.stringify(center.data));assert.equal(center.data.configured,false);
 const forecast=await api("/admin/ai-center","POST",{operation:"forecast",horizon:14},token);assert.equal(forecast.code,200,JSON.stringify(forecast.data));assert.equal(typeof forecast.data.available,"boolean");
 assert.equal((await api("/admin/ai-center","POST",{operation:"forecast",horizon:90},token)).code,400);
 assert.equal((await api("/admin/ai-center","POST",{operation:"supportPolicy",enabled:true,revision:center.data.supportRevision,confirm:true},token)).code,409);
 assert.equal((await api("/stores/new-shop/ai-support","POST",{question:"Delivery?",confirm:true})).code,404);
 assert.equal((await api("/owner/ai-provider","GET",undefined,token)).code,401);
 const provider=await api("/owner/ai-provider","GET",undefined,ownerToken);assert.equal(provider.code,200,JSON.stringify(provider.data));assert.equal(provider.data.configured,false);
 assert.equal((await api("/owner/ai-provider","POST",{operation:"probe",confirm:true},ownerToken)).code,503);
 // Page-open/refresh traffic cannot block an otherwise allowed Qwen test.
 let calls=0;
 env.WORKSPACE_DESIGN_AI_PROVIDER="pool";
 env.AI={run:async model=>{
  assert.equal(model,"@cf/qwen/qwen3.8-27b");calls++;
  return {choices:[{message:{content:'{"ready":true}'}}]};
 }};
 try{
  for(let i=0;i<8;i++)assert.equal((await api("/owner/ai-provider","GET",undefined,ownerToken)).code,200);
  const test=()=>api("/owner/ai-provider","POST",{operation:"probe-design-pool",provider:"qwen",confirm:true},ownerToken);
  for(let i=0;i<5;i++){
   const result=await test();
   assert.equal(result.code,200,JSON.stringify(result.data));
   assert.equal(result.data.probe,"Passed");
   assert.equal(result.data.used,i+1);
  }
  const capped=await test();
  assert.equal(capped.code,429);
  assert.match(capped.data.message,/6 provider tests per minute.*No provider was called/);
  assert.equal(calls,5);
  const refreshed=await api("/owner/ai-provider","GET",undefined,ownerToken);
  assert.equal(refreshed.code,200);
  assert.equal(refreshed.data.used,5);
 }finally{
  delete env.WORKSPACE_DESIGN_AI_PROVIDER;
  delete env.AI;
 }

}
const {designs,randomDesign,getDesign}=await import("../frontend/src/promotionDesign.js");
assert.equal(designs.length,24);
assert.equal(new Set(designs.map(d=>d.id)).size,24);
assert.equal(getDesign(randomDesign("Luxury",17,()=>0)).mood,"Luxury");
assert.notEqual(randomDesign("Luxury",17,()=>0),17);
const freshSettings=(await api("/admin/settings","GET",undefined,newMerchant.data.token)).data;
assert.equal((await api("/admin/slug","PUT",{slug:"new-boutique",version:freshSettings.version},newMerchant.data.token)).code,200);
assert.equal((await api("/stores/new-boutique","GET")).code,200);
assert.equal((await api("/stores/new-shop","GET")).code,200); // old link keeps working
assert.equal((await api("/owner/stores/"+autoTrial.id,"DELETE",{action:"Delete",confirmationName:"wrong",confirmationSlug:"new-boutique"},owner.data.token)).code,409);
// Permanent deletion requires an explicit suspension; retain the active-store safety guard.
assert.equal((await api("/owner/stores/"+autoTrial.id,"DELETE",{action:"Delete",confirmationName:"New Shop",confirmationSlug:"new-boutique"},owner.data.token)).code,409);
assert.equal((await api("/owner/stores/"+autoTrial.id,"PUT",{action:"Suspend"},owner.data.token)).code,204);
assert.equal((await api("/owner/stores/"+autoTrial.id,"DELETE",{action:"Delete",confirmationName:"New Shop",confirmationSlug:"new-boutique"},owner.data.token)).code,200);
assert.equal((await api("/stores/new-boutique","GET")).code,404);
assert.equal((await api("/stores/new-shop","GET")).code,404);
assert.equal((await api("/admin/settings","GET",undefined,newMerchant.data.token)).code,401);
assert.equal((await api("/internal/bootstrap", "POST", initial)).code, 401);
assert.equal(database.db.prepare("SELECT content FROM workspace_chunks WHERE chunk_no=0").get().content.includes("executive-password-123"), false);
const {executiveTheme,executiveThemeStyle,executiveThemeKey,readExecutiveTheme,saveExecutiveTheme,defaultExecutiveTheme}=await import("../frontend/src/executiveTheme.js");
const {themes:executivePalettes}=await import("../frontend/src/themes.js");
const prefs=new Map(),storage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
const key=executiveThemeKey("/staging/executive.html");
assert.equal(readExecutiveTheme(storage,key),defaultExecutiveTheme);
for(const palette of executivePalettes){
  assert.equal(saveExecutiveTheme(storage,key,palette.id),palette.id);
  assert.equal(readExecutiveTheme(storage,key),palette.id);
  const style=executiveThemeStyle(palette.id);
  assert.equal(style["--surface"],palette.vars.surface);
  assert.equal(style["--accent"],palette.vars.accent);
}
assert.equal(readExecutiveTheme(storage,executiveThemeKey("/executive.html")),defaultExecutiveTheme);
assert.equal(executiveTheme("invalid").id,defaultExecutiveTheme);
assert.equal(executiveThemeStyle("royal")["--ink"],"#f5f7ff");
assert.equal(executiveThemeStyle("glacier")["--ink"],"#142a3c");
const {buildzyPalette,buildzyGlass,buildzyFavicon,adminBrandKey,cleanAdminBrand,writeAdminBrand,readAdminBrand}=await import("../frontend/src/buildzyBrand.js");
for(const palette of executivePalettes){
 assert.equal(buildzyPalette(palette.id).a,palette.vars.accent);
 assert.equal(buildzyPalette(palette.id).b,palette.vars.accent2);
 assert.ok(decodeURIComponent(buildzyFavicon(palette.id)).includes(palette.vars.accent));
 for(const key of ['light','top','deep','bottom','shade','ribbon'])assert.match(buildzyGlass(palette.id)[key],/^#[0-9a-f]{6}$/);
 assert.notEqual(buildzyGlass(palette.id).light,buildzyGlass(palette.id).deep);
}
const brandMap=new Map(),brandStorage={getItem:k=>brandMap.get(k),setItem:(k,v)=>brandMap.set(k,v),removeItem:k=>brandMap.delete(k)};
const brandKey=adminBrandKey("https://dev.example.com","/","https://api.example.com");
const merchantBrand={name:"Merchant A",logo:"data:image/png;base64,AAAA",theme:"ocean"};
writeAdminBrand(brandStorage,brandKey,merchantBrand,"session-a");
assert.deepEqual(readAdminBrand(brandStorage,brandKey,"session-a"),merchantBrand);
assert.equal(readAdminBrand(brandStorage,brandKey,"session-b"),null);
assert.equal(readAdminBrand(brandStorage,brandKey,""),null);
assert.equal(readAdminBrand(brandStorage,adminBrandKey("https://qa.example.com","/","https://api.example.com"),"session-a"),null);
assert.equal(cleanAdminBrand({...merchantBrand,logo:"javascript:alert(1)"}).logo,"");
writeAdminBrand(brandStorage,brandKey,null,"session-a");
assert.equal(readAdminBrand(brandStorage,brandKey,"session-a"),null);
console.log("Cloudflare StoreEngine adapter: health, auth, concurrency, idempotence, approval moderation, verified signup, auto Trial, payments, slugs, store deletion and 200-template studio passed.");

{
 const {recoverRead,probeDatabase,monitorService,healthHistory}=await import("./recovery.mjs");
 let calls=0,recovered=0;
 const response=await recoverRead(async()=>{calls++;return new Response("test",{status:calls<3?503:200});},{wait:async()=>{},onRecovery:n=>{recovered=n;}});
 assert.equal(response.status,200);assert.equal(calls,3);assert.equal(recovered,2);
 calls=0;assert.equal((await recoverRead(async()=>{calls++;return new Response(null,{status:403});},{wait:async()=>{}})).status,403);assert.equal(calls,1);
 assert.equal((await probeDatabase(database)).status,"ok");
 assert.equal((await probeDatabase(null)).reason,"binding_missing");
 await monitorService(env);assert.equal((await healthHistory(database)).status,"ok");
 const bad=await api("/owner/system-health");assert.equal(bad.code,401);
 const good=await api("/owner/system-health","GET",undefined,owner.data.token);assert.equal(good.code,200);assert.equal(good.data.live.status,"ok");
}

{
 const {createCircuit,criticalAlert}=await import("./recovery.mjs");
 let time=1000,calls=0;
 const breaker=createCircuit({threshold:2,cooldown:1000,now:()=>time});
 const fail=async()=>{calls++;return new Response(null,{status:503});};
 await breaker.run(fail);await breaker.run(fail);
 assert.equal(breaker.status().state,"open");
 await breaker.run(fail);assert.equal(calls,2);
 time+=1001;assert.equal((await breaker.run(async()=>new Response(null,{status:200}))).status,200);
 assert.equal(breaker.status().state,"closed");
 assert.equal(criticalAlert({status:"unavailable"},null).severity,"critical");
 const {rollbackAllowed}=await import("./rollback-plan.mjs");
 const release={environment:"dev",candidate:"new",current:"new",previous:"old",verifiedPrevious:true,healthyBefore:true,failedAfter:true,compatible:true,enabled:true};
 assert.equal(rollbackAllowed(release),true);
 for(const override of [{environment:"qa"},{current:"other"},{compatible:false},{verifiedPrevious:false},{enabled:false}])assert.equal(rollbackAllowed({...release,...override}),false);
}

{
 const {sharedCircuit}=await import("./shared-circuit.mjs");
 const a=new TestD1(),b=new TestD1();let t=1000,calls=0;
 const opts={now:()=>t,threshold:2,cooldown:1000};
 const bad=async()=>{calls++;return new Response(null,{status:503});};
 const good=async()=>new Response(null,{status:200});
 await sharedCircuit(a,bad,opts);await sharedCircuit(a,bad,opts);
 assert.equal((await sharedCircuit(a,bad,opts)).status,503);assert.equal(calls,2);
 assert.equal((await sharedCircuit(b,good,opts)).status,200);
 t+=1001;assert.equal((await sharedCircuit(a,good,opts)).status,200);
 assert.equal((await sharedCircuit(a,good,opts)).status,200);
 assert.equal((await sharedCircuit(null,good,opts)).status,200);
}

{
 const {readStoreModel,publishStoreModel}=await import("./store-read-model.mjs");
 const db=new TestD1();
 db.db.exec(await readFile(new URL("./schema.sql",import.meta.url),"utf8"));
 await db.prepare("INSERT INTO workspace_meta(id,revision,chunk_count,write_token) VALUES(1,1,1,'test')").run();
 const data={stores:[{id:1,name:"Test shop",slug:"test",status:"Active",sessionVersion:1,products:[{image:"large"}],orders:[{id:1}],customerAccounts:[{uid:"private"}]}],customPlans:[]};
 assert.equal(await readStoreModel(db),null);
 await publishStoreModel(db,1,data);
 const model=await readStoreModel(db);
 assert.equal(model.stores[0].name,"Test shop");
 assert.equal(model.stores[0].products,undefined);
 assert.equal(model.stores[0].orders,undefined);
 assert.equal(model.stores[0].customerAccounts,undefined);
 await db.prepare("UPDATE workspace_meta SET revision=2 WHERE id=1").run();
 assert.equal(await readStoreModel(db),null);
 await publishStoreModel(db,1,data);assert.equal(await readStoreModel(db),null);
 await publishStoreModel(db,2,data);assert.equal((await readStoreModel(db)).stores.length,1);
}

{
 const {pageRequest,paginate,readEntityPage,publishEntityPage}=await import("./entity-read-model.mjs");
 const db=new TestD1();
 db.db.exec(await readFile(new URL("./schema.sql",import.meta.url),"utf8"));
 await db.prepare("INSERT INTO workspace_meta(id,revision,chunk_count,write_token) VALUES(1,1,1,'test')").run();
 const shop={id:1,products:[{id:11},{id:12},{id:13}],orders:[{id:21,phone:"03001234567",createdAt:"2026-01-01",total:100,status:"Pending"}]};
 const other={id:2,products:[{id:99}],orders:[]};
 const state={stores:[shop,other]};
 const p=pageRequest(new URLSearchParams("page=2&limit=1"));
 assert.deepEqual(paginate(shop.products,p),{items:[{id:12}],total:3,page:2,limit:1});
 assert.throws(()=>pageRequest(new URLSearchParams("limit=101")));
 for(const kind of ["products","orders","customers"])await publishEntityPage(db,1,state,shop,kind);
 await publishEntityPage(db,1,state,other,"products");
 assert.deepEqual((await readEntityPage(db,1,"products",p)).result,paginate(shop.products,p));
 assert.equal((await readEntityPage(db,2,"products",{page:1,limit:1})).result.items[0].id,99);
 assert.equal((await readEntityPage(db,1,"orders",{page:1,limit:1})).result.items[0].id,21);
 assert.equal((await readEntityPage(db,1,"customers",{page:1,limit:1})).result.total,1);
 await db.prepare("UPDATE workspace_meta SET revision=2 WHERE id=1").run();
 assert.equal(await readEntityPage(db,1,"products",p),null);
 await publishEntityPage(db,1,state,shop,"products");
 assert.equal(await readEntityPage(db,1,"products",p),null);
}

{
 const {instrumentBindings}=await import("./d1Metrics.mjs");
 const {assertTenantAvailable}=await import("./tenantMaintenance.mjs");
 const {initPublicApi}=await import("./publicApi.mjs");
 const DB=new TestD1();
 const request=db=>{
  const metrics={queries:0,rowsRead:0,rowsWritten:0,sqlMs:0,measured:0};
  return {db:instrumentBindings({DB:db},metrics).DB,metrics};
 };
 const cold=request(DB);
 await assertTenantAvailable(cold.db,1);
 await initPublicApi(cold.db);
 assert.equal(cold.metrics.queries,9);
 DB.db.exec("INSERT INTO tenant_maintenance VALUES(1,1,1,'test','test',1)");
 const warm=request(DB);
 await initPublicApi(warm.db);
 await assert.rejects(()=>assertTenantAvailable(warm.db,1),{status:503});
 await assertTenantAvailable(warm.db,2);
 assert.equal(warm.metrics.queries,2);
 assert.equal(cold.metrics.queries,9);
 const separate=request(new TestD1());
 await assertTenantAvailable(separate.db,1);
 assert.equal(separate.metrics.queries,4);
 const retry=new TestD1(),batch=retry.batch.bind(retry);
 retry.batch=async()=>{throw Error("temporary failure");};
 await assert.rejects(()=>assertTenantAvailable(request(retry).db,1),/temporary failure/);
 retry.batch=batch;
 await assertTenantAvailable(request(retry).db,1);
}

{
 const {ensureDatabaseIndexes,indexDefinitions}=await import("./database-indexes.mjs");
 const db=new TestD1();
 db.db.exec(await readFile(new URL("./schema.sql",import.meta.url),"utf8"));
 db.db.exec("DROP INDEX auth_sessions_store_role; DROP INDEX admin_presence_store_version;");
 await db.prepare("INSERT INTO auth_sessions(token_hash,role,store_id,session_version,expires_at) VALUES('index-test','admin',1,2,9999999999999)").run();
 const first=await ensureDatabaseIndexes(db);
 assert.equal(first.status,"ok");
 assert.deepEqual(await ensureDatabaseIndexes(db),first);
 for(const [name,table,columns] of indexDefinitions){
  const info=db.db.prepare("PRAGMA index_info("+name+")").all();
  assert.equal(info.map(row=>row.name).join(","),columns);
 }
 assert.equal((await db.prepare("SELECT store_id FROM auth_sessions WHERE token_hash='index-test'").first()).store_id,1);
 const plan=db.db.prepare("EXPLAIN QUERY PLAN SELECT * FROM auth_sessions WHERE store_id=1 AND role='admin'").all();
 assert(plan.some(row=>row.detail.includes("auth_sessions_store_role")));
 const presencePlan=db.db.prepare("EXPLAIN QUERY PLAN SELECT * FROM admin_presence WHERE store_id=1 AND session_version=2").all();
 assert(presencePlan.some(row=>row.detail.includes("admin_presence_store_version")));
}

{
 const {partitionSchema,partitionParts,readPartition,writePartition,activeGeneration,appendPartitionStore}=await import("./partition-storage.mjs");
 const db=new TestD1();
 db.db.exec(await readFile(new URL("./schema.sql",import.meta.url),"utf8"));
 db.db.exec("INSERT INTO workspace_meta(id,revision,chunk_count,write_token) VALUES(1,1,1,'legacy'); INSERT INTO workspace_chunks VALUES(0,'{}')");
 const split=x=>[JSON.stringify(x)];
 const source={origin:"https://storeengine-dev-web.pages.dev",nextStore:3,nextProduct:3,nextOrder:1,stores:[{id:1,slug:"alpha",slugAliases:["old-alpha"],status:"Active",products:[{id:1,stock:2}],orders:[]},{id:2,slug:"beta",status:"Active",products:[{id:2,stock:7}],orders:[]}]};
 assert.equal(await activeGeneration(db),null);
 for(const sql of partitionSchema)await db.prepare(sql).run();
 const gen="test-generation";
 for(const p of partitionParts(source,split)){
  for(let i=0;i<p.chunks.length;i++)await db.prepare("INSERT INTO partition_chunks VALUES(?,?,?,?)").bind(gen,p.scope,i,p.chunks[i]).run();
  if(p.summary){await db.prepare("INSERT INTO partition_directory VALUES(?,?,?)").bind(gen,p.summary.id,JSON.stringify(p.summary)).run();for(const slug of [p.summary.slug,...(p.summary.slugAliases||[])])await db.prepare("INSERT INTO partition_slugs VALUES(?,?,?)").bind(gen,slug,p.summary.id).run();}
 }
 await db.prepare("INSERT INTO partition_mode VALUES(1,?)").bind(gen).run();
 assert.equal(await activeGeneration(db),gen);
 assert.deepEqual((await readPartition(db,gen)).data,source);
 const directory=await readPartition(db,gen,{summaryOnly:true});assert.equal(directory.data.stores[0].products,undefined);
 // Damaged tenant mappings must never load another tenant's store data.
 for(const sql of [
  "UPDATE partition_slugs SET store_id=2 WHERE slug='old-alpha'",
  "UPDATE partition_directory SET summary=json_set(summary,'$.id',2) WHERE store_id=1",
  "UPDATE partition_chunks SET content=json_set(content,'$.id',2) WHERE scope='store:1'",
  "UPDATE partition_chunks SET content=json_set(content,'$.slugAliases',json('[]')) WHERE scope='store:1'"
 ]){
  db.db.exec(sql);
  await assert.rejects(()=>readPartition(db,gen,{slug:"old-alpha"}),{status:503});
  db.db.exec("UPDATE partition_slugs SET store_id=1 WHERE slug='old-alpha'");
  const part=partitionParts(source,split)[1];
  db.db.prepare("UPDATE partition_directory SET summary=? WHERE store_id=1").run(JSON.stringify(part.summary));
  db.db.prepare("UPDATE partition_chunks SET content=? WHERE scope='store:1'").run(part.chunks[0]);
 }
 const limited=await readPartition(db,gen,{id:1});
 await assert.rejects(()=>writePartition(db,{...limited,scoped:true},limited.data,split,
  Array(40).fill(db.prepare("DELETE FROM partition_directory"))),{status:413});
 assert.equal((await readPartition(db,gen)).revision,limited.revision);
 assert.deepEqual((await readPartition(db,gen)).data,source);
 const a=await readPartition(db,gen,{slug:"old-alpha"});a.scoped=true;
 assert.deepEqual(a.loadedIds,[1]);assert.equal(a.data.stores[1].products,undefined);
 const stale=await readPartition(db,gen,{id:1});stale.scoped=true;
 const {manageWebhooks,captureWebhookState,webhookOutboxStatements}=await import("./webhookManagement.mjs");
 const hookEnv={DB:db,WEBHOOK_SIGNING_SECRET:"partition-test-webhook-master-secret-1234567890",WEBHOOK_ALLOWED_ORIGINS:"https://receiver.example.com"};
 const hook={operation:"create",confirm:true,name:"Stock",url:"https://receiver.example.com/hook",enabled:true,topics:["inventory.updated"]};
 await manageWebhooks(hookEnv,a.data.stores[0],"POST",hook);await manageWebhooks(hookEnv,source.stores[1],"POST",hook);
 const captured=await captureWebhookState(db,a.data,a.loadedIds),staleCaptured=await captureWebhookState(db,stale.data,stale.loadedIds);
 a.data.stores[0].products[0].stock--;a.data.nextOrder++;
 await writePartition(db,a,a.data,split,webhookOutboxStatements(db,captured,a.data));
 stale.data.stores[0].products[0].stock=0;
 await assert.rejects(()=>writePartition(db,stale,stale.data,split,webhookOutboxStatements(db,staleCaptured,stale.data)),e=>e.status===409);
 assert.equal((await manageWebhooks(hookEnv,a.data.stores[0],"GET")).deliveries.length,1);
 assert.equal((await manageWebhooks(hookEnv,source.stores[1],"GET")).deliveries.length,0);
 const after=await readPartition(db,gen);assert.equal(after.data.stores[0].products[0].stock,1);assert.equal(after.data.stores[1].products[0].stock,7);assert.equal(after.data.nextOrder,2);
 await assert.rejects(()=>db.prepare("DELETE FROM workspace_chunks").run(),/partition_active/);
 assert.equal(db.db.prepare("SELECT content FROM workspace_chunks").get().content,"{}");
 // Reproduce the old all-tenant write limit on an isolated database; verify
 // registration can grow beyond it without modifying other store records.
 for(let id=3;id<=22;id++){
  const snap=await readPartition(db,gen,{summaryOnly:true});
  const ids=snap.data.stores.map(s=>s.id);
  snap.data.stores.push({id,slug:"qa-store-"+id,email:"qa-"+id+"@example.com",status:"Active",products:[{id,stock:id}],orders:[]});
  snap.data.nextStore=id+1;
  await appendPartitionStore(db,snap,snap.data,split,ids);
 }
 const many=await readPartition(db,gen);
 assert.equal(many.data.stores.length,22);
 await assert.rejects(()=>writePartition(db,many,many.data,split),e=>e.status===413);
 const beforeRows=db.db.prepare("SELECT scope,chunk_no,content FROM partition_chunks WHERE scope LIKE 'store:%' ORDER BY scope,chunk_no").all();
 const next=await readPartition(db,gen,{summaryOnly:true}),old=await readPartition(db,gen,{summaryOnly:true});
 const ids=next.data.stores.map(s=>s.id);
 next.data.stores.push({id:23,slug:"new-merchant",email:"new@example.com",status:"Active",products:[],orders:[]});next.data.nextStore=24;
 await appendPartitionStore(db,next,next.data,split,ids);
 old.data.stores.push({id:23,slug:"competing-merchant",email:"other@example.com",status:"Active",products:[],orders:[]});old.data.nextStore=24;
 await assert.rejects(()=>appendPartitionStore(db,old,old.data,split,ids),e=>e.status===409);
 const saved=await readPartition(db,gen);
 assert.equal(saved.data.nextStore,24);assert.equal(saved.data.stores.length,23);
 assert.equal(saved.data.stores.find(s=>s.id===23).slug,"new-merchant");
 assert.deepEqual(db.db.prepare("SELECT scope,chunk_no,content FROM partition_chunks WHERE scope LIKE 'store:%' AND scope!='store:23' ORDER BY scope,chunk_no").all(),beforeRows);
 assert.equal(db.db.prepare("SELECT COUNT(*) AS n FROM partition_slugs WHERE slug='competing-merchant'").get().n,0);
 console.log("Partitioned registration append: 23 stores, old full rewrite 413, scoped append succeeds, stale revision rejected, existing tenant chunks unchanged.");
}

{
 const {saveMedia,serveMedia,parseImage}=await import("./media-storage.mjs");
 const db=new TestD1();
 const image="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jJ3sAAAAASUVORK5CYII=";
 assert.throws(()=>parseImage("data:image/png;base64,AAAA"));
 const a=await saveMedia(db,image,"https://storeengine-dev-web.pages.dev");
 assert.deepEqual(await saveMedia(db,image,"https://storeengine-dev-web.pages.dev"),a);
 const response=await serveMedia(db,a.url.split("/").at(-1));
 assert.equal(response.status,200);assert.equal(response.headers.get("Content-Type"),"image/png");assert.deepEqual(new Uint8Array(await response.arrayBuffer()),parseImage(image).bytes);
 assert.equal((await serveMedia(db,"missing")).status,404);
}

{
 const {parseWranglerResults}=await import("./wrangler-json.mjs");
 const result=[{success:true,results:[{content:"hello ] [ \" world"}]}];
 assert.deepEqual(parseWranglerResults(JSON.stringify(result)),result);
 assert.deepEqual(parseWranglerResults("├ Checking if file needs uploading\n│ Upload complete\n"+JSON.stringify(result,null,2)+"\n└ Done"),result);
 assert.throws(()=>parseWranglerResults("├ Checking if file needs uploading"));
 assert.throws(()=>parseWranglerResults('[{"success":false}]'));
 assert.throws(()=>parseWranglerResults('[{"success":true}]\n[{"success":true}]'));
}

{
 const {readDesign,designGroups}=await import("../frontend/src/storeDesign.js");
 const d=readDesign();
 assert.equal(d.cardVariantMode,"select");
 assert.equal(d.cardActionStyle,"glass");
 const keys=["Meta","Name","Unit","Description","Promo","Variant","Buy","Share"];
 assert.equal(new Set(keys.map(k=>d["card"+k+"Position"])).size,8);
 const saved=readDesign(JSON.stringify({...d,cardVariantMode:"buttons",cardNameAlign:"center",cardSharePosition:"slot1",cardMetaPosition:"slot8",cardActionWidth:"stack"}));
 assert.equal(saved.cardVariantMode,"buttons");assert.equal(saved.cardNameAlign,"center");assert.equal(saved.cardSharePosition,"slot1");assert.equal(saved.cardMetaPosition,"slot8");assert.equal(saved.cardActionWidth,"stack");
 assert.equal(readDesign('{"cardVariantMode":"invalid"}').cardVariantMode,"select");
 assert.ok(designGroups.card);
}


{
 const {contentGroups,contentTarget,isCheckoutTarget,checkoutTarget,checkoutPages}=await import("../frontend/src/designNavigation.js");
 const {studioTargets}=await import("../frontend/src/universalDesign.js");
 const {designGroups}=await import("../frontend/src/storeDesign.js");
 for(const id of Object.keys(studioTargets)){
  const owners=Object.keys(contentGroups).filter(k=>contentTarget(id,k));
  if(isCheckoutTarget(id))assert.equal(checkoutPages.filter(([p])=>checkoutTarget(id,p)).length,1,"Checkout target must remain reachable: "+id);
  else assert.ok(owners.length<=1,"Content target must have one owner: "+id);
 }
 for(const k of Object.keys(designGroups))assert.equal(Object.values(contentGroups).flat().filter(v=>v===k).length,1,"Legacy design group must remain reachable: "+k);
}

{
 const {readDesign}=await import("../frontend/src/storeDesign.js");
 assert.equal(readDesign().catalogLazyLoading,"off");
 for(const mode of ["select","checkbox","buttons","detail"])assert.equal(readDesign(JSON.stringify({cardVariantMode:mode})).cardVariantMode,mode);
 assert.equal(readDesign(JSON.stringify({cardVariantMode:"invalid"})).cardVariantMode,"select");

 assert.equal(readDesign().catalogInitialCount,"n12");
 assert.equal(readDesign(JSON.stringify({catalogLazyLoading:"on",catalogInitialCount:"n20"})).catalogInitialCount,"n20");
 assert.equal(readDesign(JSON.stringify({catalogLazyLoading:"on",catalogInitialCount:"invalid"})).catalogInitialCount,"n12");
}

// QA-01-A exact environment policy, expiry and quota boundaries in isolated DB.
// No external identity creation, production requests or live quota consumption.
{
 const prior={...env}, priorUid=globalThis.__testAuthUid;
 const makeToken=(uid,exp)=>{const enc=x=>Buffer.from(JSON.stringify(x)).toString("base64url");return [enc({alg:"RS256"}),enc({aud:env.FIREBASE_PROJECT_ID,iss:"https://securetoken.google.com/"+env.FIREBASE_PROJECT_ID,exp,sub:uid,firebase:{sign_in_provider:"password"}}),"test-signature".repeat(12)].join(".");};
 try{
  for(const [label,origin,project,required] of [["DEV","https://storeengine-dev-web.pages.dev","buildzy-dev",false],["QA","https://storeengine-qa-web.pages.dev","buildzy-qa",false],["PROD-policy","https://qa-policy.example.com","buildzy-policy-test",true]]){
   const db=new TestD1();db.db.exec(await readFile(new URL("./schema.sql",import.meta.url),"utf8"));
   Object.assign(env,{DB:db,PAGES_ORIGIN:origin,FIREBASE_PROJECT_ID:project,FIREBASE_REQUIRE_EMAIL_VERIFICATION:String(required)});
   const data=structuredClone(initial);data.origin=origin;data.stores=[];data.nextStore=1;
   const boot=await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap",{method:"POST",headers:secretHeaders,body:JSON.stringify(data)}),env);assert.equal(boot.status,200,label+" bootstrap");
   const uid="qa01a-policy-"+label,email="policy-"+label.toLowerCase()+"@example.com";users.set(uid,{email,emailVerified:false});
   const body={email,name:"QA Policy Store",adminName:"QA Admin",slug:"qa-policy-"+label.toLowerCase(),businessCountry:"PK",firebaseIdToken:firebaseToken(uid)};
   const signup=await withUser(uid,()=>api("/auth/signup","POST",body,undefined,origin));assert.equal(signup.code,200,label+" signup");assert.equal(signup.data.verificationRequired,required);assert.equal(signup.data.approvalRequired,false);assert.equal(signup.data.planSelectionRequired,true);
   const login=await withUser(uid,()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken(uid)},undefined,origin));assert.equal(login.code,required?403:200,label+" unverified login");
   if(required){users.get(uid).emailVerified=true;const verified=await withUser(uid,()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken(uid)},undefined,origin));assert.equal(verified.code,200,label+" verified login");}
   const now=Math.floor(Date.now()/1000);const oldNow=Date.now;Date.now=()=>now*1000;try{for(const [delta,expected] of [[1,200],[0,401],[-1,401]]){const result=await withUser(uid,()=>api("/auth/admin/login","POST",{firebaseIdToken:makeToken(uid,now+delta)},undefined,origin));assert.equal(result.code,expected,label+" expiry delta "+delta);}}finally{Date.now=oldNow;}
   // Set only local seeded rate-limit counters; exercise exactly limit-1, limit and limit+1.
   await db.prepare("INSERT INTO rate_limits(key,count,window_end) VALUES('signup',10,?) ON CONFLICT(key) DO UPDATE SET count=10,window_end=excluded.window_end").bind(Date.now()+60000).run();
   for(const [count,expected] of [[11,401],[12,401],[13,429]]){const response=await api("/auth/signup","POST",{firebaseIdToken:"invalid"},undefined,origin);assert.equal(response.code,expected,label+" quota "+count);}
   const stored=await withUser(uid,()=>api("/auth/admin/login","POST",{firebaseIdToken:firebaseToken(uid)},undefined,origin));assert.equal(stored.code,200,label+" valid retry");const settings=await api("/admin/settings","GET",undefined,stored.data.token,origin);assert.equal(settings.code,200);assert.equal(settings.data.brand.slug,body.slug);assert.equal(settings.data.planSelectionRequired,true);assert.equal((await api("/stores/"+body.slug,"GET",undefined,undefined,origin)).code,404);
   console.log("QA01A_POLICY_BOUNDARY "+label+" passed: policy, expiry before/at/after, signup quota 11/12/13, persisted pre-plan gate");
  }
 }finally{Object.assign(env,prior);globalThis.__testAuthUid=priorUid;}
}


// QA-01-B Worker route integration against a fresh in-memory database.
// Firebase lookup is simulated by the existing isolated test harness. Never
// use real Executive credentials or modify live authentication settings.
{
 const prior={...env},priorUid=globalThis.__testAuthUid,oldNow=Date.now;
 const db=new TestD1(),origin="https://storeengine-dev-web.pages.dev";
 db.db.exec(await readFile(new URL("./schema.sql",import.meta.url),"utf8"));
 const {totp}=await import("./portalSecurity.mjs");
 const decode=s=>{let a=0,n=0,out=[];for(const c of s){a=(a<<5)|"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c);n+=5;if(n>=8){n-=8;out.push((a>>n)&255);}}return Uint8Array.from(out);};
 const mark=(ids,detail)=>console.log("QA01B_WORKER "+JSON.stringify({ids,status:"Passed",scope:"isolated Worker routes; simulated Firebase lookup",detail}));
 try{
  Object.assign(env,{DB:db,PAGES_ORIGIN:origin,FIREBASE_PROJECT_ID:"buildzy-dev",FIREBASE_REQUIRE_EMAIL_VERIFICATION:"false",PORTAL_MFA_ENCRYPTION_SECRET:"test-only-encryption-secret-32-characters",PORTAL_AUDIT_SIGNING_SECRET:"test-only-audit-signing-secret-32-characters"});
  const data=structuredClone(initial);data.origin=origin;data.executives=[];
  const boot=await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap",{method:"POST",headers:secretHeaders,body:JSON.stringify(data)}),env);assert.equal(boot.status,200);
  const req=(path,method="GET",body,token)=>api(path,method,body,token,origin);
  const uid="exec-1",delegate="qa01b-delegate",unauthorized="qa01b-google-unapproved";
  users.set(delegate,{email:"qa01b-delegate@example.com",emailVerified:true});
  users.set(unauthorized,{email:"qa01b-google-unapproved@example.com",emailVerified:true,provider:"google.com"});
  const login=(id,token=firebaseToken(id))=>withUser(id,()=>req("/auth/owner/login","POST",{firebaseIdToken:token}));
  let owner=await login(uid);assert.equal(owner.code,200);assert.ok(owner.data.token);const primary=owner.data.token;
  assert.equal((await req("/owner/access","GET",undefined,primary)).data.primary,true);
  const denied=await login(unauthorized);assert.equal(denied.code,401);assert.equal(denied.data.token,undefined);
  const wrong=await req("/auth/owner/login","POST",{firebaseIdToken:"invalid"});assert.equal(wrong.code,401);assert.equal(wrong.data.token,undefined);
  const missing=await req("/auth/owner/login","POST",{});assert.equal(missing.code,401);
  assert.equal((await req("/owner/access")).code,401);
  assert.equal((await req("/owner/access","GET",undefined,"invalid-session")).code,401);
  const create=await withUser(delegate,()=>req("/owner/executives","POST",{email:users.get(delegate).email,firebaseIdToken:firebaseToken(delegate)},primary));assert.equal(create.code,200);
  const auth=await login(delegate);assert.equal(auth.code,200);assert.ok(auth.data.token);
  assert.equal((await req("/owner/access","GET",undefined,auth.data.token)).data.primary,false);
  assert.equal((await req("/owner/security-policy","GET",undefined,auth.data.token)).code,403);
  assert.equal((await req("/owner/stores/1","DELETE",{},auth.data.token)).code,403);
  const before=await req("/owner/stores","GET",undefined,primary);assert.equal(before.code,200);
  const merchant=await withUser("merchant-1",()=>req("/auth/admin/login","POST",{firebaseIdToken:firebaseToken("merchant-1")}));assert.equal(merchant.code,200);assert.ok(merchant.data.token);
  assert.ok([401,403].includes((await req("/owner/stores","GET",undefined,merchant.data.token)).code));
  const after=await req("/owner/stores","GET",undefined,primary);assert.equal(after.code,200);
  assert.deepEqual(after.data.map(s=>[s.id,s.slug,s.status]),before.data.map(s=>[s.id,s.slug,s.status]));
  mark(["A02","C02","X02"],"Authorized primary and delegated sessions; unauthorized Google-provider fixture and invalid/missing identities denied; primary-only deletion/policy denied; merchant denied owner directory; existing store identifiers/status unchanged.");
  // Independent provider/session fixtures; all mutations confined to in-memory D1.
  const originalUser=users.get(uid);
  try{
   users.set(uid,{...originalUser,provider:"google.com"});
   const googleSession=await login(uid);assert.equal(googleSession.code,200);assert.ok(googleSession.data.token);
   users.set(uid,{...originalUser,provider:"password"});
   const passwordSession=await login(uid);assert.equal(passwordSession.code,200);assert.ok(passwordSession.data.token);
   assert.notEqual(googleSession.data.token,passwordSession.data.token);
   const tokens=[googleSession.data.token,passwordSession.data.token,primary];
   const views=await Promise.all(tokens.map(t=>req("/owner/stores","GET",undefined,t)));
   for(const view of views){assert.equal(view.code,200);assert.deepEqual(view.data.map(s=>[s.id,s.slug,s.status]),before.data.map(s=>[s.id,s.slug,s.status]));}
   mark(["T01","X01"],"Authorized Google-provider and password-provider simulated Firebase identities create distinct sessions; concurrent protected reads return identical persisted fixture state.");
   const logout=await req("/auth/owner/logout","POST",undefined,googleSession.data.token);assert.equal(logout.code,204);
   const states=await Promise.all(tokens.map(t=>req("/owner/access","GET",undefined,t)));
   assert.deepEqual(states.map(x=>x.code),[401,200,200]);
   const persisted=await req("/owner/stores","GET",undefined,passwordSession.data.token);assert.equal(persisted.code,200);assert.deepEqual(persisted.data.map(s=>[s.id,s.slug,s.status]),before.data.map(s=>[s.id,s.slug,s.status]));
   mark(["X04"],"Concurrent distinct sessions; logout invalidates only the selected session, stale token denied, other sessions and persisted fixture state unaffected.");
  }finally{users.set(uid,originalUser);}
  const suspended=await req("/owner/executive-status","PUT",{email:users.get(delegate).email,status:"Suspended",confirm:true},primary);assert.equal(suspended.code,200);
  assert.equal((await req("/owner/access","GET",undefined,auth.data.token)).code,401);
  const revoked=await login(delegate);assert.equal(revoked.code,401);assert.equal(revoked.data.token,undefined);
  mark(["A07"],"Suspended Executive denied fresh login and prior session; primary session still valid.");
  // Exercise the actual MFA API, not just verifyChallenge helpers.
  const now=Math.floor(oldNow()/30000)*30000+5000;Date.now=()=>now;
  const setup=await req("/owner/security","POST",{action:"begin"},primary);assert.equal(setup.code,200);assert.ok(setup.data.secret);
  const secret=decode(setup.data.secret),step=Math.floor(now/30000),code=await totp(secret,step);
  const enabled=await req("/owner/security","POST",{action:"enable",revision:setup.data.revision,code},primary);assert.equal(enabled.code,200);assert.equal(enabled.data.recoveryCodes.length,10);
  assert.equal((await req("/owner/access","GET",undefined,primary)).code,401);
  const challenge=await login(uid);assert.equal(challenge.code,200);assert.equal(challenge.data.mfaRequired,true);assert.equal(challenge.data.token,undefined);
  const mfa=(challenge,code)=>req("/auth/owner/mfa","POST",{challenge,code});
  const invalid=await mfa(challenge.data.challenge,"invalid");assert.equal(invalid.code,401);assert.equal(invalid.data.token,undefined);
  const good=await mfa(challenge.data.challenge,await totp(secret,step+1));assert.equal(good.code,200);assert.ok(good.data.token);
  assert.equal((await req("/owner/access","GET",undefined,good.data.token)).code,200);
  const replay=await mfa(challenge.data.challenge,await totp(secret,step+1));assert.equal(replay.code,401);assert.equal(replay.data.token,undefined);
  const stale=await login(uid);assert.equal(stale.data.mfaRequired,true);
  await db.prepare("UPDATE portal_mfa_challenge SET expires_at=?").bind(now).run();
  const expired=await mfa(stale.data.challenge,enabled.data.recoveryCodes[0]);assert.equal(expired.code,401);assert.equal(expired.data.token,undefined);
  mark(["A08","A09","A10","A11"],"Actual Worker routes: MFA enable revokes prior session; login returns challenge only; invalid denied; valid TOTP yields authorized session; reused and expired challenges denied.");
  const lock=await login(uid);assert.equal(lock.data.mfaRequired,true);
  for(let i=0;i<5;i++)assert.equal((await mfa(lock.data.challenge,"invalid")).code,401);
  assert.equal((await mfa(lock.data.challenge,enabled.data.recoveryCodes[0])).code,401);
  const one=await login(uid),two=await login(uid);
  const racing=await Promise.all([mfa(one.data.challenge,enabled.data.recoveryCodes[0]),mfa(two.data.challenge,enabled.data.recoveryCodes[0])]);assert.equal(racing.filter(x=>x.code===200).length,1);assert.equal(racing.filter(x=>x.code===401).length,1);
  const fresh=await login(uid);const recovered=await mfa(fresh.data.challenge,enabled.data.recoveryCodes[1]);assert.equal(recovered.code,200);assert.equal((await req("/owner/access","GET",undefined,recovered.data.token)).code,200);
  mark(["T02","X04"],"Five invalid attempts lock challenge; fresh challenge recovers; concurrent recovery code yields one session only, other denied. This is challenge lock, not a Firebase account lock.");
  // Boundary fixtures are seeded locally to avoid exhausting real shared rate limits.
  Date.now=oldNow;
  const epoch=Math.floor(oldNow()/1000);Date.now=()=>epoch*1000;
  const makeToken=exp=>{const enc=x=>Buffer.from(JSON.stringify(x)).toString("base64url");return [enc({alg:"RS256"}),enc({aud:env.FIREBASE_PROJECT_ID,iss:"https://securetoken.google.com/"+env.FIREBASE_PROJECT_ID,exp,sub:uid,firebase:{sign_in_provider:"password"}}),"test-signature".repeat(12)].join(".");};
  await db.prepare("DELETE FROM rate_limits WHERE key='executive-login'").run();
  for(const [delta,status] of [[1,200],[0,401],[-1,401]])assert.equal((await login(uid,makeToken(epoch+delta))).code,status);
  await db.prepare("INSERT INTO rate_limits(key,count,window_end) VALUES('executive-login',18,?) ON CONFLICT(key) DO UPDATE SET count=18,window_end=excluded.window_end").bind(Date.now()+60000).run();
  for(const [count,status] of [[19,401],[20,401],[21,429]])assert.equal((await req("/auth/owner/login","POST",{firebaseIdToken:"invalid"})).code,status,"Executive quota "+count);
  await db.prepare("DELETE FROM rate_limits WHERE key='executive-login'").run();const retry=await login(uid);assert.equal(retry.code,200);assert.equal(retry.data.mfaRequired,true);
  mark(["X03"],"Firebase token expiry before/at/after; Executive login quota 19/20/21; valid retry reaches MFA. No live provider quota consumption.");
 }finally{Date.now=oldNow;Object.assign(env,prior);globalThis.__testAuthUid=priorUid;}
}
