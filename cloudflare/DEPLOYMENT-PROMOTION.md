# StoreEngine deployment promotion

The permanent environments are DEV, QA and MAIN. Each has its own Worker and D1 database.

| Environment | Git branch | Worker | D1 database |
| --- | --- | --- | --- |
| Development | dev | storeengine-api-dev | storeengine-dev-db |
| Quality assurance | qa | storeengine-api-qa | storeengine-qa-db |
| Production | main | storeengine-api | storeengine-db |

Use pull requests from dev to qa and from qa to main. Use merge commits, not squash or rebase, to preserve the promotion history.

The StoreEngine CI workflow validates the source branch, environment configuration, local Worker integration tests, Firebase client tests and frontend build. Require both destination-specific CI checks in the corresponding GitHub ruleset. Do not promote a failed build.

Cloudflare Workers should build their own production branch using the corresponding Wrangler configuration. Disable additional preview builds. The DEV and QA Pages projects should also deploy their own production branches with no additional preview branches.

Before a production release, verify the actual QA Worker and Pages deployments, API health and manual functional tests. A successful pull request CI run is not proof of a successful Cloudflare deployment. Do not delete or reset databases as part of a normal release.
