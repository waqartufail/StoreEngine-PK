# Fresh release verification

For the fresh Pages package, run the following commands from frontend. Tests use an isolated temporary service data folder, generated credentials, and separate mobile and desktop Chromium contexts.

```bash
npm ci
npx playwright-core install chromium --only-shell
npm run build:local
node tests/codespaceCheckout.mjs
NW_FULL_ROOT=1 node tests/codespaceCheckout.mjs
TEST_LOCAL_FILE="$PWD/../store.html" node tests/browser.mjs
npm run build
```

The shared checkout tests start with zero stores, register two merchants, verify Executive-only custom plans, mobile store selection, independent inventory, failed checkout handling, order numbers, live stock, idempotency, the last-unit race, and service restart. The local-file walk-through registers and approves a new merchant in a fresh browser context.

For the ASP.NET API use a disposable PostgreSQL database and set TEST_URL, QA_OWNER_EMAIL and QA_OWNER_PASSWORD. Run python3 tests/api_smoke.py from the project root. The test creates synthetic merchants and exercises role restrictions, expiry, shipping, checkout and stock concurrency. Other suites designed for earlier sample catalogs or historical snapshot publishing need their original fixtures and modes.

No live shipment, Google login, payment transfer, or user deployment is performed by these tests.
