# MAIN frontend migration: GitHub Pages to Cloudflare Pages

The intended project name is `storeenginepk` (subject to availability). GitHub remains the source repository and DEV -> QA -> MAIN promotion gate. Do not merge the pending production release just to create a hosting project.

## Create the Pages project
- Connect existing repository `waqartufail/StoreEngine-PK` via Pages Git integration.
- Production branch: main. Disable preview branch builds.
- Framework preset: None. Root: repository root.
- Build command for the production frontend:
  ```sh
  npm ci --prefix frontend && npm run build:local --prefix frontend
  ```
- The build stages the public files in `_cfsite`, including the release marker, password reset page, mobile assets, SDK and certificates. Older dashboard commands that copy the HTML files into that directory after building can remain until updated. Do not clear the directory after building.
- Output directory: `_cfsite`. Node version: 24. Do not publish the full source tree or legacy checkout-service directory. The frontend already targets the production Worker directly; do not bind a QA API to this project.
- Confirm the exact Pages hostname Cloudflare assigned. Creating the project alone does not make the production API accept it.

## Controlled cutover after approval
- Confirm latest QA tests and obtain production release approval. Deploy the migration-compatible Worker through the normal promotion process.
- In production Worker configuration, set PAGES_ORIGIN to the confirmed new HTTPS Pages origin. Temporarily set PAGES_LEGACY_ORIGIN to https://waqartufail.github.io if the old site must remain usable. Persist those values in production Wrangler config before the next deployment. Do not change DEV or QA origins or any D1 binding.
- Add the new hostname to Firebase Authentication authorized domains, and the full HTTPS origin to the existing Google OAuth web client's authorized JavaScript origins. Verify email/password login, reset, Google sign-in, storefront links, product details, checkout, stock and order synchronization. Browser sessions on the old origin will not automatically transfer.
- Do not reinitialize or reimport D1. The configured Worker origin now takes precedence over the saved workspace origin.
- Only after validation, disable the legacy GitHub Pages publishing workflow/site with approval, remove PAGES_LEGACY_ORIGIN, and decide how to redirect old shared links. Do not delete the repository, Worker, or D1 database.
- Rollback: restore the old PAGES_ORIGIN and leave the old GitHub Pages site available.

The Pages project and external dashboard settings are not provisioned by this commit. No platform domain or Cloudflare for SaaS is required for this Pages migration. Merchant custom domains remain separate.

## Production cutover configuration
The production Wrangler configuration now persists the exact `https://storeenginepk.pages.dev` primary origin and temporarily permits the old GitHub Pages origin. Promote through DEV → QA → MAIN. Preview database settings, DEV and QA are unchanged. Dashboard variables must match the production Wrangler configuration; no database reset or custom-domain setup is needed.
