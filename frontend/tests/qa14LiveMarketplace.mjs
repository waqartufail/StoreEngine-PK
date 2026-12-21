async function readyCountries(p){
 for(let i=0;i<4;i++){
 await p.locator('select[name="businessCountry"]:enabled option[value="PK"],button:has-text("Retry loading countries")').first().waitFor({state:"attached",timeout:20000});
 const btn=p.getByRole('button',{name:"Retry loading countries"});
 if(!await btn.isVisible())return;
 await p.waitForTimeout(1500*(i+1));if(await btn.isVisible())await btn.click();
 }
 await p.locator('select[name="businessCountry"]:enabled option[value="PK"]').waitFor({state:"attached",timeout:20000});
}

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const BASE = "https://storeengine-qa-web.pages.dev";
const run = process.env.GITHUB_RUN_ID || Date.now();
const slug = `qa14a-${run}-${randomBytes(3).toString("hex")}`;
const email = `${slug}@example.com`;
const password = "Q!a9" + randomBytes(24).toString("hex");

const results = [];
const requests = [];
let browser;

function report(id, status, detail) {
    const result = { id, status, detail };
    results.push(result);
    console.log("QA14_MARKETPLACE " + JSON.stringify(result));
}


/* =====================================================
   QA14-A — Marketplace Functional Test Cases
   ADM-R009-T01 to ADM-R009-T04
   Environment: QA ONLY
===================================================== */

async function qa14Request(
    token, path, method = "GET", body
) {
    return fetch(BASE + "/api" + path, {
        method,
        headers: {
            Origin: BASE,
            ...(token ? { Authorization: "Bearer " + token } : {}),
            "X-NW-Request": "portal",
            ...(body ? {
                "Content-Type": "application/json"
            } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(30000)
    });
}

async function qa14Read(token, path) {
    const response = await qa14Request(token, path);
    const body = await response.text();

    assert.equal(
        response.status, 200,
        `${path}: HTTP ${response.status}\n ${body.slice(0, 1500)}`
    );

    return JSON.parse(body);
}

async function qa14Case(id, execute) { if(!process.argv.slice(2).includes(id))return;
    try {
        const result = await execute();

        const status = result?.status || "Failed";
        const detail = result?.detail || result;

        report("ADM-R009-" + id, status, detail);

        if (status !== "Passed") {
            process.exitCode = 1;
        }
    } catch (error) {
        report(
            "ADM-R009-" + id,
            "Failed",
            String(error.stack || error.message).slice(0, 1500)
        );

        process.exitCode = 1;
    }
}

async function qa14DownloadFeed(page) {
    const downloadPromise = page.waitForEvent("download");

    await page.getByRole("button", {
        name: "Download product feed",
        exact: true
    }).click();

    const download = await downloadPromise;

    assert.match(
        download.suggestedFilename(),
        /product-feed\.tsv$/
    );

    const stream = await download.createReadStream();
    const chunks = [];

    for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk));
    }

    return Buffer.concat(chunks).toString("utf8");
}

async function runFunctionalCases(page, token) {

    const workspace = page.locator(".bzCommerceWorkspace");

    /* =================================================
       T01 — Generate product feed
    ================================================= */

    await qa14Case("T01", async () => {

        const { buildChannelFeed } = await import(
            "../../checkout-service/channelFeed.mjs"
        );

        const storeUrl = BASE + "/";

        const product = {
            id: 14001,
            name: "QA14 Feed Product",
            description: "QA14 product description",
            imageUrl: BASE + "/qa14-product.png",
            salePrice: 1250,
            stock: 10,
            published: true,
            variants: [],
            productType: "physical",
            costPrice: 500,
            seo: {
                urlSlug: "qa14-feed-product"
            }
        };

        const products = [
            product,
            {
                ...product,
                id: 14002,
                stock: 0
            },
            {
                ...product,
                id: 14003,
                published: false
            },
            {
                ...product,
                id: 14004,
                imageUrl: ""
            },
            {
                ...product,
                id: 14005,
                salePrice: 0
            },
            {
                ...product,
                id: 14006,
                productType: "digital"
            },
            {
                ...product,
                id: 14007,
                variants: [{ id: 1 }]
            }
        ];

        const feed = buildChannelFeed(products, storeUrl);

        assert.equal(feed.rows.length, 2);
        assert.equal(feed.skipped.length, 4);

        const first = feed.rows.find(
            row => row.id === "14001"
        );

        const second = feed.rows.find(
            row => row.id === "14002"
        );

        assert.ok(first);
        assert.ok(second);

        assert.equal(first.title, product.name);
        assert.equal(first.description, product.description);
        assert.equal(first.price, "1250.00 PKR");
        assert.equal(first.availability, "in_stock");
        assert.equal(second.availability, "out_of_stock");

        assert.equal(
            new URL(first.link).searchParams.get("product"),
            "qa14-feed-product"
        );

        assert.equal(first.image_link, product.imageUrl);

        for (const id of ["14003", "14004", "14005", "14006", "14007"]) {
            assert.ok(
                !feed.rows.some(row => row.id === id),
                `Ineligible product exported: ${id}`
            );
        }

        assert.ok(!feed.tsv.includes("costPrice"));

        // Actual live QA browser download.
        const expectedHeader = [
            "id",
            "title",
            "description",
            "link",
            "image_link",
            "availability",
            "price"
        ].join("\t");

        const before = await qa14Read(
            token, "/admin/products"
        );

        const downloaded = await qa14DownloadFeed(page);

        assert.equal(
            downloaded.split(/\r?\n/)[0],
            expectedHeader
        );

        await page.reload();

        await workspace.waitFor({
            state: "visible",
            timeout: 60000
        });

        const reloaded = await qa14DownloadFeed(page);

        assert.equal(
            reloaded,
            downloaded,
            "Feed changed after reload"
        );

        const after = await qa14Read(
            token, "/admin/products"
        );

        assert.deepEqual(
            after,
            before,
            "Feed generation changed product records"
        );


const vectors = [
    {label:"stock10", stock:10, eligible:true},
    {label:"stock0", stock:0, eligible:true},
    {label:"hidden", published:false, eligible:false},
    {label:"no-image", imageUrl:"", eligible:false},
    {label:"variants", variantOptionName:"Size", variants:[{id:"small",label:"Small",sku:"QA14-S",stock:2},{id:"large",label:"Large",sku:"QA14-L",stock:3}], eligible:false}
];
const fixtures = [];
for (const {label,eligible,...fields} of vectors) {
    const saved = await qa14CreateProduct(token, fields);
    fixtures.push({label,eligible,saved});
}
const baseline = await qa14Read(token,"/admin/products");
await page.reload(); await qa14OpenWorkspace(page);
const liveTSV = await qa14DownloadFeed(page);
const rows = qa14ParseTSV(liveTSV);
for (const {label,eligible,saved} of fixtures) {
    const row = rows.find(r=>r.id===String(saved.id));
    if (!eligible) { assert.equal(row,undefined,label); continue; }
    assert.ok(row,label); assert.equal(row.title,saved.name);
    assert.equal(row.description,saved.description);
    assert.equal(row.price,"1250.00 PKR");
    assert.equal(row.availability,saved.stock>0?"in_stock":"out_of_stock");
    assert.equal(row.image_link,saved.imageUrl);
    assert.equal(new URL(row.link).searchParams.get("product"),saved.seo?.urlSlug||String(saved.id));
}
await page.reload(); await qa14OpenWorkspace(page);
assert.equal(await qa14DownloadFeed(page),liveTSV);
assert.deepEqual(await qa14Read(token,"/admin/products"),baseline);
return {status:"Passed",detail:"Seven source vectors and five persisted catalog vectors, mapping and reload verified"};

    });

    /* =================================================
       T02 — Region and package eligibility
    ================================================= */

    /* =====================================================
   T02 — Complete Region and Package Eligibility
   Environment: QA ONLY
===================================================== */

await qa14Case("T02", async () => {

    assert.equal(
        BASE,
        "https://storeengine-qa-web.pages.dev",
        "QA environment required"
    );

    const channelDefinitions = [
        { id: "daraz", name: "Daraz" },
        { id: "meta", name: "Facebook & Instagram" },
        { id: "google", name: "Google Merchant Center" },
        { id: "amazon", name: "Amazon" },
        { id: "tiktok", name: "TikTok Shop" },
        { id: "ebay", name: "eBay" }
    ];

    const plans = [
        { name: "Launch", limit: 1, custom: false },
        { name: "Momentum", limit: 3, custom: false },
        { name: "Scale", limit: 6, custom: false },
        { name: "Apex", limit: 6, custom: true }
    ];

    const evidence = [];
    const failures = [];
    const blockers = [];

    async function verify(label, execute) {
        try {
            await execute();

            evidence.push({
                test: label,
                status: "Passed"
            });

            console.log(
                "QA14_T02_VECTOR " +
                JSON.stringify(evidence.at(-1))
            );

        } catch (error) {

            const detail = String(
                error.message || error
            ).slice(0, 1000);

            failures.push({
                test: label,
                detail
            });

            console.log(
                "QA14_T02_VECTOR " +
                JSON.stringify({
                    test: label,
                    status: "Failed",
                    detail
                })
            );
        }
    }

    async function createTenant(plan, country) {

        const tenantSlug =
            "qa14t02-" +
            plan.toLowerCase() + "-" +
            country.toLowerCase() + "-" +
            randomBytes(5).toString("hex");

        const tenantEmail =
            tenantSlug + "@example.com";

        const tenantPassword =
            "Q!a9" + randomBytes(24).toString("hex");

        const context = await browser.newContext({
            viewport: {
                width: 1280,
                height: 900
            },
            acceptDownloads: true,
            reducedMotion: "reduce"
        });

        const p = await context.newPage();

        p.setDefaultTimeout(30000);

        try {

            // Never initiate a subscription payment.
            await p.route(
                "**/api/admin/subscription-payments",
                route => {
                    if (
                        route.request().method() !== "GET"
                    ) {
                        return route.abort();
                    }

                    return route.continue();
                }
            );

            await p.goto(BASE + "/admin.html");

            await p.getByRole("button", {
                name: /New here\? Create your store/
            }).click();

            await readyCountries(p);const countrySelector = p.locator(
                'select[name="businessCountry"]'
            );

            await countrySelector.selectOption(country);

            const fields = {
                adminName: "QA14 T02 CI",
                name: tenantSlug,
                slug: tenantSlug,
                email: tenantEmail,
                password: tenantPassword
            };

            for (
                const [key, value]
                of Object.entries(fields)
            ) {
                await p.locator(
                    `input[name="${key}"]`
                ).fill(value);
            }

            const signupPromise = p.waitForResponse(r =>
                new URL(r.url()).pathname ===
                    "/api/auth/signup" &&
                r.request().method() === "POST",
                { timeout: 45000 }
            );

            await p.locator("form button.cta").click();

            const signup = await signupPromise;

            assert.equal(
                signup.status(),
                200,
                `${plan}/${country}: signup failed`
            );

            await p.goto(BASE + "/admin.html");

            await p.locator(
                'input[name="email"]'
            ).fill(tenantEmail);

            await p.locator(
                'input[name="password"]'
            ).fill(tenantPassword);

            const loginPromise = p.waitForResponse(r =>
                new URL(r.url()).pathname ===
                    "/api/auth/admin/login" &&
                r.request().method() === "POST",
                { timeout: 45000 }
            );

            await p.getByRole("button", {
                name: "Sign in",
                exact: true
            }).click();

            const login = await loginPromise;

            assert.equal(login.status(), 200);

            const tenantToken =
                (await login.json()).token;

            assert.ok(
                tenantToken,
                "Tenant authentication token missing"
            );

            await p.getByRole("heading", {
                name: "Choose your Buildzy plan"
            }).waitFor({
                timeout: 60000
            });

            const activation = await qa14Request(
                tenantToken,
                "/admin/start-tier-trial",
                "POST",
                { name: plan }
            );

            const activationBody =
                await activation.text();

            if (activation.status !== 200) {

                throw Object.assign(
                    new Error(
                        `${plan}/${country}: ` +
                        `QA activation HTTP ` +
                        `${activation.status}: ` +
                        activationBody.slice(0, 500)
                    ),
                    {
                        fixtureUnavailable: true
                    }
                );
            }

            await p.reload();

            await p.getByRole("heading", {
                name: "Admin dashboard",
                exact: true
            }).waitFor({
                timeout: 60000
            });

            const settings = await qa14Read(
                tenantToken,
                "/admin/settings"
            );

            assert.equal(
                settings.brand.slug,
                tenantSlug,
                "Incorrect tenant session"
            );

            return {
                page: p,
                context,
                token: tenantToken,
                slug: tenantSlug,
                settings,
                plan,
                country
            };

        } catch (error) {

            await context.close();
            throw error;
        }
    }

    async function checkTenant(fixture, definition) {

        const {
            page: p,
            token: tenantToken,
            settings,
            plan,
            country
        } = fixture;

        const label = `${plan}/${country}`;

        const expectedChannels =
            channelDefinitions.slice(
                0,
                definition.limit
            );

        const expectedIds =
            expectedChannels.map(c => c.id);

        const access = await qa14Read(
            tenantToken,
            "/admin/package-access"
        );

        assert.ok(
            access && typeof access === "object"
        );

        await verify(
            `${label}: package channel limits`,
            async () => {

                const granted = channelDefinitions
                    .filter(channel =>
                        access[
                            "navigation.channel-" +
                            channel.id
                        ] !== false
                    )
                    .map(channel => channel.id);

                assert.equal(
                    granted.length,
                    definition.limit,
                    `${label}: incorrect channel count`
                );

                assert.deepEqual(
                    [...granted].sort(),
                    [...expectedIds].sort(),
                    `${label}: incorrect channel grants`
                );
            }
        );

        await verify(
            `${label}: custom channel API permission`,
            async () => {

                const response = await qa14Request(
                    tenantToken,
                    "/admin/channel-requests"
                );

                assert.equal(
                    response.status,
                    definition.custom ? 200 : 403
                );
            }
        );

        await verify(
            `${label}: custom channel write permission`,
            async () => {

                const name =
                    "QA14 T02 Manual " +
                    randomBytes(4).toString("hex");

                const payload = {
                    action: "add",
                    name,
                    website: "https://example.com",
                    mode: "manual",
                    capabilities: ["product feed"]
                };

                const response = await qa14Request(
                    tenantToken,
                    "/admin/channel-requests",
                    "PUT",
                    payload
                );

                if (!definition.custom) {

                    assert.equal(
                        response.status,
                        403,
                        "Restricted plan created custom channel"
                    );

                    return;
                }

                assert.ok(
                    [200, 201].includes(response.status),
                    `APEX custom channel HTTP ${response.status}`
                );

                const persisted = await qa14Read(
                    tenantToken,
                    "/admin/channel-requests"
                );

                const created = persisted.rows.find(
                    row => row.name === name
                );

                assert.ok(
                    created,
                    "Custom channel not persisted"
                );

                try {

                    await p.reload();

                    const afterReload = await qa14Read(
                        tenantToken,
                        "/admin/channel-requests"
                    );

                    assert.ok(
                        afterReload.rows.some(
                            row => row.id === created.id
                        ),
                        "Custom channel lost after reload"
                    );

                } finally {

                    const cleanup = await qa14Request(
                        tenantToken,
                        "/admin/channel-requests",
                        "PUT",
                        {
                            action: "withdraw",
                            id: created.id
                        }
                    );

                    assert.equal(
                        cleanup.status,
                        200,
                        "Custom fixture cleanup failed"
                    );
                }
            }
        );

        await qa14OpenWorkspace(p);

        const directory = p.locator(
            ".bzChannelDirectory"
        );

        await directory.waitFor({
            state: "visible"
        });

        await verify(
            `${label}: sidebar eligibility`,
            async () => {

                const sidebar = p.locator(
                    ".merchantSubmenu"
                );

                for (
                    const channel
                    of channelDefinitions
                ) {

                    const menu = sidebar.getByRole(
                        "button",
                        {
                            name: channel.name,
                            exact: true
                        }
                    );

                    const allowed =
                        expectedIds.includes(channel.id);

                    assert.equal(
                        await menu.count(),
                        allowed ? 1 : 0,
                        `${channel.name}: sidebar eligibility`
                    );
                }
            }
        );

        await verify(
            `${label}: channel card eligibility`,
            async () => {

                const cards = directory.locator(
                    ".bzChannelCard"
                );

                assert.equal(
                    await cards.count(),
                    definition.limit,
                    "Incorrect number of eligible cards"
                );

                for (
                    const channel
                    of channelDefinitions
                ) {

                    const card = cards.filter({
                        hasText: channel.name
                    });

                    assert.equal(
                        await card.count(),
                        expectedIds.includes(channel.id)
                            ? 1
                            : 0,
                        `${channel.name}: card eligibility`
                    );
                }
            }
        );

        const addChannel = directory.getByRole(
            "button",
            {
                name: "Add Channel",
                exact: true
            }
        );

        await addChannel.click();

        try {

            const selector = directory
                .locator("select")
                .first();

            await selector.waitFor({
                state: "visible"
            });

            await verify(
                `${label}: eligible channel dropdown`,
                async () => {

                    const options = await selector
                        .locator("option")
                        .evaluateAll(items =>
                            items.map(item => item.value)
                        );

                    assert.equal(
                        new Set(options).size,
                        options.length,
                        "Duplicate channel options"
                    );

                    assert.deepEqual(
                        [...options].sort(),
                        [...expectedIds].sort(),
                        "Ineligible channel dropdown options"
                    );
                }
            );

            await verify(
                `${label}: custom channel UI entitlement`,
                async () => {

                    const customButton =
                        directory.getByRole("button", {
                            name: "Other / custom channel",
                            exact: true
                        });

                    const actionable =
                        await customButton.count() > 0 &&
                        await customButton.isVisible() &&
                        await customButton.isEnabled();

                    assert.equal(
                        actionable,
                        definition.custom,
                        "Incorrect custom channel UI access"
                    );
                }
            );

        } finally {

            await addChannel.click();
        }

        await verify(
            `${label}: regional finance restrictions`,
            async () => {

                const allowedMarketplaces =
                    settings.region?.allowedMarketplaces;

                assert.ok(
                    Array.isArray(allowedMarketplaces),
                    "Regional marketplace configuration missing"
                );

                const regionalChannels = [
                    "amazon",
                    "ebay",
                    "tiktok",
                    "daraz"
                ];

                for (
                    const channel
                    of expectedChannels
                ) {

                    if (
                        !regionalChannels.includes(
                            channel.id
                        )
                    ) {
                        continue;
                    }

                    const card = directory
                        .locator(".bzChannelCard")
                        .filter({
                            hasText: channel.name
                        });

                    assert.equal(
                        await card.count(),
                        1
                    );

                    const disabledLabel =
                        card.getByText(
                            "Regional finance disabled",
                            { exact: true }
                        );

                    const expectedDisabled =
                        !allowedMarketplaces.includes(
                            channel.id
                        );

                    assert.equal(
                        await disabledLabel.count(),
                        expectedDisabled ? 1 : 0,
                        `${channel.name}: regional restriction`
                    );
                }
            }
        );

        await verify(
            `${label}: persisted grants after reload`,
            async () => {

                await p.reload();
                await qa14OpenWorkspace(p);

                const after = await qa14Read(
                    tenantToken,
                    "/admin/package-access"
                );

                assert.deepEqual(
                    after,
                    access,
                    "Package grants changed after reload"
                );
            }
        );

        await p.screenshot({
            path:
                `qa14-results/T02-${plan}-${country}.png`,
            fullPage: true
        });
    }

    // Discover actual supported signup regions.
    const discoveryContext =
        await browser.newContext();

    let supportedCountries;

    try {

        const discoveryPage =
            await discoveryContext.newPage();

        await discoveryPage.goto(
            BASE + "/admin.html"
        );

        await discoveryPage.getByRole("button", {
            name: /New here\? Create your store/
        }).click();

        await readyCountries(discoveryPage);supportedCountries = await discoveryPage
            .locator(
                'select[name="businessCountry"] option'
            )
            .evaluateAll(options =>
                options
                    .filter(o => o.value && !o.disabled)
                    .map(o => o.value)
            );

    } finally {

        await discoveryContext.close();
    }

    assert.ok(
        supportedCountries.includes("PK"),
        "Pakistan signup region missing"
    );

    const countries = [
        ...new Set(
            ["PK", "AE", "US"].filter(
                country =>
                    supportedCountries.includes(country)
            )
        )
    ];

    assert.ok(
        countries.length >= 2,
        "Multiple supported regions required"
    );

    // Every plan × selected supported regions.
    for (const definition of plans) {

        for (const country of countries) {

            let fixture;

            try {

                fixture = await createTenant(
                    definition.name,
                    country
                );

                await checkTenant(
                    fixture,
                    definition
                );

            } catch (error) {

                const record = {
                    plan: definition.name,
                    country,
                    detail: String(
                        error.message || error
                    ).slice(0, 1000)
                };

                if (error.fixtureUnavailable) {
                    blockers.push(record);
                } else {
                    failures.push(record);
                }

                console.log(
                    "QA14_T02_FIXTURE " +
                    JSON.stringify(record)
                );

            } finally {

                if (fixture) {
                    await fixture.context.close();
                }
            }
        }
    }

    const summary = {
        environment: "QA",
        case: "ADM-R009-T02",
        plans: plans.map(p => p.name),
        countries,
        expectedTenants:
            plans.length * countries.length,
        passedAssertions: evidence.length,
        failedAssertions: failures.length,
        blockedFixtures: blockers.length,
        evidence,
        failures,
        blockers
    };

    await mkdir("qa14-results", {
        recursive: true
    });

    await writeFile(
        "qa14-results/T02-evidence.json",
        JSON.stringify(summary, null, 2)
    );

    console.log(
        "QA14_T02_SUMMARY " +
        JSON.stringify(summary)
    );

    if (failures.length > 0) {

        return {
            status: "Failed",
            detail:
                `${failures.length} eligibility assertions ` +
                `or fixtures failed; ` +
                `${blockers.length} fixtures blocked. ` +
                "See T02-evidence.json."
        };
    }

    if (blockers.length > 0) {

        return {
            status: "Blocked",
            detail:
                `${blockers.length} QA plan fixtures ` +
                "could not be activated. " +
                "See T02-evidence.json."
        };
    }

    assert.equal(
        evidence.length,
        plans.length * countries.length * 9,
        "Not all expected T02 assertions executed"
    );

    return {
        status: "Passed",
        detail:
            `All four plans across ${countries.length} ` +
            `regions verified using independent QA tenants. ` +
            `${evidence.length} acceptance checks passed. ` +
            "Package limits, sidebar, cards, dropdown, " +
            "custom channel permissions, regional restrictions " +
            "and persisted grants verified."
    };
});

    /* =================================================
       T03 — OAuth authorization and revocation
    ================================================= */

    await qa14Case("T03", async () => {

        const path = "/admin/marketplace-oauth";
        const before = await qa14Read(token, path);

        assert.ok(Array.isArray(before.providers));
        assert.ok(before.providers.length > 0);

        const oauthPanel = workspace.locator("details")
            .filter({
                has: page.getByText(
                    "Marketplace OAuth authorization",
                    { exact: true }
                )
            });

        if (!(await oauthPanel.evaluate(el=>el.open))) await oauthPanel.locator("summary").click();

        const provider = oauthPanel.locator("select").first();

        await provider.waitFor({
        state: "visible",
        timeout: 30000
        });

        // const provider = oauthPanel.getByLabel(
        //     "Provider",
        //     { exact: true }
        // );

        await provider.waitFor({
            state: "visible"
        });

        const authorize = oauthPanel.getByRole("button", {
            name: "Authorize and connect",
            exact: true
        });

        const disconnect = oauthPanel.getByRole("button", {
            name: "Disconnect",
            exact: true
        });

        let checked = 0;

        for (const item of before.providers) {

            await provider.selectOption(item.channel);

            assert.equal(
                await authorize.isDisabled(),
                !item.available,
                `Authorization availability mismatch: ${item.channel}`
            );

            assert.equal(
                await disconnect.isDisabled(),
                !item.connected,
                `Disconnect availability mismatch: ${item.channel}`
            );

            checked++;
        }

        // Reject invalid OAuth provider.
        const invalid = await qa14Request(
            token,
            path,
            "POST",
            {
                action: "start",
                channel: "qa14-invalid-provider",
                confirm: true
            }
        );

        assert.ok(
            [400, 403, 404, 422].includes(invalid.status),
            `Invalid provider HTTP ${invalid.status}`
        );

        const after = await qa14Read(token, path);

        for (const item of before.providers) {
            const current = after.providers.find(
                p => p.channel === item.channel
            );

            assert.ok(current);

            assert.equal(
                current.connected,
                item.connected,
                "Invalid request changed connection state"
            );
        }

        return {
            status: "Blocked",
            detail:
                `${checked} provider controls and invalid ` +
                "authorization rejection verified. Actual seller " +
                "consent, token exchange and provider revocation " +
                "require authorized sandbox seller credentials."
        };
    });

    /* =================================================
       T04 — Sync history and failed records
    ================================================= */

    await qa14Case("T04", async () => {

        const amazon = await qa14Read(
            token, "/admin/amazon-order-sync"
        );

        const other = await qa14Read(
            token, "/admin/other-order-sync"
        );

        const orders = await qa14Read(
            token, "/admin/channel-orders"
        );

        assert.ok(
            typeof amazon.enabled === "boolean",
            "Amazon sync state missing"
        );

        assert.ok(
            typeof amazon.status === "string",
            "Amazon sync status missing"
        );

        assert.ok(Array.isArray(other.channels));
        assert.ok(Array.isArray(orders.orders));
        assert.ok(Array.isArray(orders.summary));

        for (const channel of other.channels) {

            assert.ok(channel.channel);
            assert.ok(Array.isArray(channel.rows));

            const ids = channel.rows.map(
                row => row.externalId
            );

            assert.equal(
                new Set(ids).size,
                ids.length,
                `Duplicate sync history: ${channel.channel}`
            );
        }

        const operations = workspace.locator("section")
            .filter({
                has: page.getByRole("heading", {
                    name: "Channel orders & performance",
                    exact: true
                })
            })
            .last();

        await operations.getByRole("button", {
            name: "Operations & recovery",
            exact: true
        }).click();

        await page.getByRole("button", {
            name: "Operations & recovery",
            exact: true
        }).waitFor({ state: "visible" });

        assert.equal(
            await page.getByRole("button", {
                name: "Operations & recovery",
                exact: true
            }).getAttribute("aria-pressed"),
            "true"
        );

        const refreshed = await qa14Read(
            token, "/admin/channel-orders"
        );

        assert.deepEqual(
            refreshed.orders,
            orders.orders,
            "Read-only history changed order records"
        );

        await page.getByRole("button", {
            name: "Analytics & profitability",
            exact: true
        }).click();


await page.getByRole("button", {
    name: "Operations & recovery",
    exact: true
}).click();

const review = page.locator("section").filter({
    has: page.getByRole("heading", {
        name: "Marketplace operations & recovery",
        exact: true
    })
}).last();

await review.waitFor({ state: "visible" });

const operationsData = await qa14Read(
    token,
    "/admin/marketplace-operations-review"
);

assert.ok(Array.isArray(operationsData.rows));
assert.ok(Array.isArray(operationsData.history));
assert.ok(Array.isArray(
    operationsData.executionHistory
));

const refreshResponse = page.waitForResponse(r =>
    new URL(r.url()).pathname ===
        "/api/admin/marketplace-operations-review" &&
    r.request().method() === "GET"
);

await review.getByRole("button", {
    name: "Refresh operations",
    exact: true
}).click();

assert.equal(
    (await refreshResponse).status(),
    200
);

await review.locator("select").nth(1)
    .selectOption("all");

const failedRecords =
    operationsData.executionHistory.filter(
        row => row.error || row.status === "Review"
    );

for (const record of failedRecords) {

    assert.ok(record.channel);
    assert.ok(record.type);
    assert.ok(record.at);

    if (record.error) {

        assert.ok(
            await review.getByText(
                record.error,
                { exact: true }
            ).first().isVisible(),
            "Failed execution missing from UI history"
        );
    }
}

const afterReview = await qa14Read(
    token,
    "/admin/marketplace-operations-review"
);

assert.deepEqual(
    afterReview.executionHistory,
    operationsData.executionHistory,
    "Read-only review changed execution history"
);

if (!failedRecords.length) return {status:"Blocked",detail:"No persisted failed-sync fixture; sandbox provider or approved fixture seeding required"};

        return {
            status: "Partial",
            detail:
                "Live sync status, history structure, duplicate " +
                "checks and operations navigation verified. " +
                "Persisted failed-sync records and independent " +
                "provider reconciliation evidence remain required."
        };
    });
}


/* =====================================================
   QA14-A — Common Test Cases
   ADM-R009-C01 to ADM-R009-C03
   Environment: QA ONLY
===================================================== */

async function qa14OpenWorkspace(page) {
 if(!await page.locator('.bzCommerceWorkspace').isVisible()){await page.evaluate(()=>location.hash="/admin#commerceChannels");await page.locator('.bzCommerceWorkspace').waitFor({timeout:30000})}
    const workspace = page.locator(".bzCommerceWorkspace");

    if (!(await workspace.isVisible())) {

        const marketplace = page.getByText(
            "Marketplace & Product Feeds",
            { exact: true }
        ).first();

        if (!(await marketplace.isVisible())) {
            await page.getByText(
                "Commerce Channels",
                { exact: true }
            ).first().click();
        }

        await marketplace.click();
    }

    await workspace.waitFor({
        state: "visible",
        timeout: 60000
    });

    await workspace.getByRole("heading", {
        name: "Commerce channel product feed",
        exact: true
    }).waitFor({ timeout: 30000 });

    return workspace;
}

async function qa14CheckLayout(page, width, height = 900) {

    await page.setViewportSize({ width, height });

    await page.waitForTimeout(300);

    const metrics = await page.evaluate(() => {

        const root = document.documentElement;

        const workspace = document.querySelector(
            ".bzCommerceWorkspace"
        );

        const visible = el =>
            el.getClientRects().length > 0;

        const buttons = workspace
            ? [...workspace.querySelectorAll("button")]
                .filter(visible)
            : [];

        return {
            viewport: window.innerWidth,
            documentWidth: root.scrollWidth,
            workspaceVisible: !!workspace,
            buttons: buttons.length,
            invalidButtons: buttons.filter(el => {
                const rect = el.getBoundingClientRect();
                return rect.width <= 0 || rect.height <= 0;
            }).length
        };
    });

    assert.ok(
        metrics.workspaceVisible,
        `Marketplace missing at ${width}px`
    );

    assert.ok(
        metrics.documentWidth <= metrics.viewport + 2,
        `Horizontal page overflow at ${width}px: ` +
        JSON.stringify(metrics)
    );

    assert.ok(metrics.buttons > 0);

    assert.equal(
        metrics.invalidButtons, 0,
        `Invalid controls at ${width}px`
    );

    return metrics;
}

async function qa14CheckKeyboard(page) {

    const button = page.getByRole("button", {
        name: "Download product feed",
        exact: true
    });

    await button.focus();

    assert.ok(
        await button.evaluate(
            el => document.activeElement === el
        ),
        "Feed button cannot receive keyboard focus"
    );

    await page.keyboard.press("Tab");

    assert.ok(
        await page.evaluate(() =>
            document.activeElement &&
            document.activeElement !== document.body
        ),
        "Keyboard focus lost"
    );
}

async function qa14RefreshDirectory(page,expectedStatus) {

    const directory = page.locator(".bzChannelDirectory");

    const response = page.waitForResponse(r =>
        (!expectedStatus || r.status()===expectedStatus) && new URL(r.url()).pathname ===
            "/api/admin/marketplaces" &&
        r.request().method() === "GET",
        { timeout: 30000 }
    );

    await directory.getByRole("button", {
        name: "Refresh",
        exact: true
    }).click();

    return response;
}

async function runCommonCases(page, token) {

    /* =================================================
       C01 — UI, layout and keyboard accessibility
    ================================================= */

    await qa14Case("C01", async () => {

    const { themes } = await import(
        "../src/themes.js"
    );

    assert.equal(themes.length, 25);

    const errors = [];
    const evidence = [];

    const onError = error =>
        errors.push(error.message);

    page.on("pageerror", onError);

    const widths = [360, 768, 1280, 1920];

    const operationsPath =
        "/admin/marketplace-operations-review";

    const original = await qa14Read(
        token,
        operationsPath
    );

    const reference =
        "QA14-C01-" +
        randomBytes(4).toString("hex");

    const populated = {
        ...structuredClone(original),
        executionHistory: [
            {
                channel: "amazon",
                type: "Order synchronization",
                status: "Review",
                reference,
                at: new Date().toISOString(),
                error: "QA14 controlled rendering fixture",
                verified: false
            }
        ]
    };

    const pattern =
        "**/api/admin/marketplace-operations-review*";

    let fixtureHits = 0;

    const handler = async route => {

        if (route.request().method() !== "GET") {
            return route.continue();
        }

        fixtureHits++;

        await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(populated)
        });
    };

    async function checkTables(requirePopulated) {

        const result = await page.evaluate(() => {

            const issues = [];
            let tables = 0;
            let populatedRows = 0;

            for (const table of document.querySelectorAll(
                ".bzCommerceWorkspace table"
            )) {

                if (!table.getClientRects().length) {
                    continue;
                }

                tables++;

                const headers = [
                    ...table.querySelectorAll("thead th")
                ];

                if (!headers.length) {
                    issues.push("Missing table headers");
                    continue;
                }

                for (const row of table.querySelectorAll(
                    "tbody tr"
                )) {

                    if (!row.getClientRects().length) {
                        continue;
                    }

                    const cells = [...row.cells];

                    if (
                        cells.length === 1 &&
                        cells[0].colSpan > 1
                    ) {
                        continue;
                    }

                    populatedRows++;

                    if (cells.length !== headers.length) {
                        issues.push(
                            "Table column count mismatch"
                        );
                        continue;
                    }

                    cells.forEach((cell, index) => {

                        const h = headers[index]
                            .getBoundingClientRect();

                        const c = cell
                            .getBoundingClientRect();

                        if (
                            Math.abs(h.left - c.left) > 3 ||
                            Math.abs(h.width - c.width) > 3
                        ) {
                            issues.push(
                                `Misaligned column ${index}`
                            );
                        }
                    });
                }
            }

            return {
                issues,
                tables,
                populatedRows
            };
        });

        assert.ok(
            result.tables > 0,
            "No visible tables were tested"
        );

        assert.deepEqual(
            result.issues,
            [],
            "Table alignment failure"
        );

        if (requirePopulated) {

            assert.ok(
                result.populatedRows > 0,
                "Populated table fixture was not rendered"
            );
        }

        return result;
    }

    async function checkAccessibleControls() {

        const invalid = await page.evaluate(() => {

            const root = document.querySelector(
                ".bzCommerceWorkspace"
            );

            return [
                ...root.querySelectorAll(
                    "button,input,select,textarea"
                )
            ].filter(el => {

                if (!el.getClientRects().length) {
                    return false;
                }

                const name =
                    el.getAttribute("aria-label") ||
                    el.getAttribute("aria-labelledby") ||
                    el.textContent?.trim() ||
                    [...(el.labels || [])]
                        .map(label => label.textContent)
                        .join(" ") ||
                    el.getAttribute("title");

                return !String(name || "").trim();

            }).map(el => ({
                tag: el.tagName,
                type: el.getAttribute("type")
            }));
        });

        assert.deepEqual(
            invalid,
            [],
            "Visible controls missing accessible labels"
        );
    }

    async function openOperations() {

        await qa14OpenWorkspace(page);

        await page.getByRole("button", {
            name: "Operations & recovery",
            exact: true
        }).click();

        await page.getByRole("heading", {
            name: "Marketplace operations & recovery",
            exact: true
        }).waitFor({
            timeout: 30000
        });
    }

    try {

        await qa14OpenWorkspace(page);

        await openOperations();

        // Actual empty-state layout.
        await checkTables(false);

        // Controlled populated-state rendering.
        await page.route(pattern, handler);

        const refresh = page.waitForResponse(r =>
            new URL(r.url()).pathname ===
                "/api/admin/marketplace-operations-review" &&
            r.request().method() === "GET"
        );

        await page.getByRole("button", {
            name: "Refresh operations",
            exact: true
        }).click();

        assert.equal((await refresh).status(), 200);

        await page.getByText(
            "QA14 controlled rendering fixture",
            { exact: true }
        ).first().waitFor({
            timeout: 30000
        });

        assert.ok(fixtureHits > 0);

        await checkTables(true);

        // Discover the actual theme selector by its options.
        const openTheme=page.getByRole('button',{name:/^Theme:/}).first();
const themeSelector={
  async inputValue(){const current=await openTheme.getAttribute("aria-label");return themes.find(x=>current.endsWith(x.name))?.id},
  async selectOption(id){if(await this.inputValue()===id)return;const theme=themes.find(x=>x.id===id);assert.ok(theme);await openTheme.click();await page.getByRole("group",{name:"Choose theme"}).getByRole("button").filter({hasText:theme.name}).first().click();await page.waitForFunction(name=>[...document.querySelectorAll("button[aria-label]")].some(b=>b.getAttribute("aria-label")==="Theme: "+name),theme.name,{timeout:8000})}
};
const initialTheme=await themeSelector.inputValue();assert.ok(initialTheme);
        try {

            for (const theme of themes) {

                await page.setViewportSize({
                    width: 1280,
                    height: 900
                });

                await themeSelector.selectOption(
                    theme.id
                );

                assert.equal(
                    await themeSelector.inputValue(),
                    theme.id
                );

                await page.waitForFunction(
                    vars => Object.entries(vars).every(
                        ([key, value]) =>
                            getComputedStyle(
                                document.documentElement
                            ).getPropertyValue(
                                "--" + key
                            ).trim() === String(value).trim()
                    ),
                    theme.vars,
                    { timeout: 10000 }
                );

                for (const width of widths) {

                    await qa14CheckLayout(
                        page,
                        width
                    );

                    const tables =
                        await checkTables(true);

                    await checkAccessibleControls();

                    evidence.push({
                        theme: theme.id,
                        width,
                        tables: tables.tables,
                        rows: tables.populatedRows
                    });

                    console.log(
                        "QA14_C01_VECTOR " +
                        JSON.stringify(evidence.at(-1))
                    );
                }
            }

        } finally {

            await page.setViewportSize({
                width: 1280,
                height: 900
            });

            await themeSelector.selectOption(
                initialTheme
            );
        }

        assert.equal(
            evidence.length,
            themes.length * widths.length
        );

        await qa14CheckKeyboard(page);

        const feedButton = page.getByRole("button", {
            name: "Download product feed",
            exact: true
        });

        await feedButton.focus();

        const download =
            page.waitForEvent("download");

        await page.keyboard.press("Enter");

        const exported = await download;

        assert.match(
            exported.suggestedFilename(),
            /product-feed\.tsv$/
        );

        assert.deepEqual(errors, []);

        await page.screenshot({
            path: "qa14-results/C01-complete.png",
            fullPage: true
        });

        await writeFile(
            "qa14-results/C01-evidence.json",
            JSON.stringify(evidence, null, 2)
        );

        assert.deepEqual(
            await qa14Read(token, operationsPath),
            original,
            "Rendering fixture changed persisted records"
        );

        return {
            status: "Passed",
            detail:
                "100 actual theme/viewport combinations, " +
                "controlled populated-table rendering, " +
                "column alignment, accessible controls, " +
                "keyboard export and JavaScript error checks passed."
        };

    } finally {

        await page.unroute(pattern, handler);

        page.off("pageerror", onError);

        await page.setViewportSize({
            width: 1280,
            height: 900
        });

        await page.reload();
        await qa14OpenWorkspace(page);
    }
});



    /* =================================================
       C02 — Authentication and access control
    ================================================= */

    await qa14Case("C02", async () => {

    const paths = [
        "/admin/marketplaces",
        "/admin/marketplace-oauth",
        "/admin/marketplace-read",
        "/admin/channel-orders",
        "/admin/google-merchant"
    ];

    const ownerSettings = await qa14Read(
        token,
        "/admin/settings"
    );

    const ownerSlug = ownerSettings.brand.slug;

    const snapshots = {};

    for (const path of paths) {

        snapshots[path] =
            await qa14Read(token, path);

        for (const invalidToken of [
            "",
            "qa14-invalid-token"
        ]) {

            const denied = await qa14Request(
                invalidToken,
                path
            );

            assert.ok(
                [401, 403].includes(denied.status),
                `${path}: unauthorized read accepted`
            );
        }
    }

    // Scale cannot create custom channels.
    await qa14RequireStatus(
        token,
        "/admin/channel-requests",
        "GET",
        undefined,
        [403]
    );

    const forbiddenMutation = {
        action: "add",
        name: "QA14 Unauthorized Channel",
        website: "https://example.com",
        mode: "manual",
        capabilities: ["product feed"]
    };

    for (const invalidToken of [
        "",
        "qa14-invalid-token",
        token
    ]) {

        await qa14RequireStatus(
            invalidToken,
            "/admin/channel-requests",
            "PUT",
            forbiddenMutation,
            [401, 403]
        );
    }

    let other;
    let staff;

    try {

        other = await qa14IndependentTenant(
            "Scale",
            "PK"
        );

        assert.notEqual(
            other.slug,
            ownerSlug
        );

        const otherSettings = await qa14Read(
            other.token,
            "/admin/settings"
        );

        assert.equal(
            otherSettings.brand.slug,
            other.slug
        );

        // Persist a unique tenant-specific product.
        const uniqueName =
            "QA14-C02-Isolation-" +
            randomBytes(5).toString("hex");

        const product = await qa14CreateProduct(
            other.token,
            {
                name: uniqueName,
                description: "Tenant isolation fixture",
                stock: 1,
                price: 100,
                published: true
            }
        );

        assert.ok(product.id);

        const ownProducts = await qa14Read(
            token,
            "/admin/products"
        );

        assert.ok(
            !ownProducts.some(
                p => p.name === uniqueName
            ),
            "Cross-tenant product disclosure"
        );

        const spoofedProducts = await qa14Read(
            token,
            "/admin/products?store=" +
                encodeURIComponent(other.slug)
        );

        assert.ok(
            !spoofedProducts.some(
                p => p.name === uniqueName
            ),
            "Cross-tenant query parameter bypass"
        );

        const spoofedSettings = await qa14Read(
            token,
            "/admin/settings?store=" +
                encodeURIComponent(other.slug)
        );

        assert.equal(
            spoofedSettings.brand.slug,
            ownerSlug
        );

        for (const path of paths) {

            const spoofed = await qa14Read(
                token,
                path + "?store=" +
                    encodeURIComponent(other.slug)
            );

            assert.deepEqual(
                spoofed,
                snapshots[path],
                `${path}: tenant scope changed`
            );
        }

        staff = await qa14CreateRestrictedStaff(
            token
        );

        const staffInfo = await qa14Read(
            staff.token,
            "/admin/settings"
        );

        assert.equal(
            staffInfo.brand.slug,
            ownerSlug
        );

        assert.deepEqual(
            staffInfo.principal.permissions,
            ["catalog.read"]
        );

        // Restricted staff must not read commerce data.
        for (const path of paths) {

            await qa14RequireStatus(
                staff.token,
                path,
                "GET",
                undefined,
                [403]
            );
        }

        const restrictedWrites = [
            {
                path: "/admin/channel-requests",
                method: "PUT",
                body: forbiddenMutation
            },
            {
                path: "/admin/marketplace-oauth",
                method: "POST",
                body: {
                    action: "disconnect",
                    channel: "ebay",
                    confirm: true
                }
            },
            {
                path: "/admin/marketplaces",
                method: "PUT",
                body: {
                    channel: "ebay",
                    clear: true
                }
            },
            {
                path: "/admin/marketplace-read",
                method: "PUT",
                body: {
                    channel: "amazon",
                    clear: true
                }
            }
        ];

        for (const vector of restrictedWrites) {

            for (const deniedToken of [
                "",
                "qa14-invalid-token",
                staff.token
            ]) {

                await qa14RequireStatus(
                    deniedToken,
                    vector.path,
                    vector.method,
                    vector.body,
                    [401, 403]
                );
            }
        }

        // Verify revocation against the real staff token.
        await staff.revoke();

        for (const path of [
            "/admin/settings",
            ...paths
        ]) {

            await qa14RequireStatus(
                staff.token,
                path,
                "GET",
                undefined,
                [401, 403]
            );
        }

        for (const path of paths) {

            assert.deepEqual(
                await qa14Read(token, path),
                snapshots[path],
                `${path}: unauthorized operation changed state`
            );
        }

        const otherProducts = await qa14Read(
            other.token,
            "/admin/products"
        );

        assert.ok(
            otherProducts.some(
                p => p.id === product.id
            ),
            "Independent tenant fixture disappeared"
        );

        assert.deepEqual(
            await qa14Read(token, "/admin/products"),
            ownProducts,
            "Owner catalog changed during access testing"
        );

        return {
            status: "Passed",
            detail:
                "Authorized owner, anonymous and invalid tokens, " +
                "real restricted staff, revoked staff session, " +
                "independent tenant isolation, query spoofing " +
                "and unauthorized mutations verified."
        };

    } finally {

        if (staff) {

            await staff.revoke();
            await staff.context.close();
        }

        if (other) {
            await other.context.close();
        }
    }
});

    /* =================================================
       C03 — Empty state, reload and failed-read recovery
    ================================================= */

    await qa14Case("C03", async () => {

        await qa14OpenWorkspace(page);

        const before = await qa14Read(
            token, "/admin/channel-orders"
        );

        assert.ok(Array.isArray(before.orders));

        assert.equal(
            before.orders.length, 0,
            "Expected isolated empty channel fixture"
        );

        await page.reload();

        await qa14OpenWorkspace(page);

        const reloaded = await qa14Read(
            token, "/admin/channel-orders"
        );

        assert.deepEqual(reloaded.orders, before.orders);

        const pattern = "**/api/admin/marketplaces";

        let intercepted = 0;

        const handler = async route => {

            if (route.request().method() !== "GET") {
                return route.continue();
            }

            intercepted++;

            return route.fulfill({
                status: 503,
                contentType: "application/json",
                body: JSON.stringify({
                    error: "QA14 controlled service unavailable"
                })
            });
        };

        await page.route(pattern, handler);

        try {

            const failed = await qa14RefreshDirectory(page,503);

            assert.equal(failed.status(), 503);
            assert.ok(intercepted > 0);

            await page.locator(".bzChannelDirectory")
                .getByRole("button", {
                    name: "Refresh",
                    exact: true
                }).waitFor({ state: "visible" });

        } finally {

            await page.unroute(pattern, handler);
        }

        const refreshButton = page.locator(
            ".bzChannelDirectory"
        ).getByRole("button", {
            name: "Refresh",
            exact: true
        });

        await page.waitForFunction(() => {

            const directory = document.querySelector(
                ".bzChannelDirectory"
            );

            return [...directory.querySelectorAll("button")]
                .some(b =>
                    b.textContent.trim() === "Refresh" &&
                    !b.disabled
                );
        });

        assert.ok(await refreshButton.isEnabled());

        const recovered = await qa14RefreshDirectory(page);

        assert.equal(recovered.status(), 200);

        const after = await qa14Read(
            token, "/admin/channel-orders"
        );

        assert.deepEqual(
            after.orders, before.orders,
            "Read recovery changed persisted channel records"
        );

        return {status: "Partial", detail: "Empty state and read recovery verified; failed-write and duplicate mutation coverage pending."};
    });
}

/* =====================================================
   QA14-A — Extended Test Cases
   ADM-R009-X01 to ADM-R009-X06
   Environment: QA ONLY
===================================================== */

async function runExtendedCases(page, token) {

    /* =================================================
       X01 — Independent feed fixture validation
    ================================================= */

    await qa14Case("X01", async () => {

        const { buildChannelFeed } = await import(
            "../../checkout-service/channelFeed.mjs"
        );

        const storeUrl = "https://example.com/store";

        const products = [
            {
                id: 14101,
                name: "Independent QA Product",
                description: "Independent description",
                imageUrl: "https://example.com/product.png",
                salePrice: 1499.50,
                stock: 5,
                published: true,
                variants: [],
                productType: "physical",
                seo: {
                    urlSlug: "independent-product"
                }
            },
            {
                id: 14102,
                name: "Unpublished QA Product",
                description: "Must not export",
                imageUrl: "https://example.com/hidden.png",
                salePrice: 100,
                stock: 10,
                published: false
            }
        ];

        const expected = [
            "id\ttitle\tdescription\tlink\timage_link\tavailability\tprice",
            [
                "14101",
                "Independent QA Product",
                "Independent description",
                "https://example.com/store?product=independent-product",
                "https://example.com/product.png",
                "in_stock",
                "1499.50 PKR"
            ].join("\t")
        ].join("\n");

        const original = structuredClone(products);

        const actual = buildChannelFeed(
            products, storeUrl
        );

        assert.equal(actual.tsv, expected);

        assert.deepEqual(
            products, original,
            "Feed generation mutated source products"
        );

        await qa14OpenWorkspace(page);

        const before = await qa14Read(
            token, "/admin/products"
        );

        const downloaded = await qa14DownloadFeed(page);

        assert.match(downloaded, /^id\ttitle\tdescription/);

        await page.reload();

        await qa14OpenWorkspace(page);

        const repeated = await qa14DownloadFeed(page);

        assert.equal(repeated, downloaded);

        const after = await qa14Read(
            token, "/admin/products"
        );

        assert.deepEqual(after, before);


const liveProduct = await qa14CreateProduct(token,{price:1499.50,stock:5,description:"Independent persisted feed fixture"});
const hiddenProduct = await qa14CreateProduct(token,{published:false});
const liveProducts = await qa14Read(token,"/admin/products");
await page.reload(); await qa14OpenWorkspace(page);
const freshContext = await browser.newContext({
    viewport: {
        width: 1280,
        height: 900
    },
    acceptDownloads: true
});

try {

    const freshPage = await freshContext.newPage();

    await freshPage.goto(BASE + "/admin.html");

    await freshPage.locator(
        'input[name="email"]'
    ).fill(email);

    await freshPage.locator(
        'input[name="password"]'
    ).fill(password);

    const loginResponse = freshPage.waitForResponse(r =>
        new URL(r.url()).pathname ===
            "/api/auth/admin/login" &&
        r.request().method() === "POST"
    );

    await freshPage.getByRole("button", {
        name: "Sign in",
        exact: true
    }).click();

    const login = await loginResponse;

    assert.equal(login.status(), 200);

    const freshToken = (await login.json()).token;

    assert.ok(freshToken);

    await qa14OpenWorkspace(freshPage);

    const freshProducts = await qa14Read(
        freshToken, "/admin/products"
    );

    assert.deepEqual(freshProducts, liveProducts);

    const freshTSV = await qa14DownloadFeed(freshPage);

    const expectedRow = freshTSV
        .split(/\r?\n/)
        .find(line =>
            line.split("\t")[0] ===
                String(liveProduct.id)
        );

    if(!expectedRow)console.log("Feed missing row",liveProduct.id,typeof liveProduct.salePrice,!!liveProduct.imageUrl,!!liveProduct.description,freshTSV.split("\n").length);assert.ok(expectedRow);

    const fields = expectedRow.split("\t");

    assert.equal(fields[1], liveProduct.name);
    assert.equal(fields[5], "in_stock");
    assert.equal(fields[6], "1499.50 PKR");
    const independentRows = qa14ParseTSV(freshTSV);
    assert.ok(!independentRows.some(r=>r.id===String(hiddenProduct.id)));
    assert.equal(fields[2], "Independent persisted feed fixture");
    assert.equal(fields[4],liveProduct.imageUrl);
    assert.equal(new URL(fields[3]).searchParams.get("product"),liveProduct.seo?.urlSlug||String(liveProduct.id));
    assert.deepEqual(await qa14Read(freshToken,"/admin/products"),liveProducts);

    const originalSessionTSV =
        await qa14DownloadFeed(page);

    assert.equal(freshTSV, originalSessionTSV);

} finally {
    await freshContext.close();
}

        return {
            status: "Passed",
            detail: "Independent persisted catalog, exact TSV and fresh login verified."
        };
    });

    /* =================================================
       X02 — Invalid credentials and malformed requests
    ================================================= */

    await qa14Case("X02", async () => {

        const path = "/admin/marketplace-oauth";

        const before = await qa14Read(token, path);

        const invalidRequests = [
            {
                action: "start",
                channel: "",
                confirm: true
            },
            {
                action: "start",
                channel: "invalid-qa14-provider",
                confirm: true
            },
            {
                action: "complete",
                channel: "ebay",
                state: "invalid-qa14-state",
                code: "invalid-qa14-code",
                confirm: true
            }
        ];

        for (const body of invalidRequests) {

            const response = await qa14Request(
                token, path, "POST", body
            );

            assert.ok(
                [400, 401, 403, 404, 409, 422]
                    .includes(response.status),
                `Invalid OAuth request accepted: ` +
                `${body.action}, HTTP ${response.status}`
            );
        }

        const after = await qa14Read(token, path);

        const snapshot = data =>
            data.providers.map(p => ({
                channel: p.channel,
                connected: p.connected,
                revision: p.revision
            }));

        assert.deepEqual(
            snapshot(after),
            snapshot(before),
            "Invalid OAuth request changed connection state"
        );

        const workspace = await qa14OpenWorkspace(page);

        const oauth = workspace.locator("details")
            .filter({
                has: page.getByText(
                    "Marketplace OAuth authorization",
                    { exact: true }
                )
            });

        await oauth.evaluate(el => {
            el.open = true;
        });

        const provider = oauth.locator("select").first();

        await provider.waitFor({ state: "visible" });

        assert.ok(
            await provider.locator("option").count() > 0
        );

        return {
            status: "Partial",
            detail:
                "Three invalid OAuth vectors rejected and " +
                "connection state preserved. Actual invalid seller " +
                "credentials, SKU validation and valid authorization " +
                "retry remain unverified."
        };
    });

    /* =================================================
       X03 — Stock and eligibility boundary values
    ================================================= */

    await qa14Case("X03", async () => {

        const { buildChannelFeed } = await import(
            "../../checkout-service/channelFeed.mjs"
        );

        const baseProduct = {
            id: 14301,
            name: "Boundary Product",
            description: "QA14 stock boundary",
            imageUrl: "https://example.com/product.png",
            salePrice: 100,
            published: true,
            variants: [],
            productType: "physical"
        };

        const vectors = [
            { stock: 0, expected: "out_of_stock" },
            { stock: 1, expected: "in_stock" },
            { stock: 10, expected: "in_stock" }
        ];

        for (const vector of vectors) {

            const feed = buildChannelFeed(
                [{
                    ...baseProduct,
                    stock: vector.stock
                }],
                "https://example.com/store"
            );

            assert.equal(feed.rows.length, 1);

            assert.equal(
                feed.rows[0].availability,
                vector.expected
            );
        }

        for (const price of [0, -1, NaN, Infinity]) {

            const feed = buildChannelFeed(
                [{
                    ...baseProduct,
                    salePrice: price
                }],
                "https://example.com/store"
            );

            assert.equal(feed.rows.length, 0);
            assert.equal(feed.skipped.length, 1);
        }

        const empty = buildChannelFeed(
            [], "https://example.com/store"
        );

        assert.equal(empty.rows.length, 0);

        assert.equal(
            empty.tsv.split("\n").length, 1
        );

        const future = buildChannelFeed(
            [{
                ...baseProduct,
                publishAt: "2099-01-01T00:00:00Z"
            }],
            "https://example.com/store"
        );

        assert.equal(future.rows.length, 0);

        assert.throws(() => {
            buildChannelFeed(
                [baseProduct],
                "http://example.com/store"
            );
        });


const {
    packageGrants,
    routeAllowed
} = await import(
    "../../checkout-service/packageFeatures.mjs"
);

const {
    planLimits,
    builtinChannels
} = await import(
    "../../checkout-service/tierLimits.mjs"
);

for (const plan of [
    "Launch",
    "Momentum",
    "Scale",
    "Apex"
]) {

    const limits = planLimits(plan);

    assert.ok(limits);

    const vectors = [
        0,
        1,
        limits.channels,
        limits.channels + 1
    ];

    for (const requested of new Set(vectors)) {

        const rows = builtinChannels.map(
            (channel, index) => ({
                plan,
                feature: "navigation.channel-" + channel,
                enabled: index < requested ? 1 : 0
            })
        );

        const grants = packageGrants(rows, plan);

        const enabled = builtinChannels.filter(
            channel =>
                grants["navigation.channel-" + channel]
        ).length;

        assert.equal(
            enabled,
            Math.min(
                requested,
                limits.channels,
                builtinChannels.length
            ),
            `${plan}: channel boundary ${requested}`
        );

        console.log(
            "QA14_X03 " + JSON.stringify({
                plan,
                requested,
                enabled,
                limit: limits.channels
            })
        );
    }

    const grants = packageGrants([], plan);

    assert.equal(
        routeAllowed(
            grants,
            "/admin/channel-requests"
        ),
        plan === "Apex",
        `${plan}: custom channel permission mismatch`
    );
}

const invalidTokens = [
    "",
    "invalid-token",
    "malformed-token"
];

for (const invalidToken of invalidTokens) {

    const denied = await qa14Request(
        invalidToken,
        "/admin/marketplace-oauth"
    );

    assert.ok(
        [401, 403].includes(denied.status),
        "Invalid authentication was accepted"
    );
}

        const livePlans = [
    {
        name: "Launch",
        limit: 1,
        custom: false
    },
    {
        name: "Momentum",
        limit: 3,
        custom: false
    },
    {
        name: "Scale",
        limit: 6,
        custom: false
    },
    {
        name: "Apex",
        limit: 6,
        custom: true
    }
];

const liveEvidence = [];

const blockedFixtures = [];

for (const definition of livePlans) {

    let fixture;

    try {

        fixture = await qa14IndependentTenant(
            definition.name,
            "PK"
        );

    } catch (error) {

        blockedFixtures.push({
            plan: definition.name,
            detail: String(error.message)
        });

        continue;
    }

    try {

        const access = await qa14Read(
            fixture.token,
            "/admin/package-access"
        );

        const enabled = builtinChannels.filter(
            channel =>
                access[
                    "navigation.channel-" + channel
                ] === true
        );

        assert.equal(
            enabled.length,
            definition.limit,
            `${definition.name}: live channel limit`
        );

        await qa14RequireStatus(
            fixture.token,
            "/admin/channel-requests",
            "GET",
            undefined,
            [definition.custom ? 200 : 403]
        );

        for (const requested of new Set([
            0,
            1,
            definition.limit,
            definition.limit + 1
        ])) {

            const grantRows = builtinChannels.map(
                (channel, index) => ({
                    plan: definition.name,
                    feature:
                        "navigation.channel-" + channel,
                    enabled: index < requested ? 1 : 0
                })
            );

            const grants = packageGrants(
                grantRows,
                definition.name
            );

            const count = builtinChannels.filter(
                channel =>
                    grants[
                        "navigation.channel-" + channel
                    ] === true
            ).length;

            assert.equal(
                count,
                Math.min(
                    requested,
                    definition.limit,
                    builtinChannels.length
                )
            );

            liveEvidence.push({
                plan: definition.name,
                requested,
                actual: count,
                liveDefaultLimit: enabled.length
            });
        }

    } finally {

        await fixture.context.close();
    }
}

// Actual persisted stock boundaries.
const stockFixtures = [];

for (const stock of [0, 1, 10]) {

    const product = await qa14CreateProduct(
        token,
        {
            name:
                "QA14-X03-Stock-" +
                stock + "-" +
                randomBytes(4).toString("hex"),
            description: "Stock boundary fixture",
            price: 100,
            stock,
            published: true,
            variants: []
        }
    );

    assert.equal(
        product.stock,
        stock
    );

    stockFixtures.push({
        id: String(product.id),
        stock
    });
}

await page.reload();
await qa14OpenWorkspace(page);

const stockFeed =
    await qa14DownloadFeed(page);

const stockRows = stockFeed
    .trimEnd()
    .split(/\r?\n/)
    .slice(1)
    .map(line => line.split("\t"));

for (const fixture of stockFixtures) {

    const row = stockRows.find(
        fields => fields[0] === fixture.id
    );

    assert.ok(
        row,
        `Stock fixture ${fixture.id} missing from feed`
    );

    assert.equal(
        row[5],
        fixture.stock === 0
            ? "out_of_stock"
            : "in_stock"
    );
}

// Real staff session revocation.
const restricted = await qa14CreateRestrictedStaff(
    token
);

try {

    const validSession = await qa14Request(
        restricted.token,
        "/admin/settings"
    );

    assert.equal(validSession.status, 200);

    await restricted.revoke();

    for (const path of [
        "/admin/settings",
        "/admin/marketplace-oauth",
        "/admin/marketplaces"
    ]) {

        await qa14RequireStatus(
            restricted.token,
            path,
            "GET",
            undefined,
            [401, 403]
        );
    }

} finally {

    await restricted.revoke();
    await restricted.context.close();
}

// Genuine expired token supplied by an approved
// QA authentication fixture.
const expiredToken =
    process.env.QA14_DEV_EXPIRED_TOKEN;

if (expiredToken) {

    const parts = expiredToken.split(".");

    assert.equal(
        parts.length,
        3,
        "Expired token must be a JWT"
    );

    const claims = JSON.parse(
        Buffer.from(
            parts[1],
            "base64url"
        ).toString("utf8")
    );

    assert.ok(
        Number.isFinite(claims.exp) &&
        claims.exp < Math.floor(Date.now() / 1000),
        "Supplied token has not expired"
    );

    await qa14RequireStatus(
        expiredToken,
        "/admin/settings",
        "GET",
        undefined,
        [401, 403]
    );

    await qa14RequireStatus(
        expiredToken,
        "/admin/marketplace-oauth",
        "GET",
        undefined,
        [401, 403]
    );
}

await writeFile(
    "qa14-results/X03-evidence.json",
    JSON.stringify({
        liveEvidence,
        blockedFixtures,
        stockFixtures,
        revokedStaffVerified: true,
        expiredTokenVerified: Boolean(expiredToken)
    }, null, 2)
);

if (
    blockedFixtures.length > 0 ||
    !expiredToken
) {

    return {
        status: "Blocked",
        detail:
            `${blockedFixtures.length} plan fixtures unavailable. ` +
            (
                expiredToken
                    ? ""
                    : "Genuine expired QA token fixture required."
            )
    };
}

return {
    status: "Passed",
    detail:
        "Source boundary vectors, live plan defaults, " +
        "persisted stock 0/1/10, feed availability, " +
        "real staff revocation and expired token rejection verified."
};
    });

    /* =================================================
       X04 — Concurrent requests and stale state
    ================================================= */

    await qa14Case("X04", async () => {

        await qa14OpenWorkspace(page);

        const path = "/admin/channel-orders";

        const before = await qa14Read(token, path);

        const parallel = await Promise.all(
            Array.from({ length: 5 }, () =>
                qa14Read(token, path)
            )
        );

        for (const result of parallel) {
            assert.deepEqual(result.orders, before.orders);
        }

        const downloads = [];

        for (let i = 0; i < 3; i++) {
            downloads.push(await qa14DownloadFeed(page));
        }

        assert.equal(downloads[0], downloads[1]);
        assert.equal(downloads[1], downloads[2]);

        const secondPage = await page.context().newPage();

        try {

            await secondPage.goto(page.url());

            await qa14OpenWorkspace(secondPage);

            const secondFeed = await qa14DownloadFeed(
                secondPage
            );

            assert.equal(secondFeed, downloads[0]);

        } finally {

            await secondPage.close();
        }

        const after = await qa14Read(token, path);

        assert.deepEqual(
            after.orders,
            before.orders,
            "Concurrent reads or exports changed channel state"
        );

        return {
            status: "Partial",
            detail:
                "Five concurrent API reads, repeated downloads " +
                "and second-tab convergence checked. Independent " +
                "sessions and concurrent mutation conflict handling " +
                "remain unverified."
        };
    });

    /* =================================================
       X05 — HTTP failure, offline and retry recovery
    ================================================= */

    await qa14Case("X05", async () => {

        await qa14OpenWorkspace(page);

        const before = await qa14Read(
            token, "/admin/channel-orders"
        );

        const pattern = "**/api/admin/marketplaces";

        const directory = page.locator(
            ".bzChannelDirectory"
        );

        const refresh = directory.getByRole("button", {
            name: "Refresh",
            exact: true
        });

        const waitUntilEnabled = async () => {

            await page.waitForFunction(() => {

                const directory = document.querySelector(
                    ".bzChannelDirectory"
                );

                if (!directory) return false;

                return [...directory.querySelectorAll("button")]
                    .some(b =>
                        b.textContent.trim() === "Refresh" &&
                        !b.disabled
                    );

            }, undefined, { timeout: 45000 });

            assert.ok(await refresh.isEnabled());
        };

        const vectors = [409, 429, 503];

        for (const status of vectors) {

            let hits = 0;

            const handler = async route => {

                if (route.request().method() !== "GET") {
                    return route.continue();
                }

                hits++;

                await route.fulfill({
                    status,
                    contentType: "application/json",
                    body: JSON.stringify({
                        error: `QA14 controlled HTTP ${status}`
                    })
                });
            };

            await page.route(pattern, handler);

            try {

                await waitUntilEnabled();

                const failed = await qa14RefreshDirectory(page);

                assert.equal(failed.status(), status);

                assert.ok(
                    hits > 0,
                    `HTTP ${status} was not intercepted`
                );

                await waitUntilEnabled();

            } finally {

                await page.unroute(pattern, handler);
            }

            const recovered = await qa14RefreshDirectory(page);

            assert.equal(recovered.status(), 200);

            await waitUntilEnabled();

            console.log(
                `QA14_X05 HTTP ${status} recovery verified`
            );
        }

        // Controlled delayed response.
        let delayHits = 0;

        const delayed = async route => {

            if (route.request().method() !== "GET") {
                return route.continue();
            }

            delayHits++;

            await new Promise(resolve =>
                setTimeout(resolve, 1500)
            );

            await route.continue();
        };

        await page.route(pattern, delayed);

        try {

            const result = await qa14RefreshDirectory(page);

            assert.equal(result.status(), 200);
            assert.ok(delayHits > 0);

            await waitUntilEnabled();

        } finally {

            await page.unroute(pattern, delayed);
        }

        // Controlled network failure.
        let offlineHits = 0;

        const offline = async route => {

            if (route.request().method() !== "GET") {
                return route.continue();
            }

            offlineHits++;

            await route.abort("internetdisconnected");
        };

        await page.route(pattern, offline);

        try {

            const failedRequest = page.waitForEvent(
                "requestfailed",
                {
                    predicate: request =>
                        new URL(request.url()).pathname ===
                        "/api/admin/marketplaces",
                    timeout: 30000
                }
            );

            await refresh.click();

            await failedRequest;

            assert.ok(offlineHits > 0);

            await waitUntilEnabled();

        } finally {

            await page.unroute(pattern, offline);
        }

        const recovered = await qa14RefreshDirectory(page);

        assert.equal(recovered.status(), 200);

        await waitUntilEnabled();

        const after = await qa14Read(
            token, "/admin/channel-orders"
        );

        assert.deepEqual(
            after.orders, before.orders,
            "Failure recovery changed channel records"
        );

        // =================================================
// X05 — Timeout and failed-write recovery
// =================================================

const timeoutPattern =
    "**/api/admin/marketplaces*";

const refreshButton = page.locator(
    ".bzChannelDirectory"
).getByRole("button", {
    name: "Refresh",
    exact: true
});

let timeoutHits = 0;

const timeoutHandler = async route => {

    if (route.request().method() !== "GET") {
        return route.continue();
    }

    timeoutHits++;

    await route.abort("timedout");
};

await page.route(
    timeoutPattern,
    timeoutHandler
);

try {

    const failedRequest = page.waitForEvent(
        "requestfailed",
        {
            predicate: request =>
                new URL(request.url()).pathname ===
                    "/api/admin/marketplaces",
            timeout: 30000
        }
    );

    await refreshButton.click();

    const failed = await failedRequest;

    assert.match(
        failed.failure()?.errorText || "",
        /TIMED_OUT|TIMEOUT/i
    );

    assert.ok(timeoutHits > 0);

    await waitUntilEnabled();

} finally {

    await page.unroute(
        timeoutPattern,
        timeoutHandler
    );
}

const timeoutRecovery =
    await qa14RefreshDirectory(page);

assert.equal(
    timeoutRecovery.status(),
    200
);

await waitUntilEnabled();

// Independent APEX tenant required for actual writes.
let writeFixture;

try {

    writeFixture = await qa14IndependentTenant(
        "Apex",
        "PK"
    );

} catch (error) {

    return {
        status: "Blocked",
        detail:
            "Read recovery verified; APEX QA write fixture " +
            "unavailable: " + String(error.message)
    };
}

try {

    const p = writeFixture.page;

    const writeToken = writeFixture.token;

    const path = "/admin/channel-requests";

    const writePattern =
        "**/api/admin/channel-requests*";

    await qa14OpenWorkspace(p);

    const directory = p.locator(
        ".bzChannelDirectory"
    );

    const initial = await qa14Read(
        writeToken,
        path
    );

    const writeEvidence = [];

    for (const failureMode of [
        409,
        429,
        503,
        "timedout",
        "internetdisconnected"
    ]) {

        const channelName =
            "QA14-X05-" +
            failureMode + "-" +
            randomBytes(4).toString("hex");

        await directory.getByRole("button", {
            name: "Add Channel",
            exact: true
        }).click();

        await directory.getByRole("button", {
            name: "Other / custom channel",
            exact: true
        }).click();

        await directory.getByLabel(
            "Channel name"
        ).fill(channelName);

        await directory.getByLabel(
            "Official website"
        ).fill("https://example.com");

        await directory.getByLabel(
            "Setup type"
        ).selectOption("manual");

        const submit = directory.getByRole(
            "button",
            {
                name: "Add manual channel",
                exact: true
            }
        );

        let hits = 0;

        const beforeWrite = await qa14Read(
            writeToken,
            path
        );

        const handler = async route => {

            if (route.request().method() !== "PUT") {
                return route.continue();
            }

            hits++;

            if (typeof failureMode === "number") {

                return route.fulfill({
                    status: failureMode,
                    contentType: "application/json",
                    body: JSON.stringify({
                        error:
                            "QA14 controlled write failure " +
                            failureMode
                    })
                });
            }

            return route.abort(failureMode);
        };

        await p.route(
            writePattern,
            handler
        );

        try {

            const failed =
                typeof failureMode === "number"

                    ? p.waitForResponse(r =>
                        new URL(r.url()).pathname ===
                            "/api" + path &&
                        r.request().method() === "PUT"
                    )

                    : p.waitForEvent(
                        "requestfailed",
                        {
                            predicate: r =>
                                new URL(r.url()).pathname ===
                                    "/api" + path &&
                                r.method() === "PUT"
                        }
                    );

            await submit.click();

            const result = await failed;

            if (typeof failureMode === "number") {

                assert.equal(
                    result.status(),
                    failureMode
                );
            }

            assert.equal(
                hits,
                1,
                "Unexpected duplicate failed write"
            );

            await p.waitForFunction(() => {

                const root = document.querySelector(
                    ".bzChannelDirectory"
                );

                return [...root.querySelectorAll("button")]
                    .some(button =>
                        button.textContent.trim() ===
                            "Add manual channel" &&
                        !button.disabled
                    );
            }, undefined, {
                timeout: 45000
            });

            assert.equal(
                await directory.getByText(
                    "Manual channel added.",
                    { exact: true }
                ).count(),
                0,
                "Failed write displayed false success"
            );

            assert.deepEqual(
                await qa14Read(writeToken, path),
                beforeWrite,
                "Failed write changed persisted records"
            );

        } finally {

            await p.unroute(
                writePattern,
                handler
            );
        }

        // Retry against the real QA API.
        let successfulWrites = 0;

        const observe = request => {

            if (
                new URL(request.url()).pathname ===
                    "/api" + path &&
                request.method() === "PUT"
            ) {
                successfulWrites++;
            }
        };

        p.on("request", observe);

        try {

            const success = p.waitForResponse(r =>
                new URL(r.url()).pathname ===
                    "/api" + path &&
                r.request().method() === "PUT"
            );

            // Rapid repeated click stress.
            await submit.evaluate(button => {

                button.click();
                button.click();
                button.click();
            });

            const response = await success;

            assert.ok(
                [200, 201].includes(response.status())
            );

            await directory.getByText(
                "Manual channel added.",
                { exact: true }
            ).waitFor({
                timeout: 30000
            });

            const persisted = await qa14Read(
                writeToken,
                path
            );

            const matching = persisted.rows.filter(
                row =>
                    row.name === channelName &&
                    row.status !== "Withdrawn"
            );

            assert.equal(
                matching.length,
                1,
                "Retry created duplicate records"
            );

            assert.equal(
                successfulWrites,
                1,
                "Rapid clicks produced duplicate requests"
            );

            const created = matching[0];

            await p.reload();
            await qa14OpenWorkspace(p);

            const reloaded = await qa14Read(
                writeToken,
                path
            );

            assert.equal(
                reloaded.rows.filter(
                    row => row.id === created.id
                ).length,
                1
            );

            // Remove only the isolated test record.
            await qa14RequireStatus(
                writeToken,
                path,
                "PUT",
                {
                    action: "withdraw",
                    id: created.id
                },
                [200]
            );

            const cleaned = await qa14Read(
                writeToken,
                path
            );

            assert.ok(
                !cleaned.rows.some(
                    row =>
                        row.id === created.id &&
                        row.status !== "Withdrawn"
                ),
                "Test record cleanup failed"
            );

            writeEvidence.push({
                failureMode,
                failedRequests: hits,
                successfulWrites,
                persistedRecords: matching.length,
                recovered: true
            });

        } finally {

            p.off("request", observe);
        }
    }

    const finalState = await qa14Read(
        writeToken,
        path
    );

    const active = data => data.rows.filter(
        row => row.status !== "Withdrawn"
    );

    assert.deepEqual(
        active(finalState),
        active(initial),
        "Active records changed after cleanup"
    );

    assert.equal(
        writeEvidence.length,
        5
    );

    await writeFile(
        "qa14-results/X05-write-evidence.json",
        JSON.stringify(writeEvidence, null, 2)
    );

    return {
        status: "Passed",
        detail:
            "HTTP 409/429/503, delayed read, simulated " +
            "network timeout, offline recovery, five " +
            "failed-write vectors, successful real QA retries, " +
            "rapid-click duplicate prevention and persistence verified."
    };

} finally {

    await writeFixture.context.close();
}
    });

    /* =================================================
       X06 — Responsive and accessibility stress testing
    ================================================= */

    await qa14Case("X06", async () => {

        await qa14OpenWorkspace(page);

        const errors = [];

        const onError = error => errors.push(error.message);

        page.on("pageerror", onError);

        try {

            const widths = [320, 390, 768, 1280, 1920];

            for (const width of widths) {

                await qa14CheckLayout(page, width);

                await page.screenshot({
                    path:
                        `qa14-results/X06-${width}.png`,
                    fullPage: true
                });
            }

            await page.setViewportSize({
                width: 1280,
                height: 900
            });

            await qa14CheckKeyboard(page);

            // CSS zoom stress check.
            await page.evaluate(() => {
                document.body.style.zoom = "2";
            });

            try {

                await page.waitForTimeout(300);

                const zoom = await page.evaluate(() => {

                    const workspace = document.querySelector(
                        ".bzCommerceWorkspace"
                    );

                    return {
                        visible: !!workspace &&
                            workspace.getClientRects().length > 0,
                        viewport: window.innerWidth,
                        width: document.documentElement.scrollWidth
                    };
                });

                assert.ok(zoom.visible);

                assert.ok(
                    zoom.width <= zoom.viewport + 2,
                    "Horizontal overflow at CSS zoom 200%"
                );

                await page.screenshot({
                    path: "qa14-results/X06-zoom200.png",
                    fullPage: true
                });

            } finally {

                await page.evaluate(() => {
                    document.body.style.zoom = "";
                });
            }

            // Mobile touch-enabled browser context.
            const mobileContext = await browser.newContext({
                viewport: {
                    width: 390,
                    height: 844
                },
                isMobile: true,
                hasTouch: true,
                storageState: await page.context().storageState()
            });

            try {

                const mobile = await mobileContext.newPage();

                await mobile.goto(BASE + "/admin.html");
                if (await mobile.locator('input[name="email"]').isVisible()) {
                    await mobile.locator('input[name="email"]').fill(email);
                    await mobile.locator('input[name="password"]').fill(password);
                    const logged = mobile.waitForResponse(r=>new URL(r.url()).pathname==="/api/auth/admin/login" && r.request().method()==="POST");
                    await mobile.getByRole("button",{name:"Sign in",exact:true}).click();
                    assert.equal((await logged).status(),200);
                }
                await mobile.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});

                await qa14OpenWorkspace(mobile);

                const add = mobile.locator(
                    ".bzChannelDirectory"
                ).getByRole("button", {
                    name: "Add Channel",
                    exact: true
                });

                await add.tap();

                assert.ok(
                    await mobile.getByRole("heading", {
                        name: "Add a commerce channel",
                        exact: true
                    }).isVisible()
                );

                await add.tap();

            } finally {

                await mobileContext.close();
            }

            assert.deepEqual(
                errors, [],
                "JavaScript errors during responsive checks"
            );

            return {
                status: "Partial",
                detail:
                    "Five viewport widths, CSS 200% zoom, keyboard " +
                    "focus, mobile touch interaction and screenshots " +
                    "checked. Full theme matrix, populated tables " +
                    "and native browser zoom remain pending."
            };

        } finally {

            page.off("pageerror", onError);

            await page.setViewportSize({
                width: 1280,
                height: 900
            });
        }
    });
}

async function qa14CreateProduct(token, overrides={}) {
    assert.equal(BASE,"https://storeengine-qa-web.pages.dev");
    const suffix=randomBytes(5).toString("hex");
    const payload={name:"QA14-"+suffix,description:"QA14 isolated QA fixture",category:"QA14 Testing",sku:"QA14-"+suffix,price:1250,stock:10,weightKg:0.1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",imageUrl:"https://example.com/qa14-product.png",published:true,...overrides};
    const response=await qa14Request(token,"/admin/products","POST",payload);
    const body=await response.text();
    assert.ok([200,201].includes(response.status),`Product creation HTTP ${response.status}: ${body.slice(0,500)}`);
    const saved=(await qa14Read(token,"/admin/products")).find(p=>p.name===payload.name);
    assert.ok(saved,"Product not persisted");
    assert.equal(saved.stock,payload.variants?.length?payload.variants.reduce((sum,v)=>sum+v.stock,0):payload.stock); assert.equal(saved.published,payload.published);
    if(payload.variants) assert.equal(saved.variants?.length,payload.variants.length);
    return saved;
}
function qa14ParseTSV(tsv) {
    const [header,...lines]=tsv.trimEnd().split(/\r?\n/);
    const keys=header.split("\t");
    assert.deepEqual(keys,["id","title","description","link","image_link","availability","price"]);
    return lines.map(line=>{const fields=line.split("\t");assert.equal(fields.length,keys.length);return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]));});
}

async function qa14RequireStatus(
    token, path, method, body, expected
) {
    const response = await qa14Request(
        token, path, method, body
    );

    const text = await response.text();

    assert.ok(
        expected.includes(response.status),
        `${method} ${path}: expected ${expected.join("/")}, ` +
        `received ${response.status}: ${text.slice(0, 500)}`
    );

    return text ? JSON.parse(text) : null;
}

async function qa14IndependentTenant(
    plan = "Scale",
    country = "PK"
) {
    assert.equal(
        BASE,
        "https://storeengine-qa-web.pages.dev"
    );

    const tenantSlug =
        "qa14-extra-" +
        randomBytes(8).toString("hex");

    const tenantEmail =
        tenantSlug + "@example.com";

    const tenantPassword =
        "Q!a9" + randomBytes(24).toString("hex");

    const context = await browser.newContext({
        viewport: {
            width: 1280,
            height: 900
        },
        acceptDownloads: true,
        reducedMotion: "reduce"
    });

    const p = await context.newPage();

    try {

        await p.route(
            "**/api/admin/subscription-payments",
            route =>
                route.request().method() === "GET"
                    ? route.continue()
                    : route.abort()
        );

        await p.goto(BASE + "/admin.html");

        await p.getByRole("button", {
            name: /New here\? Create your store/
        }).click();

        await readyCountries(p);await p.locator('select[name="businessCountry"]'
        ).selectOption(country);

        const fields = {
            adminName: "QA14 Acceptance CI",
            name: tenantSlug,
            slug: tenantSlug,
            email: tenantEmail,
            password: tenantPassword
        };

        for (const [key, value] of Object.entries(fields)) {
            await p.locator(
                `input[name="${key}"]`
            ).fill(value);
        }

        const signup = p.waitForResponse(r =>
            new URL(r.url()).pathname ===
                "/api/auth/signup" &&
            r.request().method() === "POST"
        );

        await p.locator("form button.cta").click();

        assert.equal((await signup).status(), 200);

        await p.goto(BASE + "/admin.html");

        await p.locator(
            'input[name="email"]'
        ).fill(tenantEmail);

        await p.locator(
            'input[name="password"]'
        ).fill(tenantPassword);

        const login = p.waitForResponse(r =>
            new URL(r.url()).pathname ===
                "/api/auth/admin/login" &&
            r.request().method() === "POST"
        );

        await p.getByRole("button", {
            name: "Sign in",
            exact: true
        }).click();

        const response = await login;

        assert.equal(response.status(), 200);

        const tenantToken =
            (await response.json()).token;

        assert.ok(tenantToken);

        await p.getByRole("heading", {
            name: "Choose your Buildzy plan"
        }).waitFor({ timeout: 60000 });

        await qa14RequireStatus(
            tenantToken,
            "/admin/start-tier-trial",
            "POST",
            { name: plan },
            [200]
        );

        await p.reload();

        await p.getByRole("heading", {
            name: "Admin dashboard",
            exact: true
        }).waitFor({ timeout: 60000 });

        const settings = await qa14Read(
            tenantToken,
            "/admin/settings"
        );

        assert.equal(
            settings.brand.slug,
            tenantSlug
        );

        return {
            page: p,
            context,
            token: tenantToken,
            slug: tenantSlug,
            email: tenantEmail,
            password: tenantPassword,
            plan,
            country
        };

    } catch (error) {
        await context.close();
        throw error;
    }
}

async function qa14CreateRestrictedStaff(ownerToken) {

    const suffix =
        randomBytes(5).toString("hex");

    const roleName =
        "QA14 Catalog Only " + suffix;

    const staffEmail =
        `qa14-staff-${suffix}@example.com`;

    const staffPassword =
        "Q!a9" + randomBytes(24).toString("hex");

    const access = await qa14Read(
        ownerToken,
        "/admin/staff-access"
    );

    const role = await qa14RequireStatus(
        ownerToken,
        "/admin/staff-access",
        "PUT",
        {
            action: "SaveRole",
            revision: access.revision,
            confirm: true,
            name: roleName,
            permissions: ["catalog.read"]
        },
        [200]
    );

    const roleId = role.roles.find(
        r => r.name === roleName
    )?.id;

    assert.ok(roleId);

    const invite = await qa14RequireStatus(
        ownerToken,
        "/admin/staff-access",
        "PUT",
        {
            action: "Invite",
            revision: role.revision,
            confirm: true,
            roleId,
            name: "QA14 Restricted Staff",
            email: staffEmail
        },
        [200]
    );

    const staffId = invite.staff.find(
        s => s.email === staffEmail
    )?.id;

    const code = invite.invitation?.code;

    assert.ok(staffId && code);

    const context = await browser.newContext({
        viewport: {
            width: 1280,
            height: 900
        }
    });

    const p = await context.newPage();

    async function revoke() {

        const current = await qa14Read(
            ownerToken,
            "/admin/staff-access"
        );

        const staff = current.staff.find(
            s => s.id === staffId
        );

        if (staff && staff.status !== "Revoked") {

            await qa14RequireStatus(
                ownerToken,
                "/admin/staff-access",
                "PUT",
                {
                    action: "Revoke",
                    revision: current.revision,
                    confirm: true,
                    staffId
                },
                [200]
            );
        }
    }

    try {

        await p.goto(BASE + "/admin.html");

        await p.locator(
            'input[name="email"]'
        ).fill(staffEmail);

        await p.locator(
            'input[name="password"]'
        ).fill(staffPassword);

        await p.locator(
            'input[name="inviteCode"]'
        ).fill(code);

        await p.getByRole("button", {
            name: "Create invited staff sign-in",
            exact: true
        }).click();

        await p.getByText(
            "Staff sign-in created. Sign in with your invitation code.",
            { exact: true }
        ).first().waitFor({
            timeout: 45000
        });

        const login = p.waitForResponse(r =>
            new URL(r.url()).pathname ===
                "/api/auth/admin/login" &&
            r.request().method() === "POST"
        );

        await p.getByRole("button", {
            name: "Sign in",
            exact: true
        }).click();

        const response = await login;

        assert.equal(response.status(), 200);

        const staffToken =
            (await response.json()).token;

        assert.ok(staffToken);

        const info = await qa14Read(
            staffToken,
            "/admin/settings"
        );

        assert.equal(info.staff, true);

        assert.deepEqual(
            info.principal.permissions,
            ["catalog.read"]
        );

        return {
            page: p,
            context,
            token: staffToken,
            staffId,
            revoke
        };

    } catch (error) {

        await revoke();
        await context.close();

        throw error;
    }
}

async function main() {
    await mkdir("qa14-results", {recursive:true});
    browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox"]
    });

    const mainContext = await browser.newContext({ serviceWorkers:'block',
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce"
    });

    const page=await mainContext.newPage();page.setDefaultTimeout(30000);

    // Prevent subscription payment mutations.
    await page.route(
        "**/api/admin/subscription-payments",
        route => {
            if (route.request().method() !== "GET") {
                return route.abort();
            }
            return route.continue();
        }
    );

    // Register an isolated QA test store.
    await page.goto(BASE + "/admin.html");

    await page.getByRole("button", {
        name: /New here\? Create your store/
    }).click();

    await readyCountries(page);await page.locator('select[name="businessCountry"]'
    ).selectOption("PK");

    const fields = {
        adminName: "QA14 Marketplace CI",
        name: slug,
        slug,
        email,
        password
    };

    for (const [key, value] of Object.entries(fields)) {
        await page.locator(
            `input[name="${key}"]`
        ).fill(value);
    }

    const signup = page.waitForResponse(r =>
        new URL(r.url()).pathname === "/api/auth/signup"
        && r.request().method() === "POST"
    );

    await page.locator("form button.cta").click();

    const registered = await signup;
    assert.equal(registered.status(), 200, "Signup failed");

    // Authenticate.
    await page.goto(BASE + "/admin.html");
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill(password);

    const login = page.waitForResponse(r =>
        new URL(r.url()).pathname === "/api/auth/admin/login"
        && r.request().method() === "POST"
    );

    await page.getByRole("button", {
        name: "Sign in",
        exact: true
    }).click();

    const logged = await login;
    assert.equal(logged.status(), 200, "Login failed");

    const token = (await logged.json()).token;
    assert.ok(token, "Missing authentication token");

    await page.getByRole("heading", {
        name: "Choose your Buildzy plan"
    }).waitFor({ timeout: 60000 });

    await page.waitForTimeout(6500);
    const start = async()=>fetch(
        BASE + "/api/admin/start-tier-trial",
        {
            method: "POST",
            headers: {
                Origin: BASE,
                Authorization: "Bearer " + token,
                "Content-Type": "application/json",
                "X-NW-Request": "portal"
            },
            body: JSON.stringify({ name: "Scale" }),
            signal: AbortSignal.timeout(25000)
        }
    );

    let activation=await start();
    if(activation.status===409){
       const error=await activation.json().catch(()=>({}));
       const current=await qa14Read(token,"/admin/settings");assert.equal(current.brand.slug,slug);
       if(current.planSelectionRequired===true && /Store changed while opening/i.test(error.message||"")){
         await page.waitForTimeout(7000);activation=await start();
       }
    }
    assert.equal(activation.status,200,"QA trial activation failed");

    await page.reload();

    await page.getByRole("heading", {
        name: "Admin dashboard",
        exact: true
    }).waitFor({ timeout: 60000 });

    report("QA14-SETUP", "Passed",
        "Isolated QA store authenticated");

    // Record API routes without credentials or payloads.
    page.on("response", response => {
        const url = new URL(response.url());

        if (
            url.origin === BASE &&
            url.pathname.startsWith("/api/")
        ) {
            requests.push({
                method: response.request().method(),
                path: url.pathname,
                status: response.status()
            });
        }
    });

    // Discover Marketplace screen.
    const channelMenu = page.getByText(
        "Commerce Channels",
        { exact: true }
    ).first();

    await channelMenu.waitFor({ state: "visible" });
    await channelMenu.click();

    const marketplace = page.getByText(
        "Marketplace & Product Feeds",
        { exact: true }
    ).first();

    await marketplace.waitFor({ state: "visible" });
    await marketplace.click();

    // Allow initial screen requests to complete.
    await page.waitForTimeout(2500);

    const controls = await page.locator(
        "button, input, select, textarea, a, h1, h2, h3"
    ).evaluateAll(elements =>
        elements
            .filter(el => el.getClientRects().length > 0)
            .map(el => ({
                tag: el.tagName,
                text: el.innerText?.trim() || "",
                name: el.getAttribute("name"),
                id: el.id || null,
                role: el.getAttribute("role"),
                type: el.getAttribute("type"),
                ariaLabel: el.getAttribute("aria-label"),
                placeholder: el.getAttribute("placeholder"),
                disabled: el.disabled || false
            }))
    );

    await mkdir("qa14-results", { recursive: true });

    await writeFile(
        "qa14-results/discovery.json",
        JSON.stringify({ controls, requests }, null, 2)
    );

    console.log(
        "QA14_CONTROLS " + JSON.stringify(controls)
    );

    console.log(
        "QA14_API_ROUTES " + JSON.stringify(requests)
    );

    await page.screenshot({
        path: "qa14-results/marketplace.png",
        fullPage: true
    });

    report("QA14-DISCOVERY", "Passed",
        "Marketplace controls and API routes captured");
        await runCommonCases(page, token);
        await runFunctionalCases(page, token);
        await runExtendedCases(page, token);
}

try {
    await main();
} catch (error) {
    report("QA14-EXECUTION", "Failed", error.message);
    process.exitCode = 1;
} finally {
    await mkdir("qa14-results", { recursive: true });


const expectedCases = process.argv.slice(2).map(id => "ADM-R009-" + id);

for (const id of expectedCases) {

    if (!results.some(result => result.id === id)) {

        report(
            id,
            "Not Run",
            "Test execution did not reach this case"
        );
    }
}

const actualCases = results.filter(result =>
    expectedCases.includes(result.id)
);

const summary = {
    environment: "QA",
    phase: "QA-14-A",
    total: expectedCases.length,
    passed: actualCases.filter(
        r => r.status === "Passed"
    ).length,
    failed: actualCases.filter(
        r => r.status === "Failed"
    ).length,
    partial: actualCases.filter(
        r => r.status === "Partial"
    ).length,
    blocked: actualCases.filter(
        r => r.status === "Blocked"
    ).length,
    notRun: actualCases.filter(
        r => r.status === "Not Run"
    ).length
};

console.log(
    "QA14_SUMMARY " + JSON.stringify(summary)
);

await writeFile(
    "qa14-results/summary.json",
    JSON.stringify(summary, null, 2)
);

if (summary.passed !== summary.total) {
    process.exitCode = 1;
}

    await writeFile(
        "qa14-results/results.json",
        JSON.stringify(results, null, 2)
    );

    if (browser) await browser.close();
}