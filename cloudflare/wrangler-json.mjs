// Wrangler --file emits human-readable upload progress even with --json.
// Accept exactly one recognizable D1 result array, not arbitrary bracketed text.
export function parseWranglerResults(stdout){
 const clean=String(stdout).replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,"");
 const starts=[...clean.matchAll(/^\s*\[/gm)].map(m=>m.index+m[0].lastIndexOf("["));
 const valid=[];
 for(const start of starts){
  let depth=0,quoted=false,escaped=false;
  for(let i=start;i<clean.length;i++){
   const c=clean[i];
   if(quoted){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"')quoted=false;continue;}
   if(c==='"'){quoted=true;continue;}
   if(c==="["||c==="{")depth++;
   if(c==="]"||c==="}")depth--;
   if(depth===0){
    try{const rows=JSON.parse(clean.slice(start,i+1));if(Array.isArray(rows)&&rows.length&&rows.every(r=>r&&typeof r==="object"&&typeof r.success==="boolean"))valid.push(rows);}catch{}
    break;
   }
  }
 }
 if(valid.length!==1)throw Error("Wrangler did not return one recognizable D1 JSON result. Check CLI output format; no data printed.");
 if(valid[0].some(r=>!r.success))throw Error("DEV D1 returned an unsuccessful response.");
 return valid[0];
}
