import {execFileSync} from "node:child_process";
const tests={"EXE-R002-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R002 registration"],"EXE-R003-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R003 rich"],"EXE-R004-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R004 menu"],"EXE-R007-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R007 verified"],"EXE-R008-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R008 catalog"],"EXE-R009-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R009 app"],"EXE-R010-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R010 configured"],"EXE-R011-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"EXE-R011"],"EXE-R012-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R012 online"],"EXE-R013-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R013 Google"],"EXE-R014-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R014 initialized"],"EXE-R016-T01":[["cloudflare/wbexecutive5.test.mjs","cloudflare/wbextraCases.test.mjs"],"R016 profile"]};
for(const [id,[paths,pattern]] of Object.entries(tests)){
 let status="Passed",detail="";
 try{
 const out=execFileSync("node",["--test","--test-reporter=spec","--test-name-pattern="+pattern,...paths],{encoding:"utf8"});
 const tests=out.split("\n").filter(x=>x.includes("✔")&&!x.includes(".mjs")).map(x=>x.split("✔ ")[1]?.split(" (")[0]).filter(Boolean);
 if(!tests.length)status="Not Run";
 detail=tests.join(" / ").slice(0,480);
 }catch(e){status="Failed";detail=(e.stdout?.toString().match(/✖ .{0,98}/)?.[0]||e.message).slice(0,145);process.exitCode=1}
 console.log("WB "+JSON.stringify({id,status,detail}))
}