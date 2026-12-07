# N-series development status

N-10: bulk email/SMS campaigns now queue the complete explicitly consented audience up to 1,000 atomically; larger audiences fail without queueing. Provider acceptance is not delivery. N-11: accessible selectable visual workflow stages for the three supported triggers, not an arbitrary graph builder. N-12: bounded rotating candidate scans and idempotent workflow queueing; actual delivery requires configured tenant provider and end-to-end validation. Unit tests cover audience bounds and candidate rotation. D1 integration and browser testing remain required.

N-01/02 sandbox only; N-04 reference FX only; N-06 PostEx only for booking; N-07 DHL tracking only; N-08/09 tenant credentials for Resend/Vonage. N-03 automatic payouts, N-05 actual multi-currency settlement, N-13–18 external channel sync, N-19 customs/duties, N-20 reviewed payout adapters remain unimplemented. Do not enable unreviewed live financial or channel providers.

N-19 partial: merchant-configurable country customs disclosure and optional non-binding recipient-paid estimate, shown in the storefront checkout without altering payable totals. No HS-code/tariff service, landed-cost calculation, prepaid customs, customs declaration or carrier collection. N-04 additionally rejects malformed or future rate dates.
