# Custom Domain add-on (one-time license)
 
This release supports one customer subdomain per active store. The entitlement is independent of plan fees and remains after a hostname is disconnected. A normal active store plan is still required. Payments use existing platform methods and Executive manual reconciliation. All environments use configured payment methods; new purchases fail closed until infrastructure configuration exists. Automated tests use an isolated fake backend, not a runtime payment method.

## Infrastructure setup (not provisioned by this commit)
1. Purchase/control a platform DNS zone, enable Cloudflare for SaaS, and configure a proxied fallback origin and customer CNAME target. Follow the official Worker-as-origin guide: https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/worker-as-origin/
2. Assign the appropriate environment API Worker as the fallback route. Use separate hostnames/zones and D1 databases for DEV/QA/MAIN. Ensure no platform-admin host is routed as a customer storefront.
3. Set these Worker bindings/vars in the environment-specific Wrangler config (no real credentials in Git):
   - CUSTOM_DOMAIN_API_HOST: the canonical workers.dev API hostname (host only)
   - CUSTOM_DOMAIN_TARGET: the SaaS customer CNAME target (host only)
   - CUSTOM_DOMAIN_ZONE_ID: the Cloudflare SaaS zone ID
   - CUSTOM_DOMAIN_TEMPLATE_URL: fixed HTTPS URL ending in /domain-storefront.html from this environment's Pages build
   - CUSTOM_DOMAIN_TOKEN: secret, a least-privilege zone-scoped API token with SSL and Certificates Write permission (zone-scoped). Set via Wrangler secret or dashboard; never put it in a vars block.
4. Executive publishes a positive one-time fee and configures payment methods. Merchant submits reference; Executive verifies actual payment before approval. Historical simulated pending requests must be rejected; existing records are retained for review.
5. Merchant enters www/shop subdomain; system reserves it and creates a random TXT challenge. Merchant adds DNS-only CNAME and TXT records as shown. Executive manually creates a Cloudflare custom hostname in the correct zone. Wait for hostname and SSL to become active. Executive selects Verify DNS & SSL, activate. The Worker checks TXT, CNAME and Cloudflare status using the read-only API before routing the domain.
6. Test HTTPS, cross-store requests, Admin/Executive URL denial, product details, checkout, stock updates, and domain disconnect. Remove disconnected custom hostnames separately in Cloudflare. Merchant self-service creation is now supported; deletion remains manual. Root/apex domains and proxied customer CNAMEs are not supported in this first version. DNS/SSL can change after verification; the initial activation check is not continuous monitoring.

Customer-host requests are bound to an approved active store and a small public API allowlist. The storefront bundle is public browser code only, no Admin/Executive entry points, credentials, or DB access. Repository source is currently public; making it private and reviewing export/supply-chain protections is separate work.

Cloudflare docs: https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/domain-support/hostname-validation/

## Changing a merchant hostname
Admin selects Update domain name and confirms the replacement. The old hostname stops routing immediately; the paid license and canonical platform store URL remain unchanged. A new request ID and ownership TXT token are created. Executive must complete the DNS/SSL checklist and run Check DNS & SSL readiness before the activation button is enabled. Activation checks external DNS and Cloudflare again. Remove retired custom hostnames from the correct Cloudflare zone, address obsolete merchant DNS records and confirm cleanup in Executive. Retired hostnames cannot be reserved until cleanup is acknowledged. Cleanup acknowledgement is manual, not an API deletion. Never remove the active platform zone merely to clean up one merchant hostname.

## Self-service connection
After entitlement approval, merchant saves a subdomain, adds DNS-only CNAME and ownership TXT, and clicks Connect domain. The Worker checks both DNS records before creating a hostname via Cloudflare API. It activates only after Cloudflare reports active hostname and certificate and a final DNS verification. Pending SSL can be checked again. Executive can retain manual recovery controls and retired-hostname cleanup. Do not expose the API token to the browser. Infrastructure must be provisioned before use; token presence alone does not establish permissions. No automatic registrar changes or domain purchase.\n