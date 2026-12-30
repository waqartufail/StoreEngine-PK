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
