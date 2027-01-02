const fs=require("node:fs"),a=fs.readFileSync(process.argv[2],"utf8").split("\n").filter(v=>v.startsWith("METRIC ")).map(l=>JSON.parse(l.slice(7)))
const waves=a.filter(t=>t.type==="wave"),done=a.at(-1)
if(waves.length!==14||done.mismatch||done.orders!==3100||done.edited!==500||waves.some(w=>Object.keys(w.bad).length))throw Error("validation failed")
const p95=v=>v.sort((a,b)=>a-b)[Math.ceil(.95*v.length)-1]
const all=waves.flatMap(v=>Object.values(v.hits).flat()),ny=waves[8]
console.log("PAIRED "+JSON.stringify({build:process.argv[3],cpu:a[0].cpu,shard:done.shard,total:all.length,orders:done.orders,mismatch:done.mismatch,open:p95(waves.flatMap(v=>v.hits['Studio open'])),preview:p95(waves.flatMap(v=>v.hits.Preview)),all:p95(all),peak:p95(Object.values(ny.hits).flat()),start:ny.start,elapsed:ny.elapsed,hits:Object.values(ny.hits).flat()}))