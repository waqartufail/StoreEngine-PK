# Buildzy Developer SDK v1.0.0

Node.js 20+ (buildzy.mjs) and Python 3.10+ (buildzy.py). No runtime dependencies. Download the SDK to your server project. Never put live credentials in browser code, public repositories, logs or URLs.

## Environments
- DEV: https://storeengine-dev-web.pages.dev
- QA: https://storeengine-qa-web.pages.dev
- Production: https://storeenginepk.pages.dev

Each environment has independent credentials, database and API base /api/v1. Use DEV for real API integration testing with a dedicated test store. The synthetic sandbox at /api/developer/sandbox is stateless and cannot mutate a store.

## Private app authorization
1. Primary Admin enables Public API and registers a private app in Developer Tools → Developer Center. Obtain its Client ID.
2. On your own server, call createPkce() / create_pkce(). Save the private verifier securely; give only the challenge to the merchant.
3. Admin selects Authorize, checks scopes and explicitly approves. Transfer the one-time code securely within five minutes.
4. Exchange using JSON POST /api/developer/token with grant_type=authorization_code, client_id, code and code_verifier. The bearer token expires in one hour. Store the rotating refresh token securely; call refreshToken / refresh_token with client ID before its 30-day expiration. Persist both replacement tokens atomically and never use the previous refresh token again. Manual PKCE remains supported; browser consent is available using a registered callback.
5. Use the access token only in the selected environment. One active app token; a new exchange replaces the old one. Editing/disabling/revoking the app removes existing access.

## JavaScript example
```js
import {createPkce, exchangeCode, BuildzyClient, sandbox} from "./buildzy.mjs";
const demo = await sandbox("products");
const pkce = createPkce(); // Save verifier privately and give challenge to merchant.
// After merchant approval, supply the code and saved verifier:
const grant = await exchangeCode({environment:"dev",clientId:process.env.BUILDZY_CLIENT_ID,code:process.env.BUILDZY_CODE,verifier:process.env.BUILDZY_VERIFIER});
const client = new BuildzyClient({environment:"dev",token:grant.access_token});
const products = await client.listProducts({limit:20});
```

## Python example
```python
import os
from buildzy import create_pkce, exchange_code, BuildzyClient, sandbox
demo = sandbox("products")
pkce = create_pkce()
# After approval, use the original saved verifier.
grant = exchange_code(os.environ["BUILDZY_CLIENT_ID"],os.environ["BUILDZY_CODE"],os.environ["BUILDZY_VERIFIER"])
client = BuildzyClient(grant["access_token"])
products = client.list_products(limit=20)
```

## API and webhooks
Read OpenAPI at /api/v1/openapi.json. Scopes and optimistic version checks apply. Product create requires UUID requestId; COD order creation requires a fresh quoteKey and exact expectedTotal. Do not automatically retry writes with new IDs. Only retry the same original idempotent request as documented. Handle 401/403/409/429 explicitly. SDKs throw BuildzyError with status and request ID when available. No automatic retry or redirect following.

Webhook receiver: verify X-Buildzy-Signature and X-Buildzy-Timestamp with verifyWebhook / verify_webhook using the exact raw body and the configured secret. Reject invalid signatures and stale timestamps, durably deduplicate event IDs and process only after successful verification. Respond 2xx after acceptance. The helper verifies signatures, not durable replay storage.

## Help and release notes
v1.0.0: private app registrations, scoped authorization, synthetic examples, API v1 client and webhook verification. Contact Buildzy Support via Admin → Store Settings → Buildzy Support. Public marketplace apps, app billing and developer partner accounts are separate upcoming features.

## Browser authorization
Register the exact HTTPS callback URL on the private app (no query or fragment). Generate PKCE and a cryptographically random state on the integration server; persist both with the initiating session. Use authorizationUrl / authorization_url to open the merchant consent screen. Buildzy verifies the registered callback and scopes, then redirects with code and state (or access_denied and state). Verify the returned state against your session before exchanging the code with the original verifier and exact redirect_uri. Token endpoint accepts JSON or application/x-www-form-urlencoded. Never log callback codes. This flow is for merchant-owned private apps, not a public cross-tenant OAuth provider.
