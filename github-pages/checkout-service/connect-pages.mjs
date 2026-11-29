// Run once in the new repository's Codespace to point Pages at its forwarded service.
import {readFile,writeFile} from "node:fs/promises";
const markers = /^(window\.NATUR_WALA_CHECKOUT_ORIGIN\s*=\s*)"[^"]*";$/m;
const codespace = process.env.CODESPACE_NAME;
const domain = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || "app.github.dev";
const address = process.argv[2] || (codespace && "https://"+codespace+"-8787."+domain);
if (!address) throw Error("Run in the Codespace or pass the HTTPS forwarded address for port 8787.");
const url=new URL(address);
if(url.protocol!=="https:" || url.username || url.password || url.search || url.hash || url.pathname!=="/") throw Error("Use only the HTTPS origin shown in Ports.");
for(const file of ["../central-config.js","../github-pages/central-config.js","../frontend/local/central-config.js"]){
  const path=new URL(file,import.meta.url);
  let source;
  try {source=await readFile(path,"utf8");}catch(e){if(e.code==="ENOENT" && file!=="../central-config.js")continue;throw e;}
  if(!markers.test(source)) throw Error("Use the central-config.js in this release.");
  await writeFile(path,source.replace(markers,(_,prefix)=>prefix+JSON.stringify(url.origin)+";"));
}
console.log("Checkout service origin:",url.origin);
