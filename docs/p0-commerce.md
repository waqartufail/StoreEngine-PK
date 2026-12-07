# P0 commerce batch

Sandbox-only full and partial refunds use the Safepay tracker refund endpoint with currency and integer minor units. Reserve a unique request before external calls; check capture balance before and after, validate direct acknowledgement; ambiguous outcomes remain Review and block subsequent refunds. No live refund or automatic retry. Existing refund records and growth reversal are preserved. No automatic stock restoration. Manual provider review needed for uncertain responses. Provider contracts: https://safepay.alihamas.pk/openapi.json and https://safepay.alihamas.pk/docs/payments/modify-payments/refund.

Courier registry dispatches PostEx booking and tracking through one adapter interface. Other carriers are placeholders, not executable. Merchant email and SMS provider credentials are tenant-bound AES-GCM, and queued jobs are bound to provider revisions. Automatic FX reference estimates use Frankfurter v2 with stale-date checks. FX is not a settlement rate. Live carrier integrations, payouts and actual foreign currency payment remain pending.

DHL Unified Tracking adapter added, tenant-specific key encrypted under a separate scope. Sandbox/live read-only lookup, exact shipment identity, no booking or rate changes. Other carrier adapters still pending. Live DHL contract requires testing with merchant key.
