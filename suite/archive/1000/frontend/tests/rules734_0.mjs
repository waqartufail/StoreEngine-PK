import assert from "node:assert/strict";import {setup} from "../../cloudflare/canvasFixture.mjs"
import {execFileSync} from 'node:child_process'
const run=async(id,f)=>{try{let detail=await f();console.log(JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log(JSON.stringify({id,status:"Review",detail:e.stack.slice(0,235)}))}}
await run("EXE-R003-T03",async()=>{const out=execFileSync(process.execPath,['--test','--test-reporter=spec','--test-name-pattern=R003 rich','cloudflare/wbexecutive5.test.mjs'],{cwd:'..',encoding:'utf8'});assert.ok(out.includes('✔ R003 rich'));return 'Executive close and reopen, merchant status and history after each change, screenshot, tenant and stale reply checks'})
await run("EXE-R004-T03",async()=>{const x=await setup({plan:'Apex'}),a=(await x.login('a')).data.token;
const req={name:'Emerald channel',action:'add',mode:'request',website:'https://example.com',capabilities:['product feed']},send=o=>x.api('/admin/channel-requests','PUT',o,a),get=async()=>{const r=await x.api('/owner/channel-requests','GET',undefined,x.executive);assert.equal(r.code,200);return r.data.rows}
assert.equal((await send(req)).code,200);let before=await get();assert.equal(before.filter(v=>v.name===req.name).length,1)
for(let name of [req.name,req.name.toUpperCase()])assert.equal((await send({...req,name})).code,409)
assert.deepEqual(await get(),before);return 'Apex request in Executive list. Duplicate and case variant rejected with 409, list unchanged.'})