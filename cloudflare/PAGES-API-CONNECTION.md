# DEV and QA Pages API connection

The hosted DEV and QA browser now sends API traffic to its own Pages origin. Pages Functions forward requests to the corresponding Worker through an internal service binding. Never point a DEV or QA project at the production Worker.

| Pages project | Production branch | Service binding name | Worker |
|---|---|---|---|
| storeengine-dev-web | dev | API | storeengine-api-dev |
| storeengine-qa-web | qa | API | storeengine-api-qa |

The Pages project's **production** binding corresponds to its configured production branch (dev or qa), not the Buildzy production environment. Configure the preview binding to the same environment if preview deployments are enabled. Keep all existing bindings. No D1 binding, Firebase project, secret, or workspace should be reset.

Cloudflare Pages build settings: repository root; build command `npm ci --prefix frontend && npm run build:local --prefix frontend`; output directory `github-pages`. Deploy from the repository root so the functions directory is included. Deploy the matching Worker first and then Pages. For a manual DEV deployment use `npx wrangler deploy --config cloudflare/wrangler.dev.jsonc` and `npx wrangler pages deploy github-pages --project-name=storeengine-dev-web --branch=dev` after building the latest source.

Read-only smoke checks:
```sh
curl -fsS https://storeengine-dev-web.pages.dev/api/connection-health
curl -fsS https://storeengine-dev-web.pages.dev/api/directory
curl -fsS https://storeengine-dev-web.pages.dev/admin.html | grep -o 'Buildzy API connection failed' | head -1
```

Health must report `status: ok`, `environment: dev`, `worker: storeengine-api-dev`, and `initialized: true`. Repeat with the QA hostname after QA promotion and deployment. Check login and store data without making a test order until health is confirmed. No automatic cross-environment fallback or mutation retries are permitted. The gateway uses canonical environment origin plus an explicit environment guard in the Worker. Existing production and legacy frontend routing remains unchanged.

A missing binding, wrong environment, old Worker, or network failure now has a diagnostic response rather than a generic connection failure. This does not guarantee that the backend will always be available; Cloudflare limits, actual outages, and database errors still require investigation.
