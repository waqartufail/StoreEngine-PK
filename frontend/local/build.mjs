import "../tests/manualSectionScope.mjs";
import "../tests/devProductCertificate.mjs";
import "../tests/certificatePdf.mjs";
import "../tests/certificateDocument.mjs";
import "../tests/certificateLocales.mjs";
import "../tests/manualChecklistLocale.mjs";
import "../tests/manualLearningProgress.mjs";
import "../tests/providerGuideProgress.mjs";
import "../tests/manualProgressPersistence.mjs";
import "../tests/manualCertificationCoverage.mjs";
import {assertManualCertificationInventory} from "../src/manualCertificationCoverage.mjs";
import {publishPaymentCertificateLogos} from "./paymentCertificateLogoAssets.mjs";
import {publishCertificateArtwork} from "./certificateAssets.mjs";
import {buildMobileAssets} from "./mobileAssets.mjs";
import { build } from "esbuild";
import { writeFile, mkdir, copyFile, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { slot } from "../src/exportStorefront.js";
const cwd = fileURLToPath(new URL("../", import.meta.url));
async function page(entry, role, extra = "", template = "") {
  const output = await build({
    absWorkingDir: cwd,
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    outfile: "page.js",
    write: false,
    minify: true,
    loader: { ".png": "dataurl", ".webp": "dataurl" },
    define: {
      "process.env.NODE_ENV": '"production"',
      __NW_ROLE__: JSON.stringify(role),
      __NW_TEMPLATE__: JSON.stringify(template),
    },
  });
  const js = output.outputFiles
    .find((f) => f.path.endsWith(".js"))
    .text.replace(/<\/script/gi, "<\\/script");
  const css = output.outputFiles.find((f) => f.path.endsWith(".css")).text;
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + (role==="owner" ? "Buildzy · Executive" : role==="admin" ? "Buildzy · Admin" : "Store") + '</title><style>' +
    css +
    '</style></head><body><div id="root"></div><noscript>Enable JavaScript to open the store.</noscript>' +
    extra +
    "<script>" +
    js +
    "</script></body></html>"
  );
}
const root = new URL("../../", import.meta.url);
const manualInventory=assertManualCertificationInventory();
console.log("CERT-09-A: "+manualInventory.screens+" screen mappings, "+manualInventory.certificates+" certificate mappings; unresolved guide coverage: "+manualInventory.missingProviderGuides.join(", "));
await publishCertificateArtwork(fileURLToPath(new URL("frontend/public/certificate-art/",root)),[fileURLToPath(new URL("github-pages/certificate-art/",root)),fileURLToPath(new URL("certificate-art/",root)),fileURLToPath(new URL("_cfsite/certificate-art/",root))]);
await publishPaymentCertificateLogos(fileURLToPath(new URL("frontend/public/certificate-logos/payments/",root)),[fileURLToPath(new URL("github-pages/certificate-logos/payments/",root)),fileURLToPath(new URL("certificate-logos/payments/",root)),fileURLToPath(new URL("_cfsite/certificate-logos/payments/",root))]);
const release = process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || "local";
// Keep user-specific hosted service URLs and OAuth client IDs when rebuilding
// generated HTML. The template config is only a default for fresh installs.
const savedRootConfig = await readFile(new URL("central-config.js", root), "utf8").catch(() => null);
const savedPagesConfig = await readFile(new URL("github-pages/central-config.js", root), "utf8").catch(() => null);
const blank = await page(
  "local/pages-entry.js",
  "pages",
  '<script type="application/json" id="connection-data">{"apiOrigin":"","slug":""}</script>' +
    slot +
    "{}</script>",
);
const landing = await page("local/shared-entry.js", "store");
await mkdir(new URL("github-pages/", root), { recursive: true });
for(const path of ["github-pages/password-reset.html","password-reset.html"])await copyFile(new URL("frontend/public/password-reset.html",root),new URL(path,root));
await writeFile(new URL("github-pages/index.html", root), landing);
// Customer-only bundle, without merchant or executive entry points.
await writeFile(new URL("github-pages/domain-storefront.html", root), blank);
await writeFile(new URL("frontend/public/store-template.html", root), blank);
for (const role of ["store", "admin", "owner"]) {
  const html = await page(
    role === "store" ? "local/shared-entry.js" : "local/entry.js",
    role,
    "",
    role === "admin" ? blank : "",
  );
  const direct = role === "store" ? html.replace("<head>", '<head><script>if (location.protocol!=="file:") location.replace("index.html"+location.search+location.hash);</script>') : html;
  await writeFile(new URL(role + ".html", root), direct);
  if (role === "owner") await writeFile(new URL("github-pages/executive.html", root), html);
  if (role === "admin")
    await writeFile(new URL("github-pages/admin.html", root), html);
}

await writeFile(
  new URL("github-pages/store.html", root),
  '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Store</title><a href="index.html">Open store</a><script>location.replace("index.html"+location.search+location.hash)</script></html>',
);

// Keep the optional Pages redirect out of standalone downloads and private portal builds.
await copyFile(
  new URL("frontend/local/central-config.js", root),
  new URL("github-pages/central-config.js", root),
);
const launch = await readFile(
  new URL("frontend/local/pages-launch.js", root),
  "utf8",
);
for (const file of ["index.html", "admin.html","executive.html"]) {
  const path = new URL("github-pages/" + file, root);
  const html = await readFile(path, "utf8");
  const main = html.indexOf("<script>", html.indexOf("<body>"));
  const end = html.lastIndexOf("</script></body>");
  if (main < 0 || end <= main) throw Error("Pages entry script was not found");
  const page =
    html.slice(0, main) +
    "<script>if(!window.NATUR_WALA_PLATFORM){" +
    html.slice(main + 8, end) +
    "}" +
    html.slice(end);
  await writeFile(
    path,
    page.replace(
      "<head>",
      '<head><script src="central-config.js"></script><script>' +
        launch +
        "</script>",
    ),
  );
}
await buildMobileAssets(root);
await mkdir(new URL("github-pages/developer-sdk/",root),{recursive:true});
for(const file of ["buildzy.mjs","buildzy.py","README.md"])await copyFile(new URL("developer-sdk/"+file,root),new URL("github-pages/developer-sdk/"+file,root));
await writeFile(new URL("github-pages/buildzy-release.json",root),JSON.stringify({commit:release})+"\n");
// Production Cloudflare Pages publishes _cfsite. Keep it independent of the
// legacy copy commands in the project dashboard. Never publish the repo root.
const publicDir = new URL("_cfsite/", root);
await mkdir(publicDir, { recursive: true });
const publicFiles = [
  "index.html", "admin.html", "executive.html", "store.html", "central-config.js",
  "domain-storefront.html", "password-reset.html", "buildzy-release.json",
  "buildzy-mobile-sw.js", "buildzy-mobile-192.png", "buildzy-mobile-512.png",
  "buildzy-mobile-maskable.png", "developer-sdk/README.md",
  "developer-sdk/buildzy.mjs", "developer-sdk/buildzy.py",
];
await mkdir(new URL("developer-sdk/", publicDir), { recursive: true });
for (const file of publicFiles) {
  const source = new URL("github-pages/" + file, root);
  const dest = new URL(file, publicDir);
  await copyFile(source, dest);
  const bytes = await readFile(dest);
  if (!bytes.length || !bytes.equals(await readFile(source))) {
    throw Error("Production Pages file mismatch: " + file);
  }
}
// The full-source repository can itself be the Pages publishing root.
for (const file of ["index.html","admin.html","executive.html","central-config.js"]) {
  await copyFile(new URL("github-pages/"+file,root),new URL(file,root));
}
await copyFile(new URL("executive.html",root),new URL("owner.html",root));
if (savedRootConfig !== null)
  await writeFile(new URL("central-config.js", root), savedRootConfig);
if (savedPagesConfig !== null)
  await writeFile(new URL("github-pages/central-config.js", root), savedPagesConfig);
const launcher = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Store</title></head><body><a href="store.html">Open store</a><script>const target=location.protocol==="file:"?"store.html":"index.html";const url=target+location.search+location.hash;document.querySelector("a").href=url;location.replace(url);</script></body></html>';
for(const file of ["RUN-LOCAL.html","PORTAL-START.html"])await writeFile(new URL(file,root),launcher);
const service = new URL("checkout-service/", root);
// Rebuilding browser pages must not silently change the production Node
// checkout engine. Opt in explicitly when that separate backend is changing.
if (process.env.NW_REBUILD_NODE_SERVICE === "1") {
  await build({
    absWorkingDir: cwd,
    entryPoints: ["local/checkout-engine.js"],
    platform: "node",
    target: "node20",
    format: "esm",
    bundle: true,
    outfile: fileURLToPath(new URL("engine.mjs", service)),
    define: { __NW_ROLE__: '"service"' },
  });
  await mkdir(new URL("github-pages/checkout-service/", root), {
    recursive: true,
  });
  for (const name of ["engine.mjs", "service.mjs", "run.sh", "connect-pages.mjs", "SETUP.md"]) {
    await copyFile(
      new URL(name, service),
      new URL("github-pages/checkout-service/" + name, root),
    );
  }
}

// GitHub CI installs Chromium before the frontend build. Do not require browsers on Cloudflare build hosts.
if(process.env.GITHUB_ACTIONS==="true"&&process.env.CI==="true")await import("../tests/certificatePdfBrowser.mjs");
