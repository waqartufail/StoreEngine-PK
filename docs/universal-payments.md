# Universal payment engine — foundation

The reviewed adapter registry identifies providers by stable adapter ID, not merchant display name. Existing Safepay records migrate lazily by name. Store credentials remain encrypted and tenant scoped. Planned providers are non-executable; no arbitrary merchant URL is fetched. Safepay runs only in DEV sandbox. Hosted behavior is preserved; Embedded remains experimental until real enrollment succeeds.

Server adapter contract: testConnection, createSession, fetchStatus, diagnostics, verifyCapture, verifyWebhook, checkoutDescriptor. Shared catalog describes capabilities and allowed hosted destinations. Storefront uses a renderer registry. Existing transactional session storage and finalization remain backward compatible; payment lifecycle refund and reconciliation primitives exist but external execution is not yet wired.

Remaining: provider certification, country and currency expansion, dedicated shopper authentication where required, provider-specific refund and settlement adapters, Executive-reviewed custom hosted schema and SSRF-safe execution, durable ledger and routing, operational monitoring. Never claim a provider is active until its integration is verified. Existing pending sessions are not retried or canceled by this migration.
