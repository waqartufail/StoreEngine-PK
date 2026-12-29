# StoreEngine checkout-service → Cloudflare Workers + D1 + Firebase Spark

Is migration mein **existing GitHub Pages, stores, products, inventory, orders, and Executive Google Sign-in** preserve hote hain. Existing `checkout-service` Node backend aur private Codespace workspace ko delete/change nahin karna. Cloudflare Worker, D1 aur Firebase ke ready adapter ko pehle test karein; Pages ko **sab se last** mein switch karein.

> Important: Free plans have usage limits, not a guaranteed unlimited 24/7 service. Workers Free is request/CPU-limited and Firebase email/verification limits apply. Existing legacy passwords automatically migrate **nahin** hote. Every user who wants password login must have a Firebase Authentication email/password account and verify their email; Executive can keep using the existing Google button.

## Step 1 — Firebase free Spark project

1. Open https://console.firebase.google.com/ and **Add project**. Select the **Spark / no-cost** option; do not enable billing or upgrade to Blaze.
2. Open **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save**. Do not enable *Email link (passwordless)* unless you want it separately.
3. **Project settings (gear icon) → General → Your apps → Web (`</>`) → Register app**. You do **not** need Firebase Hosting.
4. Record only these two public values from **Project settings** / the Web SDK snippet:
   - `projectId` → `FIREBASE_PROJECT_ID`
   - `apiKey` → `FIREBASE_API_KEY`
5. Under Authentication **Settings → Authorized domains**, review the domains relevant to your email actions (`waqartufail.github.io` if using a continue URL). For this implementation, Firebase sends its standard confirmation/reset links directly, so no custom redirect is required.
6. Optional Executive **password** login: add the existing Executive email under **Authentication → Users → Add user** with a temporary password. After cutover, its first sign-in will offer email verification. Existing Google Executive sign-in is preserved separately and does not require creating a Firebase user.
7. Each existing merchant who needs password login will also need an **Authentication → Users → Add user** account with the *same email* as their imported store. Give them their temporary password privately, then have them use **Forgot password? Send reset email** to set a new one and verify their email. **Do not add another StoreEngine store** for existing merchants; their data is imported into D1.

Do not share passwords or reset links in GitHub, chat, or terminal transcripts. Firebase's Web API key and project ID are **public configuration**, not an admin/service-account secret.

## Step 2 — Put the new migration code in the existing repository

Use the included changed files (keep all folders/paths) in the existing **StoreEngine-PK** GitHub repository. Use a separate branch for review and testing if possible. **The distribution ZIP intentionally excludes root and `github-pages/central-config.js`**, so extracting it will not overwrite your existing live Codespaces address or Google OAuth configuration. Edit those two files manually during final cutover in Step 6.

**Keep your existing private Codespace `workspace.json` out of Git and outside `github-pages/`.** Do not replace the private checkout-service files. The built HTML pages already contain the new login UI, but do not enable Firebase mode in `central-config.js` yet.

The personalized ZIP supplied for your project includes an ignored `cloudflare/wrangler.jsonc` with your Firebase Project ID, public Web API Key **and existing D1 UUID already filled**. **Do not run the copy command below when using this ZIP**: it would replace the configured file with an empty template. If that file is missing (for example, you are using the source repository directly), create it from the blank example in a Codespaces terminal:

```bash
cd /workspaces/StoreEngine-PK
cp cloudflare/wrangler.example.jsonc cloudflare/wrangler.jsonc
```

If you use the blank example rather than the personalized ZIP, edit `cloudflare/wrangler.jsonc` and replace these placeholders. The personalized ZIP is **already configured**:

| Wrangler field | Where to find it |
| --- | --- |
| `FIREBASE_PROJECT_ID` | Firebase Project settings → General → Project ID |
| `FIREBASE_API_KEY` | Firebase Project settings → General → Web app's `apiKey` |
| `database_id` | Cloudflare Dashboard → D1 → `storeengine-db` → database UUID |

The Worker name is intentionally `storeengine-api` to target your existing Step 3A test Worker. Keep `PAGES_ORIGIN` as `https://waqartufail.github.io` unless the actual Pages domain has changed. **Do not commit `cloudflare/wrangler.jsonc` if it contains account-specific configuration;** the example file is enough for Git.

## Step 3 — D1 schema (preserves other tables)

Cloudflare account login (interactive in your own Codespace/browser):

```bash
npx wrangler@latest login
```

Review the target D1 name/UUID before executing. The script only uses `CREATE TABLE IF NOT EXISTS` and `CREATE TRIGGER IF NOT EXISTS`, with no `DROP`:

```bash
npx wrangler@latest d1 execute storeengine-db --remote --file=./cloudflare/schema.sql --config=./cloudflare/wrangler.jsonc
```

It creates the `workspace_meta`, `workspace_chunks`, `workspace_guard`, `auth_sessions` and `rate_limits` tables. This is a chunked, transaction-safe adapter for the existing JSON-based business engine; larger-scale data should later be normalized into dedicated D1 tables.

## Step 4 — Worker deploy + private one-time import

**Backup your private Codespace workspace** to a private location you control before importing. Nothing below deletes that original file.

1. Set a long random, private **one-time bootstrap token** in your own shell (do not paste it in chat or commit it):

   ```bash
   export STOREENGINE_BOOTSTRAP_TOKEN="$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')"
   ```

2. Add the **same** token to Cloudflare Workers as a secret. This shell redirection sends the value without displaying it in a terminal command argument:

   ```bash
   printf '%s' "$STOREENGINE_BOOTSTRAP_TOKEN" | npx wrangler@latest secret put BOOTSTRAP_TOKEN --config=./cloudflare/wrangler.jsonc
   ```

3. Deploy only when Firebase and the D1 schema are configured. **This replaces the current `storeengine-api` test Worker code**, not the Codespaces backend:

   ```bash
   npx wrangler@latest deploy --config=./cloudflare/wrangler.jsonc
   ```

4. Open https://storeengine-api.samar4250.workers.dev/health . Expected *before import*: `{"status":"ok","database":"connected","initialized":false}`.

5. Import the existing private workspace **once** directly from its Codespace, without putting it in Git:

   ```bash
   node cloudflare/import-workspace.mjs https://storeengine-api.samar4250.workers.dev
   ```

   By default, this reads `/workspaces/.store-engine-private/StoreEngine-PK/workspace.json`; optional second argument is a different absolute private file path. If the file is missing, find your Codespace's `NW_DATA_DIR` setting first. The Worker rejects an import into a non-empty workspace; **do not reset D1** as a workaround.

6. Health should then report `"initialized":true`. Remove the one-time secret after the successful import:

   ```bash
   npx wrangler@latest secret delete BOOTSTRAP_TOKEN --config=./cloudflare/wrangler.jsonc
   unset STOREENGINE_BOOTSTRAP_TOKEN
   ```

## Step 5 — Test before switching public Pages

With Firebase Email/Password enabled, perform a staged test before taking old Codespaces offline:

- Check `/health` from a browser: `status=ok`, `database=connected`, `initialized=true`.
- Check `GET /api/directory` on the Worker: existing shops are present. Avoid exposing private workspace.
- Existing Executive Google sign-in: **must use a frontend pointed at the new Worker to test**. A separate temporary Pages branch or copy of the portal is safer than replacing your live `central-config.js` prematurely.
- Executive Firebase password sign-in (if needed): matching Firebase user exists and email is verified.
- Existing merchant Admin Firebase sign-in: create Firebase account with exactly the imported merchant's email, verify email, and confirm correct products, orders and stock.
- Eligible new merchant registration starts a 14-day Trial with no approval step. Production merchants verify their Firebase email and start the trial on their first verified sign-in; DEV and QA can start it immediately when their existing verification waiver applies. Existing pending or rejected registrations stay under Executive review.
- One small **real** checkout → confirm matching Order ID, stock decreases exactly once. Keep a record/backup to reconcile any test order.
- Password reset: **Forgot password? Send reset email** should send the Firebase reset link to a registered email.

Never run an identical real order against both the old backend and the new Worker after switching; their databases are separate and would diverge.

## Step 6 — Final cutover (only after tests pass)

Update the **actual GitHub Pages** `central-config.js` (root and/or `github-pages/` depending on the Pages publishing source):

```js
window.NATUR_WALA_CHECKOUT_ORIGIN = "https://storeengine-api.samar4250.workers.dev";
window.NATUR_WALA_AUTH_MODE = "firebase";
window.NATUR_WALA_FIREBASE_API_KEY = "YOUR_PUBLIC_FIREBASE_WEB_API_KEY";
```

The Worker URL must **not** end with `/health` or `/api`. Preserve `window.NATUR_WALA_GOOGLE_CLIENT_ID`, `window.NATUR_WALA_PLATFORM` and other existing settings. Commit only the public configuration and deployment files. Wait for GitHub Pages deploy; test `/admin.html`, `/executive.html`, storefront, order and stock. Existing browser sessions will need to sign in again.

**Rollback:** keep the old Codespaces service running and the original `central-config.js` origin recorded. If anything fails *before taking real Cloudflare orders*, switch the Pages origin back. If new orders have been placed in Cloudflare, reconcile them and stock against the old workspace before rollback; switching URLs alone does not merge the databases.

## Local tests (without Cloudflare credentials)

```bash
node cloudflare/test-worker.mjs
node cloudflare/test-client.mjs
npm ci --prefix frontend
npm run build:local --prefix frontend
```

`test-worker.mjs` checks bootstrap/auth, simultaneous stock=1 checkout, duplicate order idempotence, deactivation, and Pending merchant signup using a local SQLite D1 test double. It does not replace an end-to-end deployment test.

### Important constraints

- **Firebase Spark / Cloudflare free tiers:** no always-on Node process; Workers respond to requests. Traffic, CPU, D1 reads/writes/storage and Firebase email/identity quotas limit free use. Firebase has daily email quotas. For sustained high traffic, check current official limits before launch.
- The current Worker serializes the legacy application state JSON into D1 **chunks** for compatibility, capped at about **2.4 million UTF-16 characters** (40 chunks) per workspace so each atomic batch stays within the Free tier's 50-query limit. Huge base64 photos/video or catalogs can exceed that, or the Worker CPU limit, sooner. Later move media to object storage (R2 billing requirements may vary) and normalize orders/inventory into D1 rows.
- Legacy password digests are deliberately **not** imported into D1. Google Executive login is verified separately and unchanged; Firebase handles new password credentials.
- Keep the original Codespace as a read-only recovery copy after cutover; do not continue taking orders on both backends.
