// Isolated Worker + SQLite integration. No live store, Firebase or payment mutations.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {DatabaseSync} from "node:sqlite";
import worker from "./worker.mjs";
import {hash,seed,store,active} from "../checkout-service/engine.mjs";
import {partitionSchema,partitionParts,readPartition,partitionWriteStatements} from "./partition-storage.mjs";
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

const origin="https://waqartufail.github.io",schema=await readFile(new URL("./schema.sql",import.meta.url),"utf8");
const identity=await hash("fixture-password-12345");
const realFetch=globalThis.fetch;
let authUid=null;
const users=new Map([["exec",{email:"executive@example.com",emailVerified:true}],["a",{email:"alpha@example.com",emailVerified:true}],["b",{email:"beta@example.com",emailVerified:true}]]);
globalThis.fetch=async url=>{
 if(!String(url).includes("identitytoolkit.googleapis.com"))throw Error("External network disabled in QA-02 fixture");
 const u=users.get(authUid);return u?Response.json({users:[{localId:authUid,...u}]}):Response.json({error:{message:"INVALID_ID_TOKEN"}},{status:401});
};
function token(uid){const b=x=>Buffer.from(JSON.stringify(x)).toString("base64url");return [b({alg:"RS256"}),b({aud:"storeengine-test",iss:"https://securetoken.google.com/storeengine-test",exp:Math.floor(Date.now()/1000)+3000,sub:uid,firebase:{sign_in_provider:"password"}}),"test-signature".repeat(12)].join(".");}
const expiry="2099-01-01T00:00:00.000Z";
const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};
const fixture=(id,name,email,slug,overrides={})=>Object.assign(store(id,name,name+" Admin",email,identity,slug),{status:"Active",plan:"Launch",expiresAt:expiry,tierOnboarding:true,tierTrialUsed:true,planSelectionRequired:false},overrides);
async function setup(overrides={},partitioned=false){
 const db=new TestD1();db.db.exec(schema);
 const env={DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"test-secret",FIREBASE_PROJECT_ID:"storeengine-test",FIREBASE_API_KEY:"public-test-key"};
 const a=fixture(1,"QA02 Alpha","alpha@example.com","qa02-alpha",overrides),b=fixture(2,"QA02 Beta","beta@example.com","qa02-beta");
 const initial={...seed(),origin,executive:{email:"executive@example.com",identity},executives:[{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
 const boot=await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap",{method:"POST",headers:{Authorization:"Bearer test-secret","Content-Type":"application/json"},body:JSON.stringify(initial)}),env);assert.equal(boot.status,200);
 if(partitioned){
  const gen="qa02-large-partition";
  const more=Array.from({length:20},(_,i)=>fixture(i+3,"QA tenant "+(i+3),"tenant"+(i+3)+"@example.com","qa-tenant-"+(i+3),{products:[{id:i+1,name:"Fixture product "+i,stock:2,price:10,salePrice:10}],orders:[]}));
  const source={...initial,stores:[a,b,...more],nextStore:23,nextProduct:21};
  for(const sql of partitionSchema)await db.prepare(sql).run();
  for(const part of partitionParts(source,v=>[JSON.stringify(v)])){
   for(let i=0;i<part.chunks.length;i++)await db.prepare("INSERT INTO partition_chunks VALUES(?,?,?,?)").bind(gen,part.scope,i,part.chunks[i]).run();
   if(part.summary){
    await db.prepare("INSERT INTO partition_directory VALUES(?,?,?)").bind(gen,part.summary.id,JSON.stringify(part.summary)).run();
    for(const slug of [part.summary.slug,...(part.summary.slugAliases||[])])await db.prepare("INSERT INTO partition_slugs VALUES(?,?,?)").bind(gen,slug,part.summary.id).run();
   }
  }
  await db.prepare("INSERT INTO partition_mode VALUES(1,?)").bind(gen).run();
 }
 const api=async(path,method="GET",body,auth)=>{
  const headers={Origin:origin,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(auth?{Authorization:"Bearer "+auth}:{})};
  const response=await worker.fetch(new Request("https://storeengine-api.test/api"+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);
  return {code:response.status,data:response.status===204?null:await response.json()};
 };
 const login=async(uid,role="admin")=>{authUid=uid;try{return await api("/auth/"+role+"/login","POST",{firebaseIdToken:token(uid)});}finally{authUid=null;}};
 users.set("limited",{email:"limited@example.com",emailVerified:true});const owner=await login("exec","owner");assert.equal(owner.code,200);const executive=owner.data.token;assert.equal((await api("/owner/access","GET",undefined,executive)).data.primary,true);
 const rows=async()=>{const x=await api("/owner/stores","GET",undefined,executive);assert.equal(x.code,200);return x.data;};
 const current=async()=> (await rows()).find(x=>x.id===1);
 const update=async(action,plan)=>api("/owner/stores/1","PUT",{action,...(plan?{plan}:{})},executive);
 const remove=async(body={action:"Delete",confirmationName:a.name,confirmationSlug:a.slug})=>api("/owner/stores/1","DELETE",body,executive);
 return {env,db,api,login,executive,rows,current,update,remove,a,b};
}
function report(id,detail){console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated Worker/SQLite",detail}));}

export {setup};
import {planLimits,assertGatewayCapacity,defaultChannelAllowed} from "../checkout-service/tierLimits.mjs";
const names=['Launch','Momentum','Scale','Apex'];
const limits=[[1,1,0],[3,3,3],[6,6,10],[null,6,null]];
const ok=r=>{assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data};
test('roles revoked, malformed plans, isolation, restricted scope',async()=>{
 const x=await setup(),t=(await x.login('limited','owner')).data.token;
 for(let uid of ['a','b']){let auth=(await x.login(uid)).data.token;assert.equal((await x.api('/owner/stores/1','PUT',{action:'Set plan',plan:'Scale'},auth)).code,401)}
 assert.equal((await x.api('/owner/stores/1','PUT',{action:'Set plan',plan:'Scale'},t)).code,403);
 for(let name of [null,'invalid',{},''])assert.ok([400,409].includes((await x.update('Set plan',name)).code));assert.equal((await x.current()).plan,'Launch');ok(await x.update('Set plan','Scale'));assert.equal((await x.current()).plan,'Scale');assert.equal((await x.rows()).find(t=>t.id===2).plan,'Launch')
});
for(let name of names)test('offer bounds and expiry '+name,async()=>{
 const x=await setup();const save=fee=>x.api('/owner/plans','PUT',{action:'Edit',name,fee:100,days:30,freeDays:0,promotion:{enabled:true,fee,label:'Offer'}},x.executive);
 for(let f of [0,99.99,100]){const a=await save(f);console.log('OFFER',name,f,a.code);if(f===99.99)ok(a);else assert.equal(a.code,400)}
 const p=ok(await x.api('/owner/fees','GET',null,x.executive)).find(t=>t.name===name);assert.equal(p.fee,99.99);
 const now=Date.now(),backup=Date.now;try{Date.now=()=>now;for(let delta of [-1000,0,1000])assert.equal(active({status:'Active',plan:name,expiresAt:new Date(now+delta).toISOString()}),delta>0)}finally{Date.now=backup}
});
test('distinct competing plan and price changes',async()=>{
 const x=await setup(),second=ok(await x.login('exec','owner')).token;
 for(const tier of [true,false]){
 const read=async t=>tier?ok(await x.api('/owner/stores','GET',null,t)).find(s=>s.id===1).plan:ok(await x.api('/owner/fees','GET',null,t)).find(s=>s.name==='Launch').fee;
 const put=(t,n)=>x.api(tier?'/owner/stores/1':'/owner/fees','PUT',tier?{action:'Set plan',plan:n}:{name:'Launch',fee:n},t);
 const [a,b]=tier?['Scale','Momentum']:[12000,13500];await read(x.executive);ok(await put(second,a));assert.equal(await read(second),a);
 const responses=await Promise.all([put(x.executive,b),put(x.executive,b)]);
 assert.ok(responses.every(r=>[200,204,409].includes(r.code)));assert.equal(await read(second),await read(x.executive));assert.equal(await read(second),responses.every(r=>r.code===409)?a:b);
 console.log("STALE",tier,responses.map(r=>r.code).join(),await read(second))}
});
for(const from of names)for(const to of names)if(from!==to)test('matrix '+from+' '+to,async()=>{
 const x=await setup({plan:from}),i=names.indexOf(to),[gateways,channels,staff]=limits[i];
 const old=ok(await x.login('a')).token;ok(await x.update('Set plan',to));assert.equal((await x.api('/admin/settings','GET',null,old)).code,401);
 const t=ok(await x.login('a')).token,read=async k=>await x.api('/admin/'+k,'GET',null,t);
 const plans=ok(await read('plans'));assert.equal(plans.currentPlan.name,to);const plan=plans.plans.find(p=>p.name===to);
 assert.equal(plan.limits.staff,staff);assert.equal(plan.limits.channels,channels);assert.equal(plan.limits.gateways,gateways);
 if(gateways!==null)assert.throws(()=>assertGatewayCapacity({plan:to},Array.from({length:gateways},()=>({}))),e=>e.status===409);
 assert.equal(defaultChannelAllowed(to,'ebay'),channels===6);
 const perm=await read('package-access'),templates=await read('templates'),dom=await read('custom-domains');
 console.log('MATRIX',from,to,perm.code,templates.code,dom.code,Array.isArray(templates.data)?templates.data.length:Object.keys(templates.data||{}).slice(0,3).join());
 assert.equal(perm.code,200);assert.ok([200,403].includes(templates.code));assert.ok([200,403].includes(dom.code));
});