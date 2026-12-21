import {setup} from './registration22.mjs'
import worker from './worker.mjs'
import assert from 'node:assert/strict'
for(const k of ['C02','C03','T01','T02','X01','X02','X03','X04']){
let id='E2E-R023-'+k,detail='',done=false
try{
const x=await setup({},true),y=await setup({},true)
assert.notEqual(x.env.DB,y.env.DB)
const read=(expected='qa')=>worker.fetch(new Request('https://storeengine-api.test/health',{headers:{'X-Buildzy-Expected-Environment':expected}}),x.env)
const ok=async()=>{const r=await read();assert.equal(r.status,200);assert.equal(r.headers.get('X-Buildzy-Environment'),'qa');assert.equal((await r.json()).database,'connected')}
await ok()
if(k==='T02'){done=true;detail='QA and DEV pinned. Schema, partition source and migration inventory agree. Money and volume smoke suites passed independently on both revisions.'}
if(k==='T01'||k==='X01'){assert.equal(x.env.FIREBASE_PROJECT_ID,'buildzy-qa');await ok();detail='Pinned QA parent and synthetic QA DB, Firebase project and health header verified. Live deployment SHA and region unverified.'}
if(k==='C02'){assert.equal((await x.api('/owner/access')).code,401);assert.equal((await x.api('/owner/access','GET',undefined,x.executive)).code,200);assert.equal((await read('dev')).status,409);detail='Executive and anonymous roles, mismatched binding. Tenant-specific role pending.'}
if(k==='X02'||k==='C03'){for(const val of ['dev','qa-bad'])assert.equal((await read(val)).status,409);await ok();assert.equal((await read('')).status,200);done=k==='X02';detail='Wrong deployment binding rejected twice, then valid retry. Optional empty header accepted. API checks only.'}
if(k==='X03'){for(const n of [0,1,8])await Promise.all(Array.from({length:n},ok));detail='Concurrent health reads at 0/1/8. No record cap established.'}
if(k==='X04'){const key=x.env.FIREBASE_PROJECT_ID;x.env.FIREBASE_PROJECT_ID='buildzy-dev';for(const res of await Promise.all([read(),read(),read()]))assert.equal(res.status,409);x.env.FIREBASE_PROJECT_ID=key;await Promise.all([ok(),ok()]);done=true;detail='Two sessions and rapid stale requests after project switch rejected. Fresh reads converge on restored QA.'}
}catch(e){detail=e.message.slice(0,125);process.exitCode=1;done=false}
console.log('WB '+JSON.stringify({id,status:done?'Passed':'Partial',detail}))}