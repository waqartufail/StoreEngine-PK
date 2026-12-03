# Optional custom domains — Cloudflare Pages
Default registration, subscription and storefront URLs remain unchanged. No Buildzy-owned purchased domain is required.

## One-time platform setup
For each DEV, QA and MAIN API Worker, configure CUSTOM_DOMAIN_ACCOUNT_ID (Cloudflare account ID) and CUSTOM_DOMAIN_TOKEN (secret, account Pages Write permission). Existing PAGES_ORIGIN identifies the environment Pages project; it must be the canonical https://<project>.pages.dev URL. Never commit the token. Bind Pages API service to the corresponding environment Worker. Configure Pages Functions to fail closed (not fail open), and deploy all-route hostname middleware before allowing merchant hostname registration. Verify every portal and API route on a customer hostname is denied except the store-specific storefront allowlist. Pages invocation quotas and custom-domain limits apply. Do not enable purchases until the end-to-end checks pass.

## Merchant flow
1. Register and use normal Buildzy store URL; no domain required.
2. Purchase a subdomain's parent domain independently; pay optional one-time Buildzy entitlement fee and await Executive approval.
3. Enter www/shop hostname; add ownership TXT. Click Connect domain to register the hostname in Pages. Set DNS-only CNAME to the environment Pages hostname. Retry Connect until Pages status is active and CNAME is verified.
4. Primary link switches only after verification. Default Buildzy query/path links redirect with product/category/order query parameters preserved. Previous active hostname remains primary during replacement. After successful replacement, prior verified hostname redirects while its DNS and Pages registration remain intact. Retired history is retained even after cleanup. No automatic registrar updates or apex support.
5. Saved store data changes appear via the same connected storefront; platform bundle updates use normal Pages deployments. Store data and IDs are not migrated.

## Verification and operations
Before production, test hostname registration, DNS, TLS, anonymous checkout, gift card, product detail redirects, tenant isolation, deactivated stores, failure modes, prior domain replacement, cleanup, and disconnect. Customer authentication may require Firebase authorized domains and additional auth testing. Executive can disconnect; Pages domain cleanup is manual. Remove obsolete custom domains in the correct Pages project, not the entire project. Historical DNS ownership is not continuously monitored; disconnect/clean up lost domains promptly. Existing SaaS-hosted domains require explicit migration review; no silent migration.

Official documentation: https://developers.cloudflare.com/pages/configuration/custom-domains/ and https://developers.cloudflare.com/api/resources/pages/subresources/projects/subresources/domains/
