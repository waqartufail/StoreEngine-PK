import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFile,mkdir,writeFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {chromium} from "playwright-core";
import worker from "../../cloudflare/worker.mjs";
import {seed,hash,store} from "../../checkout-service/engine.mjs";
const project="session-fixture",key="fixture";
class Stmt{constructor(db,sql,args=[]){this.db=db;this.sql=sql;this.args=args;}bind(...args){return new Stmt(this.db,this.sql,args);}async first(){return this.db.prepare(this.sql).get(...this.args)??null;}async all(){return {results:this.db.prepare(this.sql).all(...this.args)};}async run(){return {meta:this.db.prepare(this.sql).run(...this.args)};}}
class D1{constructor(){this.db=new DatabaseSync(":memory:");}prepare(sql){return new Stmt(this.db,sql);}async batch(stmts){this.db.exec("BEGIN IMMEDIATE");try{const out=stmts.map(s=>/^\s*SELECT\b/i.test(s.sql)?{results:s.db.prepare(s.sql).all(...s.args)}:{meta:s.db.prepare(s.sql).run(...s.args),results:[]});this.db.exec("COMMIT");return out;}catch(e){this.db.exec("ROLLBACK");throw e;}}}
const db=new D1(),origin="https://storeengine-dev-web.pages.dev",workerHost="https://storeengine-api.test",realFetch=globalThis.fetch;
const env={DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"fixture-only",FIREBASE_PROJECT_ID:project,FIREBASE_API_KEY:key,CUSTOM_DOMAIN_API_HOST:"storeengine-api.test",PORTAL_MFA_ENCRYPTION_SECRET:"fixture-only-32-character-secret",PORTAL_AUDIT_SIGNING_SECRET:"fixture-only-audit-secret-32-chars"};
async function workerCall(path,method="GET",body,token){const headers={Origin:origin,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})};const res=await worker.fetch(new Request(workerHost+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);return {status:res.status,data:res.status===204?null:await res.json()};}

const emails={owner:"session-owner@example.test",a:"session-a@example.test",b:"session-b@example.test",delegate:"session-delegate@example.test"};
const jwt=(id,expiry=Math.floor(Date.now()/1000)+3600)=>[Buffer.from(JSON.stringify({alg:"RS256"})).toString("base64url"),Buffer.from(JSON.stringify({aud:project,iss:"https://securetoken.google.com/"+project,exp:expiry,sub:id,firebase:{sign_in_provider:"password"}})).toString("base64url"),"fixture-signature".repeat(10)].join(".");
globalThis.fetch=async(url,opts)=>{if(String(url).includes("identitytoolkit.googleapis.com")){const id=JSON.parse(Buffer.from(JSON.parse(opts.body).idToken.split(".")[1],"base64url")).sub;return emails[id]?Response.json({users:[{localId:id,email:emails[id],emailVerified:true}]}):Response.json({error:{message:"INVALID_ID_TOKEN"}},{status:401});}return realFetch(url,opts);};
let failed=false,browser;
function report(ids,status,detail){console.log("QA01D_RESULT "+JSON.stringify({ids,status,detail}));if(status==="Failed")failed=true;}
async function test(ids,fn){try{const d=await fn();report(ids,d?.status||"Passed",d?.detail||d);}catch(e){report(ids,"Failed",String(e.message).replace(/\s+/g," ").slice(0,350));}}
async function login(id){const q=await workerCall("/api/auth/"+(["owner","delegate"].includes(id)?"owner":"admin")+"/login","POST",{firebaseIdToken:jwt(id)});assert.equal(q.status,200,"Login "+id+" HTTP "+q.status+" "+String(q.data?.message||""));assert.ok(q.data.token);return q.data.token;}
const ownerAccess=t=>workerCall("/api/owner/access","GET",undefined,t);
const adminSettings=t=>workerCall("/api/admin/settings","GET",undefined,t);
const logout=(role,t)=>workerCall("/api/auth/"+role+"/logout","POST",undefined,t);
async function digest(t){return Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t))).toString("hex");}
try{
 db.db.exec(await readFile(new URL("../../cloudflare/schema.sql",import.meta.url),"utf8"));
 const shops=[];for(const [i,id] of [[1,"a"],[2,"b"]]){const s=store(i,"Session fixture "+id,"Fixture",emails[id],await hash("fixture-password"),"session-"+id);s.status="Active";s.plan="Lifetime";shops.push(s);}
 const data={...seed(),origin,executives:[{email:emails.owner,status:"Active",permissions:["stores.lifecycle","activity.read"]}],executive:{email:"unused@example.invalid",identity:await hash("fixture-password")},stores:shops,nextStore:3};
 assert.equal((await workerCall("/internal/bootstrap","POST",data,"fixture-only")).status,200);
 assert.equal((await workerCall("/health")).data.initialized,true);
 const primary=await login("owner"),a=await login("a"),b=await login("b");
 await test(["A01"],async()=>{for(const [role,id,access] of [["owner","owner",ownerAccess],["admin","a",adminSettings]]){const t=await login(id);assert.equal((await access(t)).status,200);assert.equal((await logout(role,t)).status,204);assert.equal((await access(t)).status,401);assert.equal((await logout(role,t)).status,204);assert.equal((await access(t)).status,401);}return "Real Worker owner/admin logout and repeated logout deny old token.";});
 await test(["A03","X03"],async()=>{for(const [id,access] of [["owner",ownerAccess],["a",adminSettings]]){const t=await login(id),h=await digest(t);db.db.prepare("UPDATE auth_sessions SET expires_at=? WHERE token_hash=?").run(Date.now()+60000,h);assert.equal((await access(t)).status,200);db.db.prepare("UPDATE auth_sessions SET expires_at=? WHERE token_hash=?").run(Date.now()-1,h);assert.equal((await access(t)).status,401);}return "Actual session records immediately before/after expired range; owner and admin protected routes deny expired token. Exact equality boundary not fixed-clock tested.";});
 await test(["A04","X02"],async()=>{for(const access of [ownerAccess,adminSettings])for(const t of [undefined,"","invalid","a".repeat(63),"a".repeat(64),"a".repeat(65)])assert.equal((await access(t)).status,401);return "Actual protected routes reject missing, malformed, unknown and adjacent token lengths.";});
 await test(["A05","C02","T02"],async()=>{assert.equal((await ownerAccess(a)).status,401);assert.equal((await adminSettings(primary)).status,401);const as=await adminSettings(a),bs=await adminSettings(b);assert.equal(as.status,200);assert.equal(bs.status,200);assert.equal(as.data.brand.slug,"session-a");assert.equal(bs.data.brand.slug,"session-b");const denied=await workerCall("/api/owner/stores","GET",undefined,a);assert.equal(denied.status,401);return "Actual owner/admin cross-role denials and independent tenant settings return own tenant only; direct protected URL browser check separate.";});

 await test(["X01","X04"],async()=>{const t1=await login("a"),t2=await login("a");const before=await Promise.all([adminSettings(t1),adminSettings(t2),adminSettings(b)]);assert.ok(before.every(x=>x.status===200));assert.deepEqual(before.map(x=>x.data.brand.slug),["session-a","session-a","session-b"]);const results=await Promise.all([logout("admin",t1),logout("admin",t1)]);assert.ok(results.every(x=>x.status===204));const after=await Promise.all([adminSettings(t1),adminSettings(t2),adminSettings(b)]);assert.deepEqual(after.map(x=>x.status),[401,200,200]);assert.equal(after[1].data.brand.slug,"session-a");assert.equal(after[2].data.brand.slug,"session-b");return "Concurrent actual logout/replay and protected requests: selected session invalidated, sibling sessions and independent tenant persisted.";});
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 const base=origin;
 const rows=Array.from({length:8},(_,i)=>({id:i+1,name:i===0?"Long QA store name "+"Sample ".repeat(12):"QA Store "+(i+1),adminName:"QA Fixture",email:"qa-fixture-"+i+"@example.com",slug:"qa-fixture-"+i,status:"Active",plan:"Launch",businessCountry:"PK",expiresAt:"2030-01-01T00:00:00Z",adminOnline:false,staff:[]}));
 const open=async({token,hasTouch=true,page}={})=>{const p=page||await browser.newPage({viewport:{width:1280,height:900},hasTouch});let populated=true, fault="", hits=0,errors=[],release=()=>{};p.on("pageerror",e=>errors.push(e.name));
 await p.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin!=="https://storeengine-dev-web.pages.dev"||u.pathname.includes("..")||u.pathname.startsWith("/api/"))return route.abort();return route.fulfill({path:process.cwd()+"/github-pages"+u.pathname}).catch(()=>route.abort());});await p.route("**/api/**",async route=>{const req=route.request(),path=new URL(req.url()).pathname,method=req.method(),headers=req.headers(),t=(headers.authorization||"").replace(/^Bearer /,"");
 if(path==="/api/connection-health")return route.fulfill({json:{status:"ok",environment:"dev",initialized:true}});
 if(path==="/api/auth/owner/google")return route.fulfill({json:{clientId:"",firebaseApiKey:"",authOrigin:base}});
 if(path==="/api/auth/owner/logout"){hits++;if(fault==="offline")return route.abort("internetdisconnected");if(fault==="503")return route.fulfill({status:503,json:{message:"QA simulated logout unavailable"}});if(fault==="timeout")return route.abort("timedout");if(fault==="elapsed"){await new Promise(resolve=>release=resolve);return route.abort("timedout").catch(()=>{});}const result=await logout("owner",t);return route.fulfill({status:result.status,body:""});}
 if(path.startsWith("/api/owner/")){const auth=await ownerAccess(t);if(auth.status!==200)return route.fulfill({status:auth.status,json:auth.data});if(method!=="GET")return route.fulfill({status:403,json:{message:"Read-only fixture"}});const data={"/api/owner/stores":populated?rows:[],"/api/owner/access":auth.data,"/api/owner/presence":{executives:[],admins:[],staff:[],customers:[]},"/api/owner/profile":{name:"QA Fixture",email:emails.owner},"/api/owner/plans":[],"/api/owner/fees":[{name:"Launch",fee:15000}]};return route.fulfill({json:data[path]??{}});}
 if(path.startsWith("/api/admin/"))return route.fulfill({status:401,json:{message:"Admin login required."}});
 return route.fulfill({status:403,json:{message:"Fixture prevents live API access"}});});
 if(token)await p.addInitScript(t=>{if(!sessionStorage.getItem("qa01d.seeded")){sessionStorage.setItem("qa01d.seeded","1");sessionStorage.setItem("storeengine.session./.https://storeengine-api-dev.samar4250.workers.dev.owner",t);}},token);
 p.setDefaultTimeout(8000);await p.goto(base+"/executive.html");return {p,errors,hits:()=>hits,populated:v=>populated=v,fault:v=>fault=v,release:()=>release()};};
 const heading=p=>p.getByRole("heading",{name:"Registered stores (8)",exact:true}),loginHeading=p=>p.getByRole("heading",{name:"Executive sign in",exact:true}),out=p=>p.getByRole("link",{name:"Sign out",exact:true});
 const noToken=p=>p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith("storeengine.session.")&&k.endsWith(".owner")).length===0);
 await test(["EXE-R017-T01","EXE-R017-X01","EXE-R017-X04","EXE-R017-X05"],async()=>{
 const token=await login("owner"),{p}=await open({token});
 await heading(p).waitFor();const theme=p.getByRole("button",{name:/^Theme:/});
 const get=()=>p.locator(".executiveShell").getAttribute("data-executive-theme");const before=await get();
 await p.context().setOffline(true);await theme.click();const group=p.getByRole("group",{name:"Choose theme"});
 const count=await group.getByRole("button").count();assert.ok(count>1);
 await group.locator('button[aria-pressed="false"]').first().click();await p.waitForTimeout(250);
 const chosen=await get();assert.notEqual(chosen,before);await p.context().setOffline(false);
 await p.reload();await heading(p).waitFor();assert.equal(await get(),chosen);
 await theme.click();await group.locator('button[aria-pressed="false"]').last().click();await p.waitForTimeout(250);
 const end=await get();assert.notEqual(end,chosen);await p.reload();await heading(p).waitFor();assert.equal(await get(),end);await p.close();
 return "Offline choice and second choice each persisted after reload. "+count+" options.";
 });
await test(["R017 X01 X04 C02 X02 X03"],async()=>{
 const token=await login("owner"),context=await browser.newContext({hasTouch:true}),{p}=await open({token,page:await context.newPage()});await heading(p).waitFor();
 const theme=q=>q.locator(".executiveShell").getAttribute("data-executive-theme");
 const key="storeengine.executive.theme:/";
 const fallback=await theme(p);assert.equal(fallback,"glacier");
 for(const value of ["","?","x".repeat(8192),"not-a-theme"]){
 await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,value]);await p.reload();await heading(p).waitFor();assert.equal(await theme(p),fallback)}
 const select=async(q,index)=>{await q.getByRole("button",{name:/^Theme:/}).click();const choices=q.getByRole("group",{name:"Choose theme"}).getByRole("button");assert.equal(await choices.count(),25);await choices.nth(index).tap();await q.waitForTimeout(150);return theme(q)};
 const first=await select(p,0),last=await select(p,24);assert.notEqual(first,last);assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),last);
 const q=await p.context().newPage();await open({token,page:q});await heading(q).waitFor();assert.equal(await theme(q),last);
 const next=await select(q,2);await p.reload();await heading(p).waitFor();assert.equal(await theme(p),next);
 await Promise.all([select(p,3),select(q,4)]);await p.reload();await q.reload();await heading(p).waitFor();await heading(q).waitFor();assert.equal(await theme(p),await theme(q));
 const fresh=await browser.newContext({storageState:await p.context().storageState()});const z=await fresh.newPage();await open({token,page:z});await heading(z).waitFor();assert.equal(await theme(z),await theme(p));
 const {p:other}=await open({token:await login("owner")});await heading(other).waitFor();assert.equal(await theme(other),fallback);const {p:anon}=await open();await loginHeading(anon).waitFor();assert.equal(await noToken(anon),true);assert.equal(await anon.locator(".executiveShell").count(),0);
 await context.close();await fresh.close();await other.close();await anon.close();return "Invalid values fall back, 25 choices, two-tab edits converge on reload, new session with persisted settings, separate context and signed-out denial."
});
}catch(e){report(["SETUP"],"Failed",String(e.message).replace(/\s+/g," ").slice(0,350));}
finally{await browser?.close();globalThis.fetch=realFetch;db.db.close();if(failed)process.exitCode=1;}
