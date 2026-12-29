# Self-healing phase 1

DEV and QA Pages gateway retries GET requests (except events) at most twice on temporary errors. Writes are never automatically replayed by the gateway. Existing offline queue handles explicitly supported idempotent edits. No new paid services.

Each DEV/QA Worker has a five-minute Cron trigger that checks its own D1 and workspace metadata. Last observation and sampled incident/recovery counters are kept in a separate service_health table; console logs can still show failures when D1 is down. Executive > System health & recovery shows only the current environment, refreshes every 30 seconds while visible, and marks stale data when checks fail.

Deploy Worker then Pages from the correct branch, with API binding pointing to the matching Worker. Smoke test /api/connection-health and /api/directory, then Executive health. Never bootstrap, reset, or restore D1 as an automated outage response.

Not included: external outage monitoring, independent failover, distributed circuit breaker, automatic rollback, alert delivery, cross-environment dashboard, or guaranteed recovery from a Cloudflare-wide outage. A Worker cannot restart Cloudflare itself. Rollback automation requires scoped deployment credentials, verified stable artifacts, and compatibility checks before restoring code. Production cron not enabled.
