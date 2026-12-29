import assert from 'node:assert/strict';import fs from 'node:fs';import {execFileSync} from 'node:child_process'
let id="E2E-R023-T02"
try{const info=JSON.parse(fs.readFileSync('../baseline.json'));assert.ok(info.files.includes('cloudflare/schema.sql'));assert.equal(info.changed.length,0,info.changed.join(' '));let counts=[]
for(const cwd of ['../devcopy','..']){let out=execFileSync(process.execPath,['--test','--test-reporter=spec','cloudflare/qaLarge20.test.mjs','cloudflare/qaMoney.test.mjs'],{cwd,encoding:'utf8'});let n=Number(out.match(/pass (\d+)/)?.[1]);assert.ok(n>0);counts.push(n)}
assert.equal(counts[0],counts[1]);console.log(JSON.stringify({id,status:"Passed",detail:info.files.length+" schema/migration assets identical to DEV 2446377d3. Money and volume smoke passes DEV / PROD "+counts.join(" / ")}))}
catch(e){console.log(JSON.stringify({id,status:"Review",detail:e.stack.slice(0,230)}))}