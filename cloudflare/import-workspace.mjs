// Upload the existing *private* StoreEngine workspace directly to your Worker.
// Never commit or upload workspace.json into the public GitHub repository.
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const service = process.argv[2];
const file = process.argv[3] || join(process.env.NW_DATA_DIR || "/workspaces/.store-engine-private/StoreEngine-PK", "workspace.json");
const secret = process.env.STOREENGINE_BOOTSTRAP_TOKEN;
if (!service || !secret) {
  console.error("Usage: STOREENGINE_BOOTSTRAP_TOKEN=<private secret> node cloudflare/import-workspace.mjs https://storeengine-api.SUBDOMAIN.workers.dev [private-workspace-path]");
  process.exit(1);
}
let url;
try { url = new URL(service); }
catch { throw Error("Provide your Worker's exact HTTPS URL."); }
if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash)
  throw Error("Provide only your Worker's HTTPS origin, without /health or another path.");
const bytes = await readFile(resolve(file));
const data = JSON.parse(bytes.toString("utf8"));
if (!Array.isArray(data.stores) || !data.executive || typeof data.origin !== "string")
  throw Error("This is not an initialized StoreEngine workspace.");
console.log("Importing existing private workspace:", data.stores.length, "stores.");
const response = await fetch(new URL("/internal/bootstrap", url), {
  method: "POST",
  headers: { "Authorization": "Bearer " + secret, "Content-Type": "application/json" },
  body: bytes,
  signal: AbortSignal.timeout(120000),
});
const result = await response.json().catch(() => ({}));
if (!response.ok) throw Error("Import was refused (HTTP " + response.status + "): " + (result.message || "unknown error"));
console.log("Cloudflare import completed:", result.importedStores, "stores.");
