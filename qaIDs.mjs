import {execFileSync} from "node:child_process";
import {readdirSync} from "node:fs";
import assert from "node:assert/strict";
const specs={
 "ADM-R006-T05":"CSV roundtrip quoted", "ADM-R006-X03":"Stock quantity and ledger boundaries|CSV roundtrip quoted",
 "E2E-R010-T01":"competing customers and POS","E2E-R010-T02":"competing customers and POS","E2E-R010-X04":"competing customers and POS",
 "EXE-R015-T01":"R01 per-tenant schedules|maintenance does not block other tenants","EXE-R015-T02":"tenant backup binds ownership|real SQLite and encrypted R2 lifecycle|authenticated drill rejects corrupt",
 "EXE-R015-T03":"authenticated full tenant restore|authenticated tenant restore retains","EXE-R015-T04":"authenticated archive may restore later stock|collision report includes precise record|authenticated full tenant restore|reconciliation.*payment",
 "EXE-R015-T05":"tenant freeze drains|paused design and marketing|rollback cannot cross a maintenance release",
 "EXE-R015-T06":"operator authentication, wrong binding|cutover transitions require exact|automated isolated disaster recovery drill|SQLite cutover freezes|logical rollback preserves|rollback cannot cross",
 "E2E-R016-T01":"authenticated full tenant restore|real SQLite and encrypted R2 lifecycle|authenticated tenant restore retains",
 "E2E-R016-T02":"real SQLite and encrypted R2 lifecycle|post-publication health detects|logical rollback preserves",
 "E2E-R016-X04":"real SQLite and encrypted R2 lifecycle|tenant backup rejects changed workspace revision",
 "EXE-R015-X04":"real SQLite and encrypted R2 lifecycle|R01 per-tenant schedules",
 "E2E-R006-X04":"stale assignment",
 "EXE-R005-X04":"stale price",
 "E2E-R017-T01":"E2E17 role change and revocation"
};
const files=readdirSync("cloudflare").filter(s=>/(recovery|backup|tenant|disaster|wbqa810|wbqaStaff|wbmatrix)/i.test(s)&&s.endsWith(".test.mjs")).map(f=>"cloudflare/"+f);
for(const [id,pattern] of Object.entries(specs)){
 try{const targets=files.filter(f=>/R010|ADM-R006/.test(id)?f.includes("wbqa810"):/R017/.test(id)?f.includes("Staff"):/R006-X04|R005/.test(id)?f.includes("matrix"):!f.includes("/wb"));
 const out=execFileSync("node",["--test","--test-reporter=spec","--test-name-pattern="+pattern,...targets],{encoding:"utf8"});
 const tests=out.split("\n").filter(x=>x.includes("✔")&&!x.includes(".mjs")).map(x=>x.split("✔ ")[1]?.split(" (")[0]).filter(Boolean);
 assert.ok(tests.length,"no assertions");
 console.log("WB "+JSON.stringify({id,status:"Passed",detail:tests.join(" / ").slice(0,650)}))
 }catch(e){console.log("WB "+JSON.stringify({id,status:"Failed",detail:(e.stdout?.toString().match(/✖ .{0,98}/)?.[0]||e.message).slice(0,130)}));process.exitCode=1}
}