# D1 quota operations

## Executive dashboard and account audit

System Health displays the current UTC day, reset time, observed requests, metadata coverage and warnings. Access is restricted to Executive sessions. The dashboard does not add SQL for telemetry. Local observations follow the current Worker instance, reset at midnight UTC and exclude unmeasured queries, other instances and scheduled jobs. When the provider rejects a request for daily capacity, the client can show that error even if dashboard authentication cannot reach D1.

For shared account totals, configure BUILDZY_D1_ACCOUNT_ID and a dedicated read-only BUILDZY_D1_ANALYTICS_TOKEN on the intended Worker through the secret manager. Use Account Analytics Read for that account only. Do not reuse write-capable deployment secrets. No token belongs in the browser, Git or logs. A dashboard request can fetch Cloudflare Analytics at most once per five minutes per warm binding and configuration. There is no scheduled analytics poll. Failed refreshes are marked stale. Missing credentials and empty reports leave remaining account capacity unknown.

Run `node cloudflare/d1Audit.mjs` with the same environment variables for a read-only report. Pass a UTC date in YYYY-MM-DD format for a historical day. This queries the Cloudflare GraphQL API without querying D1. Account totals include all returned databases. DEV and QA attribution uses the exact Wrangler database IDs. Other databases including production, preview and any unrecognized recovery database are counted in the reserve. Verify the mapping when changing bindings. The dashboard shows account totals and the current environment only. The command reports each allocation separately.

[Cloudflare Free pricing](https://developers.cloudflare.com/d1/platform/pricing/) specifies 5 million reads and 100,000 writes per UTC day. The default planning shares are DEV 25%, QA 10% and a 65% reserve for other workloads. Change BUILDZY_D1_DEV_PERCENT and BUILDZY_D1_QA_PERCENT to positive integers whose sum is below 100. These are advisory budgets. The dashboard warns at 75%, 90% and 100% of either dimension. Analytics may lag. Keep live QA paused when the account is exhausted, regardless of the environment share. [Cloudflare metrics reference](https://developers.cloudflare.com/d1/observability/metrics-analytics/).

## QA and recovery behavior

Core CI, Worker SQLite fixtures, browser fixtures and the local authentication emulator remain automatic. Ten deployed QA workflows require a manual DEV dispatch and use_live_quota. Choose one environment for a multi-target suite. Live QA jobs share a concurrency group. Run one at a time. Manual DEV health performs one verification pass. Do not promote QA or production as part of measurement.

Quota exhaustion returns HTTP 503, D1_DAILY_QUOTA, no-store and a Retry-After in seconds until UTC midnight. The Pages health proxy preserves that delay for the matching environment. Background reads wait through the delay. Payment and order mutations are never automatically replayed by this logic.

## Pagination

Products, orders and customers use a session-bound snapshot derived from the collection, page size, tenant, generation and workspace revision. The first response supplies the marker. Pass it in the snapshot query parameter on later pages. The hosted browser restarts the full read once on a conflict, then reports failure. Permission checks still apply to every page, including the authoritative fallback.

A versioned readiness marker distinguishes 50-item blocks from the previous one-row-per-item projections. Position -1 contains the total, revision and store identity. Missing, damaged, mismatched or obsolete projections fall back to authoritative storage. A guarded transaction replaces only the selected tenant and collection. The original size bounds remain. No business data migration or manual cache deletion is required.

## Reproducible measurements

Using Node 24, run `node cloudflare/d1Benchmark.mjs ../baseline .` from the repository root with a trusted baseline checkout. The script disables network requests. It creates independent in-memory SQLite fixtures, checks the responses and reports 30 warm samples after three initial requests per route. SQL counts include attempts. Returned rows measure data transfer, not D1 rows scanned. Changes are SQLite total_changes deltas per request, excluding index maintenance. Latency includes Worker execution and excludes transport. Compare like-for-like release windows with the read-only audit before estimating any provider savings.
