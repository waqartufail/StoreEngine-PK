
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const BASE = "https://storeengine-dev-web.pages.dev";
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
   Environment: DEV ONLY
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

async function qa14Case(id, execute) {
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

        // Actual live DEV browser download.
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

    await qa14Case("T02", async () => {

        const access = await qa14Read(
            token, "/admin/package-access"
        );

        assert.ok(
            access && typeof access === "object",
            "Package access unavailable"
        );

        const oauth = await qa14Read(
            token, "/admin/marketplace-oauth"
        );

        assert.ok(Array.isArray(oauth.providers));

        const directory = page.locator(".bzChannelDirectory");

        await directory.waitFor({
            state: "visible"
        });

        const expectedChannels = [
            "Google Merchant Center",
            "Facebook & Instagram",
            "eBay",
            "Amazon",
            "TikTok Shop",
            "Daraz"
        ];

        for (const channel of expectedChannels) {
            const card = directory
                .locator(".bzChannelCard")
                .filter({ hasText: channel });

            assert.equal(
                await card.count(), 1,
                `Missing or duplicate channel: ${channel}`
            );

            assert.ok(await card.isVisible());
        }

        const ids = oauth.providers.map(p => p.channel);

        assert.equal(
            new Set(ids).size,
            ids.length,
            "Duplicate OAuth providers"
        );

        const addChannel = directory.getByRole("button", {
            name: "Add Channel",
            exact: true
        });

        await addChannel.click();

        const selector = directory.locator("select").first();

        await selector.waitFor({
        state: "visible",
        timeout: 30000
        });
        // const selector = directory.getByLabel(
        //     "Choose channel",
        //     { exact: true }
        // );

        await selector.waitFor({ state: "visible" });

        const options = await selector
            .locator("option")
            .evaluateAll(items =>
                items.map(item => item.value)
            );

        assert.equal(new Set(options).size, options.length);

        assert.deepEqual(
            [...options].sort(),
            ["google", "meta", "ebay", "amazon", "tiktok", "daraz"].sort()
        );

        await addChannel.click();

        return {
            status: "Partial",
            detail:
                "Scale package access and six channel options " +
                "verified. Launch, Momentum, APEX and multiple " +
                "region entitlement enforcement still require " +
                "independent live tenant fixtures."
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
   Environment: DEV ONLY
===================================================== */

async function qa14OpenWorkspace(page) {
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

async function qa14RefreshDirectory(page) {

    const directory = page.locator(".bzChannelDirectory");

    const response = page.waitForResponse(r =>
        new URL(r.url()).pathname ===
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

        const errors = [];
        const onError = error => errors.push(error.message);

        page.on("pageerror", onError);

        try {

            await qa14OpenWorkspace(page);

            const widths = [360, 768, 1280, 1920];

            for (const width of widths) {
                await qa14CheckLayout(page, width);
            }

            await page.setViewportSize({
                width: 1280,
                height: 900
            });

            const directory = page.locator(
                ".bzChannelDirectory"
            );

            assert.equal(
                await directory.locator(
                    ".bzChannelCard"
                ).count(),
                6
            );

            for (const name of [
                "Add Channel",
                "Refresh"
            ]) {
                assert.ok(
                    await directory.getByRole("button", {
                        name,
                        exact: true
                    }).isVisible()
                );
            }

            await qa14CheckKeyboard(page);

            assert.deepEqual(
                errors, [],
                "Marketplace JavaScript errors"
            );

            await page.screenshot({
                path: "qa14-results/C01-desktop.png",
                fullPage: true
            });


const { themes } = await import("../src/themes.js");

assert.equal(themes.length, 25);

for (const theme of themes) {

    await page.evaluate(vars => {

        for (const [key, value] of Object.entries(vars)) {
            document.documentElement.style.setProperty(
                "--" + key,
                value
            );
        }

    }, theme.vars);

    for (const width of [360, 768, 1280, 1920]) {

        await qa14CheckLayout(page, width);

        const tableIssues = await page.evaluate(() => {

            const issues = [];

            const tables = document.querySelectorAll(
                ".bzCommerceWorkspace table"
            );

            for (const table of tables) {

                if (!table.getClientRects().length) {
                    continue;
                }

                const headers = [
                    ...table.querySelectorAll("thead th")
                ];

                for (const row of table.querySelectorAll(
                    "tbody tr"
                )) {

                    const cells = [...row.cells];

                    if (
                        cells.length === 1 &&
                        cells[0].colSpan > 1
                    ) {
                        continue;
                    }

                    if (cells.length !== headers.length) {
                        issues.push("Column count mismatch");
                        continue;
                    }

                    cells.forEach((cell, i) => {

                        const h = headers[i]
                            .getBoundingClientRect();

                        const c = cell
                            .getBoundingClientRect();

                        if (
                            Math.abs(h.left - c.left) > 3 ||
                            Math.abs(h.width - c.width) > 3
                        ) {
                            issues.push(
                                "Misaligned column " + i
                            );
                        }
                    });
                }
            }

            return issues;
        });

        assert.deepEqual(
            tableIssues,
            [],
            `${theme.name}: ${width}px alignment failure`
        );

        console.log(
            `QA14_C01 ${theme.id} ${width}px verified`
        );
    }
}

await page.reload();
await qa14OpenWorkspace(page);


            return {
                status: "Partial",
                detail:
                    "Four responsive widths, six channel cards, " +
                    "controls, keyboard focus and page errors checked. " +
                    "Full theme and populated table alignment audit pending."
            };

        } finally {

            page.off("pageerror", onError);

            await page.setViewportSize({
                width: 1280,
                height: 900
            });
        }
    });

    /* =================================================
       C02 — Authentication and access control
    ================================================= */

    await qa14Case("C02", async () => {

        const paths = [
            "/admin/package-access",
            "/admin/channel-requests",
            "/admin/marketplaces",
            "/admin/marketplace-oauth",
            "/admin/marketplace-read",
            "/admin/channel-orders"
        ];

        for (const path of paths) {

            const authorized = await qa14Request(
                token, path
            );

            assert.equal(
                authorized.status, path === "/admin/channel-requests" ? 403 : 200,
                `Authorized access failed: ${path}\n` +
                `Response: ${authorized.status !== 200
                ? await authorized.text()
                : "OK"}`
            );

            for (const invalidToken of [
                "",
                "qa14-invalid-token"
            ]) {

                const denied = await qa14Request(
                    invalidToken, path
                );

                assert.ok(
                    [401, 403].includes(denied.status),
                    `Unauthorized access: ${path}, ` +
                    `HTTP ${denied.status}`
                );
            }
        }

        const before = await qa14Read(
            token, "/admin/channel-orders"
        );

        const deniedMutation = await qa14Request(
            "",
            "/admin/channel-requests",
            "PUT",
            {
                action: "add",
                name: "QA14 Unauthorized Channel",
                website: "https://example.com",
                mode: "manual",
                capabilities: ["product feed"]
            }
        );

        assert.ok(
            [401, 403].includes(deniedMutation.status)
        );

        const after = await qa14Read(
            token, "/admin/channel-orders"
        );

        assert.deepEqual(
            after.orders,
            before.orders,
            "Unauthorized mutation changed channel records"
        );

        return {
            status: "Partial",
            detail:
                "Six authorized and unauthorized API routes " +
                "checked; unauthorized mutation rejected. " +
                "Restricted staff and cross-tenant fixtures pending."
        };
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

            const failed = await qa14RefreshDirectory(page);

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

        return {
            status: "Partial",
            detail:
                "Empty fixture, reload, controlled HTTP 503, " +
                "successful retry and persisted state checked. " +
                "Failed-write and explicit error-message audit pending."
        };
    });
}


/* =====================================================
   QA14-A — Extended Test Cases
   ADM-R009-X01 to ADM-R009-X06
   Environment: DEV ONLY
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

    assert.ok(expectedRow);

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

        return {
            status: "Partial",
            detail:
                "Stock 0/1/10, invalid price boundaries, empty " +
                "catalog, future publication and HTTPS enforcement " +
                "verified against source. Live package channel limits " +
                "and expired/revoked token boundaries pending."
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

        return {
            status: "Partial",
            detail:
                "HTTP 409/429/503, delayed response, simulated " +
                "network disconnect and successful retries checked. " +
                "Actual timeout, failed-write recovery and duplicate " +
                "mutation protection pending."
        };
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
    assert.equal(BASE,"https://storeengine-dev-web.pages.dev");
    const suffix=randomBytes(5).toString("hex");
    const payload={name:"QA14-"+suffix,description:"QA14 isolated DEV fixture",category:"QA14 Testing",sku:"QA14-"+suffix,price:1250,stock:10,weightKg:0.1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",imageUrl:"https://example.com/qa14-product.png",published:true,...overrides};
    const response=await qa14Request(token,"/admin/products","POST",payload);
    const body=await response.text();
    assert.ok([200,201].includes(response.status),`Product creation HTTP ${response.status}: ${body.slice(0,500)}`);
    const saved=(await qa14Read(token,"/admin/products")).find(p=>p.name===payload.name);
    assert.ok(saved,"Product not persisted");
    assert.equal(saved.stock,payload.stock); assert.equal(saved.published,payload.published);
    if(payload.variants) assert.equal(saved.variants?.length,payload.variants.length);
    return saved;
}
function qa14ParseTSV(tsv) {
    const [header,...lines]=tsv.trimEnd().split(/\r?\n/);
    const keys=header.split("\t");
    assert.deepEqual(keys,["id","title","description","link","image_link","availability","price"]);
    return lines.map(line=>{const fields=line.split("\t");assert.equal(fields.length,keys.length);return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]));});
}

async function main() {
    await mkdir("qa14-results", {recursive:true});
    browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox"]
    });

    const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce"
    });

    page.setDefaultTimeout(30000);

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

    // Register an isolated DEV test store.
    await page.goto(BASE + "/admin.html");

    await page.getByRole("button", {
        name: /New here\? Create your store/
    }).click();

    await page.locator(
        'select[name="businessCountry"]'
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

    // Activate DEV trial.
    const activation = await fetch(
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

    assert.equal(
        activation.status, 200,
        "DEV trial activation failed"
    );

    await page.reload();

    await page.getByRole("heading", {
        name: "Admin dashboard",
        exact: true
    }).waitFor({ timeout: 60000 });

    report("QA14-SETUP", "Passed",
        "Isolated DEV store authenticated");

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


const expectedCases = [
    "C01", "C02", "C03",
    "T01", "T02", "T03", "T04",
    "X01", "X02", "X03",
    "X04", "X05", "X06"
].map(id => "ADM-R009-" + id);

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
    environment: "DEV",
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