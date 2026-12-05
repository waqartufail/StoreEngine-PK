// Wall time is not CPU time. Wrangler tail reports actual runtime outcomes and
// CPU duration only when the Cloudflare event contains that metric.
import {spawn} from "node:child_process";
import {verify} from "./verify-dev-release.mjs";
const child=spawn("npx",["wrangler","tail","storeengine-api-dev","--format","json"],{stdio:["ignore","pipe","inherit"]});
let buffer="",events=0,cpu=[],failures=0;
child.stdout.setEncoding("utf8");
child.stdout.on("data",data=>{
 buffer+=data;
 // Wrangler emits pretty-printed JSON objects. Match complete top-level lines.
 let end;while((end=buffer.indexOf("\n}\n"))>=0){const raw=buffer.slice(0,end+2);buffer=buffer.slice(end+3);try{const e=JSON.parse(raw.slice(raw.indexOf("{")));events++;const outcome=e.outcome||"unknown";if(outcome!=="ok")failures++;const duration=e.cpuTimeMs??e.cpuTime;if(typeof duration==="number")cpu.push(duration);console.log(JSON.stringify({outcome,cpuMs:typeof duration==="number"?duration:null}));}catch{}}
});
try{
 await new Promise((resolve,reject)=>{child.once("error",reject);setTimeout(resolve,5000);});
 process.env.REQUIRE_PARTITIONS="1";
 for(let i=0;i<3;i++){await verify();await new Promise(r=>setTimeout(r,1500));}
 await new Promise(r=>setTimeout(r,3000));
 console.log(JSON.stringify({events,failures,cpuSamples:cpu.length,maxCpuMs:cpu.length?Math.max(...cpu):null}));
 if(!events||failures||!cpu.length)process.exitCode=1;
}finally{child.kill("SIGTERM");}
