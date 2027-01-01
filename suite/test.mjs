import directWorker from "../../cloudflare/worker.mjs"
import assert from "node:assert/strict";
import {setup} from "../../cloudflare/canvasFixture.mjs";
import {packageFeatures,packageGrants} from "../../checkout-service/packageFeatures.mjs";
import {packageGrants as prior} from "../../checkout-service/prior.mjs";
let checks=0;
for(let plan of ["Launch","Momentum","Scale","Apex","Custom"]){
 for(let rows of [[],packageFeatures.map(({key},i)=>({plan,feature:key,enabled:i%2})),[{plan,feature:'products',enabled:0},{plan,feature:'products',enabled:1},{plan:"other",feature:"staff",enabled:0}],[]]){
 let g=packageGrants(rows,plan);assert.deepEqual(g,prior(rows,plan));g.products=false;g.staff=false;checks++;
 }
}
for(let mode of [false,true]){
 const {api,login,db}=await setup({plan:"Apex"},mode)
 let a=(await login("a")).data.token,b=(await login("b")).data.token
 const get=t=>api('/admin/profile','GET',undefined,t),put=(name,t=a)=>api('/admin/profile','PUT',{name},t)
 const before=await get(b);assert.equal(before.code,200)
 assert.equal((await put("   ")).code,400)
 assert.equal((await put("invalid","invalid")).code,401)
 assert.equal((await put("  Edited  ")).data.name,"Edited")
 assert.deepEqual(await get(b),before)
 const list=()=>api('/admin/products?page=1&limit=50','GET',undefined,a)
 assert.equal((await list()).code,200)
 db.db.exec("INSERT OR REPLACE INTO package_feature_policy VALUES ('Apex','products',0)")
 assert.equal((await list()).code,403)
 db.db.exec("DELETE FROM package_feature_policy WHERE plan='Apex' AND feature='products'")
 assert.equal((await list()).code,200)
 const original=db.batch.bind(db);let raced=0
 db.batch=async statements=>{
 if(statements.some(s=>/UPDATE workspace_meta SET revision/.test(s.sql)) && raced++===0){
 db.db.exec("UPDATE workspace_meta SET revision=revision+1 WHERE id=1")
 }
 return original(statements)
 }
 assert.equal((await put("After retry")).code,200);assert.ok(raced>=2)
 assert.equal((await get(a)).data.name,"After retry");assert.deepEqual(await get(b),before)
 console.log("METRIC "+JSON.stringify({type:"regression",mode,checks,raced}))
}

for(let partition of [false,true]){
 const {api,login,db}=await setup({plan:"Apex",products:[{id:1,name:"First",price:10,salePrice:10,stock:5}]},partition)
 const token=(await login("a")).data.token
 const page=(tail="")=>api("/admin/products?page=1&limit=50"+tail,"GET",undefined,token)
 const exec=s=>db.db.exec(s),bump=()=>exec("UPDATE workspace_meta SET revision=revision+1 WHERE id=1")
 const original=db.batch.bind(db)
 let races=0,action=null
 db.batch=async stmts=>{
 const result=await original(stmts)
 if(action && stmts.some(t=>t.sql.includes("INSERT INTO entity_read_ready"))){races++;bump();action();action=null}
 return result
 }
 action=()=>{}
 const first=await page();assert.equal(first.code,200);assert.equal(races,1);assert.equal(first.data.items[0].name,"First")
 assert.equal((await page("&snapshot="+first.data.snapshot)).code,200)
 bump();assert.equal((await page("&snapshot="+first.data.snapshot)).code,409)
 bump();action=()=>exec("INSERT OR REPLACE INTO package_feature_policy VALUES('Apex','products',0)")
 assert.equal((await page()).code,403);assert.equal(races,2)
 exec("DELETE FROM package_feature_policy WHERE plan='Apex' AND feature='products'")
 bump();action=()=>exec("DELETE FROM auth_sessions")
 assert.equal((await page()).code,401);assert.equal(races,3)
 console.log("METRIC "+JSON.stringify({type:"restart",partition,races}))
}
for(let partition of [false,true]){
 const {db,api,login}=await setup({plan:'Apex'},partition),token=(await login("a")).data.token
 const page=()=>api("/admin/products?page=1","GET",undefined,token)
 assert.equal((await page()).code,200)
 const bump=()=>db.db.exec("UPDATE workspace_meta SET revision=revision+1 WHERE id=1")
 let left=0
 const orig=db.prepare.bind(db)
 db.prepare=sql=>{
 let s=orig(sql)
 if(sql==="SELECT revision FROM workspace_meta WHERE id=1"){
 let old=s.first.bind(s);s.first=async()=>{if(left>0){left--;bump()}return old()}
 }
 return s
 }
 for(let changes of [2,3]){
 bump();left=changes;let start=globalThis.statements;let res=await page()
 let calls=globalThis.statements-start;assert.equal(left,0);assert.equal(res.code,changes===2?200:409);assert.ok(calls<=50)
 console.log("METRIC "+JSON.stringify({type:"bounded",partition,changes,calls,status:res.code}))
 }
}

for(const partition of [false,true]){
 const orders=["03001112222","+92 300 1112222","00923001112222",""].map((phone,i)=>({id:i+1,phone,createdAt:new Date().toISOString(),customerName:"Original",total:500,status:'Delivered',items:[]}))
 const {api,login,db}=await setup({plan:'Apex',orders},partition)
 const a=(await login('a')).data.token,b=(await login('b')).data.token
 const list=async t=>(await api('/admin/customers','GET',undefined,t)).data
 const customers=await list(a);assert.equal(customers.length,2)
 const contact=customers.find(r=>r.id==='phone:923001112222');assert.equal(contact.orderCount,3)
 const edit=(id,revision,t=a)=>api('/admin/customers/contact','PUT',{id,revision,phone:'03001112222',city:'Lahore',name:'Revised'},t)
 const initial=(await api('/admin/orders','GET',undefined,a)).data
 assert.equal((await edit(contact.id,0,b)).code,404)
 assert.equal((await edit('order:99999',0)).code,404)
 assert.equal((await edit(contact.id,0,'x')).code,401)
 let conflicts=0,scopes=[]
 const orig=db.batch.bind(db)
 let inject=true
 db.batch=async stmts=>{if(inject&&stmts.some(t=>t.sql.includes("UPDATE workspace_meta SET revision"))){db.db.exec("UPDATE workspace_meta SET revision=revision+1 WHERE id=1");conflicts++;inject=false}const r=await orig(stmts);stmts.forEach((t,i)=>{if(t.sql.startsWith("SELECT store_id,summary FROM partition_directory"))scopes.push(r[i].results.length)});return r}
 assert.equal((await edit(contact.id,0)).data.contactRevision,1)
 if(partition){assert.ok(scopes.length>=2);assert.ok(scopes.every(n=>n===1))}
 assert.equal((await edit(contact.id,0)).code,409)
 assert.equal((await edit('order:4',0)).code,200)
 assert.equal((await list(a)).find(c=>c.id===contact.id).name,'Revised')
 assert.deepEqual((await api('/admin/orders','GET',undefined,a)).data,initial)
 const settings=async t=>(await api('/admin/settings','GET',undefined,t)).data
 const st=await settings(a),other=await settings(b)
 const save=()=>api('/admin/brand','PUT',{...st.brand,browserTitle:'Changed title',version:st.version},a)
 inject=true
 assert.equal((await save()).code,200);assert.equal(conflicts,2)
 assert.equal((await save()).code,409)
 assert.equal((await settings(a)).brand.browserTitle,'Changed title')
 assert.equal((await settings(b)).brand.browserTitle,other.brand.browserTitle)
 assert.deepEqual((await api('/admin/orders','GET',undefined,a)).data,initial)
 console.log("METRIC "+JSON.stringify({type:'edits',partition,conflicts}))
}
for(let partition of [false,true]){
 const products=Array.from({length:85},(_,i)=>({id:i+1,name:"Product "+i,tags:i%2?["tea"]:undefined,price:10,stock:5}))
 const {db,api,login}=await setup({plan:"Apex",products},partition)
 const token=(await login("a")).data.token
 const get=async p=>await api("/admin/"+p,"GET",undefined,token)
 const full=(await get("products")).data
 let first=await get("products?page=1&limit=37")
 assert.deepEqual(first.data.items,full.slice(0,37))
 assert.deepEqual((await get("products?page=1&limit=37")).data,first.data)
 const second="products?page=2&limit=37&snapshot="+first.data.snapshot
 assert.deepEqual((await get(second)).data.items,full.slice(37,74))
 const st=(await get("settings")).data
 const other=()=>partition?db.db.prepare("SELECT * FROM partition_chunks WHERE scope NOT IN ('global','store:1') ORDER BY scope,chunk_no").all():[]
 const initial=other()
 const batch=db.batch.bind(db);let selected=[]
 db.batch=async stmts=>{const r=await batch(stmts);stmts.forEach((t,i)=>{if(t.sql.startsWith("SELECT store_id,summary FROM partition_directory"))selected.push(r[i].results.length)});return r}
 let result=await api("/admin/brand","PUT",{...st.brand,version:st.version,browserTitle:'Store title'},token)
 assert.equal(result.code,200)
 if(partition){assert.deepEqual(selected,[1]);assert.equal(initial.length,21);assert.deepEqual(other(),initial)}
 assert.equal((await get(second)).code,409)
 assert.deepEqual((await get("products?page=1&limit=37")).data.items,first.data.items)
 console.log("METRIC "+JSON.stringify({type:"scope",partition,others:initial.length}))
}
{
 const {api,db,login}=await setup({plan:'Apex',products:[{id:1,name:'Marker',price:15,stock:20}]},true)
 const token=(await login('a')).data.token
 const first=()=>api('/admin/products?page=1','GET',undefined,token)
 const original=db.batch.bind(db);let projections=0
 db.batch=async stmts=>{if(stmts.some(s=>s.sql.includes('INSERT INTO entity_read_ready')))projections++;return original(stmts)}
 for(let i=0;i<5;i++){
  db.db.exec('UPDATE workspace_meta SET revision=revision+1 WHERE id=1')
  const r=await first();assert.equal(r.code,200);assert.equal(r.data.items[0].name,'Marker')
 }
 assert.equal(projections,3)
 db.db.exec("INSERT OR REPLACE INTO package_feature_policy VALUES('Apex','products',0)")
 assert.equal((await first()).code,403)
 db.db.exec("DELETE FROM auth_sessions")
 assert.equal((await first()).code,401)
 console.log("METRIC "+JSON.stringify({type:'backoff',projections}))
}
for(let part of [false,true]){
 const x=await setup({plan:"Apex",storefrontPublished:true,products:[{id:1,name:'Strict Marker',price:10,salePrice:10,stock:100,published:true,variants:[]}]},part)
 const a=(await x.login('a')).data.token,b=(await x.login('b')).data.token
 let st=(await x.api('/admin/settings','GET',undefined,a)).data
 const jobs=Array.from({length:256},(_,i)=>()=>x.api('/admin/products?page=1','GET',undefined,[a,b,'invalid'][i%3]))
 const response=await Promise.all([...jobs.map(f=>f()),x.api('/admin/brand','PUT',{...st.brand,version:st.version,browserTitle:"Mixed save"},a)])
 assert.equal(response.pop().code,200)
 for(let [i,r] of response.entries()){if(i%3===2){assert.equal(r.code,401);continue}assert.equal(r.code,200);assert.equal(r.data.items.some(p=>p.name==='Strict Marker'),i%3===0)}
 assert.equal((await x.api('/admin/settings','GET',undefined,a)).data.brand.browserTitle,'Mixed save')
 console.log("METRIC "+JSON.stringify({type:"parallel",part,reads:response.length}))
}
import {firebasePassword} from "../local/checkoutClient.js";
for (const partition of [false,true]){
 const x=await setup({plan:"Apex",storefrontPublished:true,products:[{id:1,name:'Catalog original',published:true,price:11,salePrice:11,stock:54,version:1,variants:[]}]},partition)
 const old=globalThis.fetch
 globalThis.NATUR_WALA_FIREBASE_API_KEY="test-public"
 const password="🛍 "+crypto.randomUUID(),email='synthetic@example.test'
 let real=0,latest,wire=[],mode=''
 globalThis.fetch=async (url,opt)=>{
   const path=String(url),body=JSON.parse(opt.body)
   if(path.startsWith('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?')){
     real++; assert.equal(body.email,email);assert.equal(body.password,password)
     return Response.json({idToken:"private-response",localId:"user",refreshToken:"never-return"})
   }
   assert.ok(!opt.body.includes(password)&&!opt.body.includes(email))
   assert.ok(path.includes("/api/auth/login-"))
   if(path.endsWith("exchange")){
    latest=body
    if(mode==="expired")x.db.db.exec("UPDATE login_envelopes SET expires=1")
    if(mode==="tamper")body.ciphertext=(body.ciphertext.startsWith("A")?"B":"A")+body.ciphertext.slice(1)
   }
   const res=await x.api(path.slice(path.indexOf("/api/")+4),"POST",body)
   wire.push(JSON.stringify(res.data))
   return Response.json(res.data,{status:res.code})
 }
 const sign=()=>firebasePassword("signInWithPassword",email,password)
 assert.equal(await sign(),"private-response")
 assert.equal(real,1)
 assert.equal((await x.api("/auth/login-exchange","POST",latest)).code,400)
 for(mode of ["tamper","expired"])await assert.rejects(sign())
 assert.equal(real,1)
 assert.ok(!wire.join('').includes("private-response")&&!wire.join('').includes('never-return'))
 assert.equal((await x.api("/auth/login-exchange","POST",{email,password})).code,400)
 globalThis.fetch=old
 console.log("METRIC "+JSON.stringify({type:"protected-login",partition,real}))
 const token=(await x.login("a")).data.token,shop=x.a.slug
 const browse=()=>x.api("/stores/"+shop)
 const first=await browse();assert.equal(first.code,200);assert.equal(first.data.products[0].name,"Catalog original")
 const hit=await browse();assert.equal(hit.code,200);assert.deepEqual(hit.data.products,first.data.products)
 await x.db.prepare("INSERT INTO tenant_maintenance VALUES(?,1,1,'test','qa',0)").bind(x.a.id).run()
 const held=await Promise.all(Array.from({length:18},browse))
 assert.ok(held.every(r=>r.code===503))
 await x.db.prepare("DELETE FROM tenant_maintenance WHERE store_id=?").bind(x.a.id).run()
 const restored=await Promise.all(Array.from({length:24},browse))
 assert.ok(restored.every(r=>r.code===200&&r.data.products[0].name==="Catalog original"))
 console.log("METRIC "+JSON.stringify({type:"hot-catalog-maintenance",partition}))
 const direct=(headers,env=x.env)=>directWorker.fetch(new Request("https://storeengine-api.test/api/stores/"+shop,{headers}),env)
 const validOrigin={Origin:x.env.PAGES_ORIGIN}
 assert.equal((await direct({...validOrigin,"X-Buildzy-Expected-Environment":"wrong"})).status,409)
 assert.equal((await direct({Origin:"https://unknown.invalid"})).status,403)
 assert.equal((await direct(validOrigin,{...x.env,CUSTOM_DOMAIN_API_HOST:"api.other.invalid"})).status,404)
 x.db.db.exec("CREATE TABLE IF NOT EXISTS buildzy_cutover_control(id INTEGER PRIMARY KEY,phase TEXT); INSERT OR REPLACE INTO buildzy_cutover_control(id,phase) VALUES(1,'Maintenance')")
 assert.equal((await direct(validOrigin)).status,503)
 x.db.db.exec("UPDATE buildzy_cutover_control SET phase='Original' WHERE id=1")
 assert.equal((await direct(validOrigin)).status,200)
 console.log("METRIC "+JSON.stringify({type:"catalog-origin-domain-recovery",partition}))
 const settings=()=>x.api("/admin/settings","GET",undefined,token)
 const st=(await settings()).data
 assert.equal((await x.api("/admin/brand","PUT",{...st.brand,version:st.version,browserTitle:"Current design"},token)).code,200)
 const results=await Promise.all([...Array.from({length:6},settings),...Array.from({length:48},browse)])
 assert.ok(results.every(v=>v.code===200&&v.data.brand.browserTitle==="Current design"))
 assert.equal((await x.api("/admin/settings")).code,401)
 console.log("METRIC "+JSON.stringify({type:"studio-preview-under-burst",partition}))
 assert.equal((await browse()).data.brand.browserTitle,"Current design")
 assert.equal((await x.api("/admin/storefront-visibility","PUT",{published:false,version:(await x.api("/admin/settings","GET",undefined,token)).data.version},token)).code,200)
 assert.equal((await browse()).code,404)
 const closed=await Promise.all(Array.from({length:32},browse))
 assert.ok(closed.every(v=>v.code===404))
 console.log("METRIC "+JSON.stringify({type:"unpublish-followups",partition}))
 console.log("METRIC "+JSON.stringify({type:"catalog",partition}))
}

{
 const x=await setup({plan:"Apex",storefrontPublished:true},false)
 const a=(await x.login('a')).data.token,b=(await x.login('b')).data.token
 const read=async t=>(await x.api('/admin/settings','GET',undefined,t)).data
 const save=async (t,s,name)=>x.api('/admin/brand','PUT',{...s.brand,version:s.version,browserTitle:name},t)
 const other=await read(b)
 for(const title of ["Test store✦","First longer title","Short"]){
   const before=await read(a)
   assert.equal((await save(a,before,title)).code,200)
   assert.equal((await save(a,before,title)).code,409)
   assert.equal((await read(a)).brand.browserTitle,title)
   assert.deepEqual(await read(b),other)
 }
 const snapshot=()=>JSON.parse(x.db.db.prepare("SELECT content FROM workspace_chunks ORDER BY chunk_no").all().map(r=>r.content).join(""))
 const full=snapshot()
 const active=await read(a)
 assert.equal((await save(a,active,"Holiday 🎄 café")).code,200)
 const changed=snapshot()
 assert.deepEqual(changed.stores.slice(1),full.stores.slice(1))
 assert.deepEqual(changed.stores[0].orders,full.stores[0].orders)
 assert.deepEqual({...changed,stores:[]},{...full,stores:[]})
 console.log('METRIC '+JSON.stringify({type:"legacy-edit-unicode-and-orders"}))
 const keep=snapshot().stores[0]
 const st=await read(b)
 assert.equal((await save(b,st,"Second store")).code,200)
 assert.deepEqual(snapshot().stores[0],keep)
 assert.equal(snapshot().stores[1].brand.browserTitle,"Second store")
 const stable=snapshot(),next=await read(a)
 x.db.db.exec("UPDATE workspace_meta SET write_token='restored-marker' WHERE id=1")
 assert.equal((await save(a,next,"Recovery fallback")).code,200)
 assert.deepEqual(snapshot().stores.slice(1),stable.stores.slice(1))
 console.log('METRIC '+JSON.stringify({type:"legacy-cold-offset-recovery"}))
 const ready=await read(b),row=x.db.db.prepare("SELECT chunk_no,content FROM workspace_chunks ORDER BY chunk_no LIMIT 1").get()
 const replace=x.db.db.prepare("UPDATE workspace_chunks SET content=? WHERE chunk_no=?")
 const broken="!"+row.content.slice(1)
 replace.run(broken,row.chunk_no)
 try{
   const result=await save(b,ready,"Must never persist")
   assert.ok(result.code>=400)
   assert.equal(x.db.db.prepare("SELECT content FROM workspace_chunks WHERE chunk_no=?").get(row.chunk_no).content,broken)
 }finally{replace.run(row.content,row.chunk_no)}
 assert.equal(snapshot().stores[1].brand.browserTitle,"Second store")
 console.log('METRIC '+JSON.stringify({type:"legacy-damaged-chunk-guard"}))
 assert.equal((await x.api('/auth/admin/login','POST',{password:"forbidden"})).code,401)
 console.log('METRIC '+JSON.stringify({type:"two-store-preservation",verified:true}))
}

import {originalLayout} from "../../checkout-service/original.mjs"
for (const partition of [false,true]){
 const previous={at:"2025-01-01T00:00:00.000Z",layout:originalLayout('{"blocks":{"block-alpha":{"title":"old"}}}')}
 const x=await setup({plan:"Apex",designRecovery:{revision:7,versions:[previous],library:[],draft:null}},partition)
 const token=(await x.login("a")).data.token
 const get=async(path="settings")=>(await x.api("/admin/"+path,"GET",undefined,token)).data
 const versions=[previous.layout]
 const save=async (i,layout)=>{
  const st=await get()
  const orig=originalLayout(st.brand.homepage?.layout)
  const put=()=>x.api("/admin/brand","PUT",{...st.brand,version:st.version,browserTitle:"Version "+i,homepage:{...st.brand.homepage,layout:JSON.stringify(layout)}},token)
  const r=await put();assert.equal(r.code,200)
  assert.equal((await put()).code,409)
  versions.unshift(orig);versions.splice(10)
  const actual=(await get("design-recovery")).versions
  assert.deepEqual(actual.map(v=>v.layout),versions)
  for(const v of actual)assert.deepEqual(Object.keys(v).sort(),["at","layout"])
 }
 for(let i=0;i<13;i++)await save(i,{blocks:{"block-promo":{title:"Tea ✦ "+i,text:"Offer "+i,layout:i%2?"horizontal":"vertical",image:"https://example.test/a.png"}}})
 const chosen=versions[4]
 await save(14,chosen)
 assert.deepEqual(originalLayout((await get()).brand.homepage.layout),chosen)
 const recovery=await get("design-recovery")
 const draft=await x.api("/admin/design-recovery","PUT",{revision:recovery.revision,draft:{layout:chosen},library:[]},token)
 assert.equal(draft.code,200);assert.deepEqual(draft.data.versions,recovery.versions)
 assert.deepEqual(draft.data.draft.layout,chosen)
 console.log("METRIC "+JSON.stringify({type:"history",partition,checked:14,restored:true}))
}
import {paceRequests} from '../local/requestPacing.mjs'
{
 let now=0,session='a',hits=0,change=false
 const q=paceRequests(async(path,method)=>{hits++;if(path==='/admin/security'&&hits===11)throw Object.assign(Error("busy"),{status:429,retryAfter:2});return now},()=>session,()=>now,async ms=>{now+=ms;if(change)session='b'})
 await Promise.all(Array.from({length:10},()=>q('/admin/security')))
 assert.equal(now,0)
 await assert.rejects(q('/admin/security'),/busy/)
 assert.equal(now,61000);assert.equal(hits,11)
 assert.equal(await q('/admin/security'),63000)
 for(let i=0;i<12;i++)await q('/admin/marketplaces','PUT')
 const before=hits
 change=true
 await assert.rejects(q('/admin/marketplaces','PUT'),/Session changed/)
 assert.equal(hits,before)
 assert.equal(await q('/admin/settings'),now)
 console.log("METRIC "+JSON.stringify({type:"pace",hits}))
}
{
 const x=await setup({plan:"Apex"},true),token=(await x.login('a')).data.token
 const read=()=>x.api('/admin/security','GET',undefined,token)
 for(let i=0;i<10;i++)assert.equal((await read()).code,200)
 assert.equal((await read()).code,429)
 console.log("METRIC "+JSON.stringify({type:"throttle-retained"}))
}
{
 const {readCutover}=await import('../../cloudflare/databaseCutover.mjs')
 const {db}=await setup({plan:"Apex"},false)
 const sql=db.db
 assert.equal((await readCutover(db)).phase,"Original")
 assert.equal((await readCutover(db)).phase,"Original")
 sql.exec('CREATE TABLE Buildzy_Cutover_Control(id INTEGER PRIMARY KEY,phase TEXT)')
 await assert.rejects(readCutover(db),e=>e.status===503)
 sql.exec("INSERT INTO Buildzy_Cutover_Control VALUES(1,'CandidateMaintenance')")
 assert.equal((await readCutover(db)).phase,"CandidateMaintenance")
 sql.exec("UPDATE Buildzy_Cutover_Control SET phase='Maintenance' WHERE id=1")
 assert.equal((await readCutover(db)).phase,"Maintenance")
 console.log('METRIC '+JSON.stringify({type:'cutover-created-during-traffic'}))
 const {db:other}=await setup({plan:"Apex"},false)
 await readCutover(other)
 other.db.exec("CREATE TABLE buildzy_cutover_control(id INTEGER PRIMARY KEY,phase TEXT); INSERT INTO buildzy_cutover_control VALUES(1,'Maintenance')")
 const orig=other.prepare.bind(other)
 let probes=0
 other.prepare=q=>{if(q.includes("pragma_table_info")){probes++;throw Error('unsupported schema query')}return orig(q)}
 assert.equal((await readCutover(other)).phase,"Maintenance")
 assert.equal((await readCutover(other)).phase,"Maintenance")
 assert.equal(probes,1)
 other.prepare=()=>{throw Error('database offline')}
 await assert.rejects(readCutover(other),/database offline/)
 const broken={prepare:()=>{throw Error('no such table: buildzy_cutover_control')}}
 await readCutover(broken)
 broken.prepare=()=>{throw Error("database offline")}
 await assert.rejects(readCutover(broken),/database offline/)
 console.log('METRIC '+JSON.stringify({type:'cutover-unsupported-introspection-and-read-failure'}))
}
