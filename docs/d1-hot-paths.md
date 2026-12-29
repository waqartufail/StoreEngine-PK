# Buildzy D1 request paths

## Scope and evidence

The fixture in `cloudflare/qa02Lifecycle.test.mjs` runs the Worker with SQLite, both with the legacy workspace and with 22 partitioned tenants. Run it with Node 24 from the repository root. The DB_PLAN record contains the actual SQL and SQLite plan output. Run `node cloudflare/test-worker.mjs` for transaction conflicts, store isolation, session and checkout regression and `node cloudflare/test-client.mjs` for polling. These run without a Cloudflare account.

The tests establish local behavior. They cannot establish the active generation, row charges, provider connectivity or daily headroom on a deployed binding. No activation or restore is part of the optimization.

## Request and query inventory

| Path | Required reads and writes | Limits on reuse |
|---|---|---|
| All Worker requests | Fresh control row by primary key. Active recovery validates the separate binding and marker. | Never reuse cutover, freeze, identity or maintenance results. A missing control table is distinct from an incomplete row. |
| Authentication | Session by token hash, expiry, actor, MFA policy, session stamp and trusted device when required. Login and reset retain atomic throttles. | The validated session is local to a request. Recheck after security boundaries. Password reset delivery skips the workspace. Password reset completion keeps actor discovery and revocation. |
| Executive access, email settings, heartbeat, fees, login and logout | Global partition without store directory. Heartbeat writes presence. Auth email configuration and grants remain fresh. | The full presence view intentionally loads customer identities, staff, admin and Executive activity only when requested. A heartbeat returns no identities. |
| Owner stores and plans | Revision-checked store projection or directory and global fallback. Admin presence joins sessions by hash. | Full directory needed for store lists and market counts. Aggregate last-seen reports include offline history. |
| Admin access and package access | Tenant directory by generation and ID plus global data. Older summaries lacking account status and staff requests use tenant chunks. | Read package policy for every authorization. Access marks presence under the tenant lease. |
| Admin paginated products, orders and customers | Batched workspace revision, ready marker, tenant block metadata, position range and matching authorization projection. Check current revision again after reading policy. | Missing or stale data falls back to the tenant and repeats authorization. No partial store list is published as the global model. |
| Admin settings, products, customers, orders, dashboard, profile, providers, subscription payments, plans, domains and staff reads | One store plus global state on the selected GET routes. | Global changes, slug uniqueness, team changes and other cross-tenant validation keep their authoritative scope. |
| Hosted store, revision, events, developer and public API reads | Platform store lookups use slug or ID. Custom domains resolve the directory first, then check revision and host against the selected tenant. | Keep global alias and regional checks for non-platform hosts. Public API credentials are checked again after admission. |
| Customer checkout, payment verification, webhooks and renewals | Scoped business data and global counters in guarded transactions. Subscription webhooks without a store reference require unique contract discovery. | Retain stock, payment, webhook, retry and idempotency guards. Do not split an over-budget write into separate commits. |
| Scheduled maintenance | Cursor chooses the next eligible store. Single-store snapshots for scheduled commerce, delivery, push and marketing. | Keep job cadence and tenant leases. Full archives, restoration and reconciliation retain complete reads. |
| Health and preflight | Global data for initialization and origin checks. Health still performs a connectivity check. | DEV live health is manual. Retry-After is respected by the read recovery helper. |

## Query plans and indexes

Local EXPLAIN QUERY PLAN on the fixture produced the following searches.

| Operation | Index and constrained columns |
|---|---|
| Delete aliases before the added index | sqlite_autoindex_partition_slugs_1 (generation=?) |
| Delete aliases after the added index | partition_slugs_store (generation=? AND store_id=?) |
| Resolve an alias | sqlite_autoindex_partition_slugs_1 (generation=? AND slug=?) |
| Read directory entry | sqlite_autoindex_partition_directory_1 (generation=? AND store_id=?) |
| Read ordered chunks by ID or slug | sqlite_autoindex_partition_chunks_1 (generation=? AND scope=?) |

The extra index costs one entry per alias and avoids scanning the generation on each scoped delete. Existing partitioned databases receive it on scheduled index maintenance. The migration schema also includes it. Legacy databases do not create partition tables through index maintenance. Existing session expiry, session store/role and presence store/version indexes remain in use. The entity tables use their store/position primary key to select a bounded block range. See [quota operations](d1-quota.md) for the current format. Avoid duplicate indexes for those lookups.

## Caching and instrumentation

Store only immutable public origin lists and successful schema setup results. The per-binding cache holds at most 48 scoped entries. Normal expiry is five minutes and scheduled index verification expires in an hour. Changing project, origin, binding or configuration key prevents reuse. Call `invalidateStatic(db)` after a local schema change. Old pending completions cannot repopulate the replacement cache. Other isolates revalidate on expiry. Request wrappers share successful initialization by underlying binding and keep pending database I/O request-local. Failed setup is retried. The DEV package migration keeps its guarded update and marker in one atomic batch.

BUILDZY_API_PERFORMANCE contains a route template, method, HTTP status, elapsed time, attempted statement count, metadata coverage, SQL duration and supplied row totals. Batch counts include submitted statements even if the batch fails. Failed calls include expected missing-table probes. first and raw expose no statement metadata. Zero reported rows with unmeasured queries does not mean a free read. No SQL, token, body, slug, query string or dynamic identifier belongs in a route label.

## Browser timers

The shared poller stops scheduling when hidden, coalesces resume events while running, backs off to at most two minutes and removes listeners on cleanup. Dashboard and catalog revision checks retain their eight-second base interval. Hosted lists refresh every 30 seconds and on focus without the Worker single-frame SSE reconnect loop. Booking refresh retains its four-second base interval. Payment return checks have a separate 20-attempt bound with a three-second normal interval and up to twelve seconds after errors. Subscription verification keeps its deadline. The client only shares concurrent identical GETs within the same service and session. Mutations invalidate outstanding read sharing.

Presence, domains, help, gift cards, staff, health, storefront support, offline synchronization and traffic use visibility-aware polling. Static export publication checks use their existing conditional HTTP checks without D1. Countdown, popup status and carousel timers do not poll D1.

## Operational verification

Inspect the correct DEV binding after quota recovery before drawing conclusions about live storage. A read-only check of sqlite_master for partition_mode followed by a lookup of generation at id 1 identifies the active mode. Absence means legacy storage. Any other error needs investigation. Keep the DEV migration separate, with the original workspace retained, a verified backup, staged data verification and revision-guarded activation. Do not activate during routine testing. Use manual DEV live health only after quota recovery. Compare representative route samples with measured and unmeasured fields separated before assigning savings.
