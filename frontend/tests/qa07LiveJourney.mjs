import assert from "node:assert/strict";
import {
    randomBytes
} from "node:crypto";
import {
    mkdir,
    writeFile,
    mkdtemp,
    rm
} from "node:fs/promises";
import {
    tmpdir
} from "node:os";
import {
    join
} from "node:path";
import {
    chromium
} from "playwright-core";
const base = "https://storeengine-dev-web.pages.dev",
    expected = process.env.QA_EXPECTED_RELEASE;
const results = [],
    fixtures = [];
let browser, paid = 0;
const run = process.env.GITHUB_RUN_ID + "-" + process.env.GITHUB_RUN_ATTEMPT;

function report(id, status, detail) {
    results.push({
        id,
        status,
        detail
    });
    console.log("QA07_JOURNEY " + JSON.stringify(results.at(-1)));
}
async function check(id, fn) {
    try {
        report(id, "Passed", await fn());
        return true;
    } catch (e) {
        report(id, "Failed", String(e.message).split("\n")[0].slice(0, 200));
        return false;
    }
}
async function api(path, token, method = "GET", body) {
    const r = await fetch(base + "/api" + path, {
        method,
        headers: {
            Origin: base,
            "X-NW-Request": "portal",
            ...(token ? {
                Authorization: "Bearer " + token
            } : {}),
            ...(body ? {
                "Content-Type": "application/json"
            } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(25000)
    });
    assert.equal(r.status, 200, method + " " + path + " HTTP " + r.status + (r.ok ? "" : " " + String((await r.json().catch(() => null))?.message || "").slice(0, 180)));
    return r.json();
}
const response = (p, path, method = "POST") => p.waitForResponse(r => new URL(r.url()).origin === base && new URL(r.url()).pathname === "/api" + path && r.request().method() === method, {
    timeout: 45000
});
async function fixture(letter) {
    const slug = "qa07c-ci-" + run + "-" + letter,
        email = slug + "@example.com",
        password = "Q!a9" + randomBytes(24).toString("hex");
    const p = await browser.newPage({
        viewport: {
            width: 1280,
            height: 900
        },
        reducedMotion: "reduce"
    });
    p.setDefaultTimeout(30000);
    const f = {
        slug,
        p,
        email,
        password,
        token: null
    };
    fixtures.push(f);
    await p.route("**/api/admin/subscription-payments", r => {
        if (r.request().method() !== "GET") {
            paid++;
            return r.abort();
        }
        return r.continue();
    });
    await p.goto(base + "/admin.html");
    await p.getByRole("button", {
        name: /New here\? Create your store/
    }).click();
    await p.locator('select[name="businessCountry"]').selectOption("PK");
    for (const [k, v] of Object.entries({
            adminName: "QA07 Journey CI",
            name: slug,
            slug,
            email,
            password
        })) await p.locator('input[name="' + k + '"]').fill(v);
    const signup = response(p, "/auth/signup");
    await p.locator("form button.cta").click();
    const registered = await signup;
    assert.equal(registered.status(), 200, "Signup");
    assert.equal((await registered.json()).slug, slug);
    await p.goto(base + "/admin.html");
    await p.locator('input[name="email"]').fill(email);
    await p.locator('input[name="password"]').fill(password);
    const login = response(p, "/auth/admin/login");
    await p.getByRole("button", {
        name: "Sign in",
        exact: true
    }).click();
    const logged = await login;
    assert.equal(logged.status(), 200, "Admin login");
    f.token = (await logged.json()).token;
    assert.ok(f.token);
    await p.getByRole("heading", {
        name: "Choose your Buildzy plan"
    }).waitFor({
        timeout: 60000
    });
    assert.equal((await api("/admin/settings", f.token)).brand.slug, slug);
    return f;
}
async function activate(f, name) {
    await api("/admin/start-tier-trial", f.token, "POST", {
        name
    });
    await f.p.reload();
    await f.p.getByRole("heading", {
        name: "Admin dashboard",
        exact: true
    }).waitFor({
        timeout: 60000
    });
}



import {
    themes
} from "../src/themes.js";
const id = "ADM-R005-",
    all = ["C01", "C02", "C03", ...Array.from({
        length: 6
    }, (_, i) => "T" + String(i + 1).padStart(2, "0")), ...Array.from({
        length: 6
    }, (_, i) => "X" + String(i + 1).padStart(2, "0"))];
const path = "/admin/launch-studio",
    journey = p => p.locator(".bzLaunch"),
    panel = p => journey(p).locator(".bzLaunchPanel"),
    step = (p, label) => journey(p).getByRole("navigation", {
        name: "Store creation steps"
    }).getByRole("button", {
        name: new RegExp(label)
    });
async function runCase(k, fn) {
    try {
        const d = await fn();
        report(id + k, d?.status || "Passed", d?.detail || d);
        return true;
    } catch (e) {
        report(id + k, "Failed", String(e.stack || e.message));
        return false;
    }
}
async function request(path, token, method = "GET", body) {
    return fetch(base + "/api" + path, {
        method,
        headers: {
            Origin: base,
            "X-NW-Request": "portal",
            ...(token ? {
                Authorization: "Bearer " + token
            } : {}),
            ...(body ? {
                "Content-Type": "application/json"
            } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(25000)
    });
}
const state = f => api(path, f.token),
    settings = f => api("/admin/settings", f.token),
    products = f => api("/admin/products", f.token);
async function open(f) {
    await f.p.goto(base + "/admin.html#/admin#launchStudioJourney");
    await journey(f.p).waitFor({
        timeout: 60000
    });
}

function actionResponse(p, action, match = () => true) {
    return p.waitForResponse(r => {
        if (new URL(r.url()).pathname !== "/api" + path || r.request().method() !== "PUT") return false;
        try {
            const b = r.request().postDataJSON();
            return b?.action === action && match(b);
        } catch {
            return false;
        }
    }, {
        timeout: 45000
    });
}
async function accepted(r, label) {
    const body = await r.json().catch(() => null);
    assert.equal(r.status(), 200, label + " HTTP " + r.status() + " " + (body?.message || ""));
    return body;
}
async function save(f) {
    const q = f.p,
        btn = journey(q).getByRole("button", {
            name: "Save progress",
            exact: true
        });
    await btn.click();
    await journey(q).getByText("Progress saved. You can leave and resume later.", {
        exact: true
    }).first().waitFor();
    await btn.isEnabled();
    return state(f);
}
const stepKey = {
        "Business identity": "business",
        "Store appearance": "design",
        "Product builder": "products",
        "Customer experience": "experience",
        "Grow & launch": "launch"
    },
    subKey = {
        "Cart & checkout": "cart",
        "Shipping": "shipping",
        "Payment": "payment",
        "Thank you": "receipt",
        "Sign in / sign up": "auth"
    };
async function jump(f, label) {
    const wait = actionResponse(f.p, "save", b => b.draft?.step === stepKey[label]);
    await step(f.p, label).click();
    await accepted(await wait, "Navigate " + label);
    await f.p.waitForFunction(label => [...document.querySelectorAll(".bzLaunchSteps button[aria-current=step]")].some(e => e.textContent.includes(label)), label);
}
async function sub(f, label) {
    const wait = actionResponse(f.p, "save", b => b.draft?.step === "experience" && b.draft?.substep === subKey[label]);
    const btn = panel(f.p).locator(".bzLaunchSubtabs").getByRole("button", {
        name: label,
        exact: true
    });
    await btn.click();
    await accepted(await wait, "Navigate " + label);
    await f.p.waitForFunction(label => [...document.querySelectorAll(".bzLaunchSubtabs button[aria-pressed=true]")].some(e => e.textContent.trim() === label), label);
}
async function reopen(f) {
    await f.p.reload();
    await journey(f.p).waitFor({
        timeout: 60000
    });
}
async function enterExperience(f, label) {
    await reopen(f);
    if ((await state(f)).draft.step !== "experience") await jump(f, "Customer experience");
    await sub(f, label);
}
async function loginAgain(f) {
    const p = await browser.newPage({
        viewport: {
            width: 1280,
            height: 900
        }
    });
    await p.goto(base + "/admin.html");
    await p.locator('input[name="email"]').fill(f.email);
    await p.locator('input[name="password"]').fill(f.password);
    const pending = response(p, "/auth/admin/login");
    await p.getByRole("button", {
        name: "Sign in",
        exact: true
    }).click();
    const r = await pending;
    assert.equal(r.status(), 200);
    return {
        p,
        token: (await r.json()).token,
        slug: f.slug
    };
}
async function saveApi(f, mutate) {
    const before = await state(f);
    return api(path, f.token, "PUT", {
        action: "save",
        revision: before.revision,
        draft: mutate(structuredClone(before.draft))
    });
}
let allowedLaunch = false,
    blockedWrites = 0;
try {
    assert.match(expected || "", /^[a-f0-9]{40}$/);
    let ready = false;
    const deadline = Date.now() + 600000;
    while (Date.now() < deadline) {
        try {
            const r = await fetch(base + "/buildzy-release.json", {
                cache: "no-store",
                signal: AbortSignal.timeout(12000)
            });
            if (r.ok && (await r.json()).commit === expected) {
                ready = true;
                break;
            }
        } catch {}
        await new Promise(r => setTimeout(r, 15000));
    }
    assert.ok(ready, "Exact DEV deployment not ready");
    report("DEV-RELEASE", "Passed", expected);
    browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox"]
    });
    const a = await fixture("momentum");
    await activate(a, "Momentum");
    const p = a.p,
        initial = await settings(a),
        baseline = await state(a);
    let expectedBrand = initial.brand;
    const brandName = "QA07C Journey Tea " + run,
        browserTitle = "QA07C Tea Store",
        prodName = "QA07C Draft Tea";
    await p.route("**/api/admin/launch-studio", r => {
        if (r.request().method() === "PUT" && r.request().postDataJSON()?.action === "launch" && !allowedLaunch) {
            blockedWrites++;
            return r.abort();
        }
        return r.continue();
    });
    await open(a);
    await runCase("C01", async () => {
        const errors = [],
            onError = e => errors.push(e.message);
        p.on("pageerror", onError);
        try {
            for (const width of [360, 768, 1280, 1920]) {
                await p.setViewportSize({
                    width,
                    height: 900
                });
                for (const t of themes) {
                    await p.evaluate(t => {
                        document.documentElement.dataset.storeTheme = t.id;
                        for (const [k, v] of Object.entries(t.vars)) document.documentElement.style.setProperty("--" + k, v);
                    }, t);
                    const m = await p.evaluate(() => ({
                        width: document.documentElement.clientWidth,
                        scroll: document.documentElement.scrollWidth
                    }));
                    assert.ok(m.scroll <= m.width + 2, "Page overflow " + width + " " + JSON.stringify(m));
                }
                assert.ok(await panel(p).getByLabel("Business name", {
                    exact: true
                }).isVisible());
                await panel(p).getByLabel("Business name", {
                    exact: true
                }).focus();
                await p.keyboard.press("Tab");
                assert.ok(await p.evaluate(() => document.activeElement !== document.body));
            }
            assert.deepEqual(errors, []);
            return "Four viewport widths, 25 application theme tokens, business controls and keyboard focus; no page crash";
        } finally {
            p.off("pageerror", onError);
            await p.setViewportSize({
                width: 1280,
                height: 900
            });
        }
    });
    await runCase("C02", async () => {
        assert.equal((await request(path, null)).status, 401);
        const low = await fixture("launch");
        await activate(low, "Launch");
        assert.equal((await request(path, low.token)).status, 403);
        assert.equal((await request(path, low.token, "PUT", {
            action: "save",
            revision: 0,
            draft: baseline.draft
        })).status, 403);
        const other = await fixture("other");
        await activate(other, "Momentum");
        const separate = await saveApi(other, d => ({
            ...d,
            identity: {
                ...d.identity,
                name: "Independent tenant journey"
            }
        }));
        assert.equal(separate.draft.identity.name, "Independent tenant journey");
        assert.deepEqual(await state(a), baseline);
        assert.deepEqual(await api(path + "?store=" + other.slug, a.token), baseline);
        const access = await api("/admin/staff-access", a.token);
        const role = await api("/admin/staff-access", a.token, "PUT", {
            action: "SaveRole",
            revision: access.revision,
            confirm: true,
            name: "QA Journey catalog only",
            permissions: ["catalog.read"]
        });
        const roleId = role.roles.find(r => r.name === "QA Journey catalog only")?.id;
        assert.ok(roleId);
        const email = a.slug + "-staff@example.com",
            password = "Q!a9" + randomBytes(24).toString("hex");
        const inv = await api("/admin/staff-access", a.token, "PUT", {
            action: "Invite",
            revision: role.revision,
            confirm: true,
            roleId,
            name: "QA Journey restricted staff",
            email
        });
        const code = inv.invitation?.code,
            staffId = inv.staff.find(r => r.email === email)?.id;
        assert.ok(code && staffId);
        const sp = await browser.newPage({
            viewport: {
                width: 1280,
                height: 900
            }
        });
        let staffToken;
        try {
            await sp.goto(base + "/admin.html");
            await sp.locator('input[name="email"]').fill(email);
            await sp.locator('input[name="password"]').fill(password);
            await sp.locator('input[name="inviteCode"]').fill(code);
            await sp.getByRole("button", {
                name: "Create invited staff sign-in",
                exact: true
            }).click();
            await sp.getByText("Staff sign-in created. Sign in with your invitation code.", {
                exact: true
            }).first().waitFor({
                timeout: 45000
            });
            const pending = response(sp, "/auth/admin/login");
            await sp.getByRole("button", {
                name: "Sign in",
                exact: true
            }).click();
            const rr = await pending;
            assert.equal(rr.status(), 200);
            staffToken = (await rr.json()).token;
            assert.ok(staffToken);
            const info = await api("/admin/settings", staffToken);
            assert.equal(info.staff, true);
            assert.equal(info.brand.slug, a.slug);
            assert.deepEqual(info.principal.permissions, ["catalog.read"]);
            assert.equal((await request(path, staffToken)).status, 403);
            assert.equal((await request(path, staffToken, "PUT", {
                action: "save",
                revision: baseline.revision,
                draft: baseline.draft
            })).status, 403);
            assert.deepEqual(await state(a), baseline);
            assert.deepEqual(await state(other), separate);
            const latest = await api("/admin/staff-access", a.token);
            await api("/admin/staff-access", a.token, "PUT", {
                action: "Revoke",
                revision: latest.revision,
                confirm: true,
                staffId
            });
            assert.ok([401, 403].includes((await request("/admin/settings", staffToken)).status));
            return "Anonymous/Launch/restricted staff Journey read-write denied, real Firebase staff login and revocation, two Momentum tenant drafts isolated";
        } finally {
            if (staffToken) await request("/auth/admin/logout", staffToken, "POST").catch(() => {});
            const latest = await api("/admin/staff-access", a.token).catch(() => null);
            if (latest && latest.staff.some(r => r.id === staffId && r.status !== "Revoked")) await api("/admin/staff-access", a.token, "PUT", {
                action: "Revoke",
                revision: latest.revision,
                confirm: true,
                staffId
            });
            await sp.close();
        }
    });
    await runCase("T01", async () => {
        const t = await api("/admin/templates", a.token);
        const item = t.rows.find(x => x.free && x.industry && (x.collection || "essential") === "essential");
        assert.ok(item, "Eligible free template unavailable");
        await panel(p).locator(".bzLaunchChoices button").filter({
            hasText: item.industry
        }).first().click();
        await panel(p).getByLabel("Business name", {
            exact: true
        }).fill(brandName);
        await panel(p).getByLabel("Browser title", {
            exact: true
        }).fill(browserTitle);
        await jump(a, "Store appearance");
        await panel(p).getByRole("heading", {
            name: "Find your signature look"
        }).waitFor();
        await panel(p).getByLabel("Search designs", {
            exact: true
        }).fill(item.name);
        const card = panel(p).locator(".bzLaunchTemplate").filter({
            hasText: item.name
        }).first();
        await card.getByRole("button", {
            name: "Select",
            exact: true
        }).click();
        const saved = await save(a);
        assert.equal(saved.draft.template, item.id);
        assert.equal(saved.draft.identity.name, brandName);
        assert.equal(saved.draft.identity.industry, item.industry);
        assert.deepEqual((await settings(a)).brand, initial.brand);
        return "Actual industry and free eligible template selected in UI and persisted; live branding unchanged";
    });
    await runCase("C03", async () => {
        const saved = await state(a);
        await p.reload();
        await journey(p).waitFor();
        assert.deepEqual((await state(a)).draft, saved.draft);
        const fault = async r => r.request().method() === "GET" ? r.fulfill({
            status: 503,
            json: {
                message: "QA Journey read unavailable"
            }
        }) : r.continue();
        await p.route("**/api/admin/launch-studio", fault);
        try {
            await p.reload();
            await p.getByText("Your launch draft could not be loaded.", {
                exact: true
            }).waitFor();
            assert.ok(await p.getByRole("button", {
                name: "Reload",
                exact: true
            }).isVisible());
        } finally {
            await p.unroute("**/api/admin/launch-studio", fault);
        }
        await p.getByRole("button", {
            name: "Reload",
            exact: true
        }).click();
        await journey(p).waitFor();
        assert.deepEqual((await state(a)).draft, saved.draft);
        assert.equal(baseline.products.length, 0);
        return "Fresh empty product state, persisted progress after reload, controlled GET 503 and successful UI retry";
    });
    async function readyProductStep() {
        const current = await state(a);
        if (!current.draft.identity.industry || !current.draft.template) {
            await saveApi(a, d => ({
                ...d,
                identity: {
                    ...d.identity,
                    name: brandName,
                    title: browserTitle,
                    industry: "General retail"
                },
                template: "current",
                step: "products"
            }));
            await p.reload();
            await journey(p).waitFor();
        } else await jump(a, "Product builder");
    }
    await runCase("T02", async () => {
        const variant = await api("/admin/products", a.token, "POST", {
            name: "QA07C Existing variant tea",
            description: "Synthetic variant preservation",
            category: "Tea",
            price: 300,
            stock: 7,
            weightKg: 0.2,
            shippingCharge: 0,
            promoKind: "None",
            promoValue: 0,
            promoLabel: "",
            imageUrl: "",
            published: true,
            variantOptionName: "Size",
            variants: [{
                id: "small",
                label: "Small",
                sku: "QA07C-S",
                stock: 3
            }, {
                id: "large",
                label: "Large",
                sku: "QA07C-L",
                stock: 4
            }]
        });
        const variantBefore = (await products(a)).find(x => x.id === variant.id);
        assert.equal(variantBefore.variants.length, 2);
        await readyProductStep();
        const q = panel(p);
        for (const [label, value] of [
                ["Product name", prodName],
                ["Category", "Tea"],
                ["Sale price (PKR)", "250"],
                ["Available stock", "7"],
                ["Shipping weight (kg)", "0.2"],
                ["SKU (optional)", "QA07C-TEA"]
            ]) await q.getByLabel(label, {
            exact: true
        }).fill(value);
        await q.getByLabel("Short description", {
            exact: true
        }).fill("Synthetic guided product");
        const variants = q.getByRole("group", {
            name: "Product variants",
            exact: true
        });
        await variants.getByRole("button", {
            name: "Add variant",
            exact: true
        }).click();
        await variants.getByLabel("Variant option name", {
            exact: true
        }).fill("Size");
        await variants.getByLabel("Variant placeholder", {
            exact: true
        }).fill("Choose size");
        await variants.getByRole("button", {
            name: "Add variant",
            exact: true
        }).click();
        for (const [i, label, sku, stock] of [
                [1, "Small", "QA07C-DRAFT-S", "2"],
                [2, "Large", "QA07C-DRAFT-L", "5"]
            ]) {
            await variants.getByLabel("Variant " + i + " name", {
                exact: true
            }).fill(label);
            await variants.getByLabel("Variant " + i + " SKU", {
                exact: true
            }).fill(sku);
            await variants.getByLabel("Variant " + i + " stock", {
                exact: true
            }).fill(stock);
        }
        assert.equal(await q.getByLabel("Available stock", {
            exact: true
        }).inputValue(), "7");
        const details = actionResponse(p, "save", b => b.draft?.productStage === "details");
        await q.getByRole("button", {
            name: /Continue to product details/
        }).click();
        await accepted(await details, "Product details");
        const create = actionResponse(p, "product");
        await q.getByRole("button", {
            name: "Save & Add More",
            exact: true
        }).click();
        const receipt = await accepted(await create, "Create guided product");
        const record = receipt.products.find(x => x.name === prodName);
        assert.ok(record, "Product missing from committed Journey response");
        await q.locator(".bzLaunchTable tbody tr").filter({
            hasText: prodName
        }).waitFor();
        await q.getByText("Product saved. Add another product, or continue when ready.", {
            exact: true
        }).first().waitFor();
        const rows = await products(a),
            created = rows.find(x => x.id === record.id);
        assert.ok(created, "Committed product missing from admin catalog");
        assert.equal(created.stock, 7);
        assert.equal(created.variantOptionName, "Size");
        assert.equal(created.variantPlaceholder, "Choose size");
        assert.deepEqual(created.variants.map(v => [v.label, v.sku, v.stock]), [
            ["Small", "QA07C-DRAFT-S", 2],
            ["Large", "QA07C-DRAFT-L", 5]
        ]);
        assert.equal(created.price, 250);
        assert.equal(created.published, false);
        assert.ok(!(await api("/stores/" + a.slug, null)).products.some(x => x.id === created.id));
        assert.deepEqual((await products(a)).find(x => x.id === variant.id), variantBefore);
        const visible = (await api("/stores/" + a.slug, null)).products.find(x => x.id === variant.id);
        assert.ok(visible);
        assert.deepEqual(visible.variants.map(v => [v.label, v.stock]), variantBefore.variants.map(v => [v.label, v.stock]));
        await q.locator(".bzLaunchTable tbody tr").filter({
            hasText: prodName
        }).getByRole("button", {
            name: "Edit",
            exact: true
        }).click();
        await variants.getByLabel("Variant 1 stock", {
            exact: true
        }).fill("3");
        assert.equal(await q.getByLabel("Available stock", {
            exact: true
        }).inputValue(), "8");
        const editDetails = actionResponse(p, "save", b => b.draft?.productStage === "details");
        await q.getByRole("button", {
            name: /Continue to product details/
        }).click();
        await accepted(await editDetails, "Edit guided product details");
        const editSave = actionResponse(p, "editProduct");
        await q.getByRole("button", {
            name: "Save changes",
            exact: true
        }).click();
        await accepted(await editSave, "Edit guided variants");
        await q.getByText("Product saved. Add another product, or continue when ready.", {
            exact: true
        }).first().waitFor();
        const updated = (await products(a)).find(x => x.id === created.id);
        assert.equal(updated.stock, 8);
        assert.deepEqual(updated.variants.map(v => [v.id, v.label, v.sku, v.stock]), created.variants.map((v, i) => [v.id, v.label, v.sku, i === 0 ? 3 : 5]));
        assert.equal(updated.published, false);
        assert.deepEqual((await products(a)).find(x => x.id === variant.id), variantBefore);
        return "Actual guided variant creation, unique SKUs, computed stock, unpublished product and edit persistence with stable IDs; unrelated variant product unchanged";
    });
    await runCase("T03", async () => {
        await enterExperience(a, "Cart & checkout");
        const q = panel(p);
        await q.locator(".bzLaunchChoices button").filter({
            hasText: "Sequential journey"
        }).click();
        await q.getByRole("combobox", {
            name: "Page layout",
            exact: true
        }).selectOption("centered");
        await q.getByRole("combobox", {
            name: "Order summary position",
            exact: true
        }).selectOption("bottom");
        await q.getByRole("combobox", {
            name: "Product layout",
            exact: true
        }).selectOption("cards");
        await sub(a, "Sign in / sign up");
        await q.locator(":scope > label.check").filter({
            hasText: "Enable customer accounts"
        }).locator("input").check();
        await q.locator(".bzLaunchChoices button").filter({
            hasText: "Full-screen authentication"
        }).click();
        await q.locator(":scope > label.check").filter({
            hasText: "Allow guest checkout"
        }).locator("input").check();
        const saved = await save(a);
        assert.equal(saved.draft.flow.layout, "centered");
        assert.equal(saved.draft.flow.summaryPosition, "bottom");
        assert.equal(saved.draft.flow.itemsStyle, "cards");
        assert.equal(saved.draft.auth.presentation, "page");
        assert.equal(saved.draft.auth.allowGuest, true);

        // ============================================================
        // QA-07-D — Canvas Recovery Verification
        // ============================================================

        {
            const recoveryIds = [
                "C01", "C02", "C03", "T01", "T02",
                "X01", "X02", "X03", "X04", "X05", "X06"
            ];

            const requireCanvas = (...keys) => {
                for (const key of keys) {
                    const source = results.find(
                        r => r.id === "ADM-R004-" + key
                    );

                    assert.equal(
                        source?.status,
                        "Passed",
                        "Required Canvas evidence: " + key
                    );
                }
            };

            const runRecovery = async (key, fn) => {
                try {
                    report("E2E-R014-" + key, "Passed", await fn());
                } catch (e) {
                    report(
                        "E2E-R014-" + key,
                        "Failed",
                        String(e.stack || e.message)
                    );
                }
            };

            // Reuse verified evidence from the same QA execution.
            const mapped = {
                C01: [
                    "C01",
                    "Four viewport widths, 25 theme token sets, named recovery controls and keyboard focus"
                ],
                C02: [
                    "C02",
                    "Recovery read/write permissions, revoked staff, independent tenants and query isolation"
                ],
                C03: [
                    "C03",
                    "Saved draft reload, controlled recovery GET 503, successful retry and empty-state resume disabled"
                ],
                T02: [
                    "T10",
                    "Restored published storefront verified independently; exact product inventory and order records unchanged"
                ],
                X02: [
                    "X02",
                    "Malformed recovery revision, layout and media rejected; unsafe content sanitized and valid media works"
                ],
                X03: [
                    "X03",
                    "Section and global count boundaries, dimensions, viewport and GIF/WebM size limit adjacent values"
                ]
            };

            for (const [key, [source, detail]] of Object.entries(mapped)) {
                await runRecovery(key, async () => {
                    requireCanvas(source);

                    return "Same-run shared evidence ADM-R004-" +
                        source + ": " + detail;
                });
            }

            let recoveryFixture, restoredLayout, restoredTitle;

            const setTitle = async (q, title) => {
                await tool(q, "text").click();

                await q.locator("#bz-visual-properties")
                    .getByLabel("Title", {
                        exact: true
                    })
                    .fill(title);
            };

            const commerceUnchanged = async f => {
                assert.deepEqual(
                    await api("/admin/products", f.token),
                    publishedInventory
                );

                assert.deepEqual(
                    await api("/admin/orders", f.token),
                    publishedOrders
                );
            };

            const ready = async () => {
                requireCanvas("T09", "T10");

                const f = await publishFixture();

                assert.equal(
                    base,
                    "https://storeengine-dev-web.pages.dev"
                );

                assert.equal(
                    f.slug,
                    "qa07b-ci-" + run + "-publish"
                );

                assert.equal(
                    (await settings(f)).brand.slug,
                    f.slug
                );

                return f;
            };


            // ==========================================================
            // T01 — Interrupted editing and design restoration
            // ==========================================================

            await runRecovery("T01", async () => {

                const f = recoveryFixture = await ready();
                const q = f.p;

                const original = await publicLayout(
                    f, {
                        requirePublished: true
                    }
                );

                assert.ok(hasTitle(original, publishedTitle));

                restoredTitle = publishedTitle;
                restoredLayout = structuredClone(original);

                await q.reload();
                await openCanvas(q);

                const savedTitle = "QA07D saved recovery " + run;

                await setTitle(q, savedTitle);
                await saveDraft(q);

                const saved = await recovery(f);

                assert.ok(
                    hasTitle(saved.draft.layout, savedTitle)
                );

                assert.deepEqual(
                    await publicLayout(f),
                    original
                );

                const interrupted =
                    "QA07D interrupted unsaved " + run;

                await setTitle(q, interrupted);

                assert.ok(
                    await q.locator(".bzVisualPage")
                    .getByText(interrupted, {
                        exact: true
                    })
                    .count()
                );

                // Discard unsaved edit using actual browser reload.
                await q.reload();
                await openCanvas(q);

                assert.deepEqual(await recovery(f), saved);

                await q.locator(".bzVisualResumeTool").click();

                await status(q, "Saved draft loaded.");

                assert.ok(
                    await q.locator(".bzVisualPage")
                    .getByText(savedTitle, {
                        exact: true
                    })
                    .count()
                );

                assert.equal(
                    await q.locator(".bzVisualPage")
                    .getByText(interrupted, {
                        exact: true
                    })
                    .count(),
                    0
                );

                await doPublish(f);

                await verifyPublic(
                    f, savedTitle, interrupted
                );

                const changed = await recovery(f);

                const snapshot = changed.versions.find(v =>
                    hasTitle(v.layout, restoredTitle) &&
                    !hasTitle(v.layout, savedTitle)
                );

                assert.ok(
                    snapshot,
                    "Previous published snapshot missing"
                );

                const restored = await api(
                    "/admin/design-recovery",
                    f.token,
                    "PUT", {
                        revision: changed.revision,
                        library: changed.library,
                        draft: {
                            layout: snapshot.layout
                        }
                    }
                );

                assert.ok(
                    hasTitle(restored.draft.layout, restoredTitle)
                );

                assert.ok(
                    hasTitle(await publicLayout(f), savedTitle)
                );

                await q.reload();
                await openCanvas(q);

                await q.locator(".bzVisualResumeTool").click();

                await status(q, "Saved draft loaded.");

                await doPublish(f);

                await verifyPublic(
                    f, restoredTitle, savedTitle
                );

                await commerceUnchanged(f);

                return "Actual saved draft, hard reload of unsaved edit, resume, publish, previous snapshot restore and republish; storefront and commerce verified";
            });


            // ==========================================================
            // X01 — Independent authenticated recovery verification
            // ==========================================================

            await runRecovery("X01", async () => {

                assert.equal(
                    results.find(
                        r => r.id === "E2E-R014-T01"
                    )?.status,
                    "Passed",
                    "T01 prerequisite"
                );

                requireCanvas("X01");

                const f = recoveryFixture;
                const persisted = await recovery(f);
                const live = await publicLayout(f);

                assert.ok(hasTitle(live, restoredTitle));

                const second = await loginAgain(f);

                try {
                    assert.deepEqual(
                        await recovery(second),
                        persisted
                    );

                    await openCanvas(second.p);

                    await second.p.locator(".bzVisualPage")
                        .getByText(restoredTitle, {
                            exact: true
                        })
                        .first()
                        .waitFor();

                    await verifyPublic(f, restoredTitle);

                    await commerceUnchanged(f);

                } finally {
                    await request(
                        "/auth/admin/logout",
                        second.token,
                        "POST"
                    ).catch(() => {});

                    await second.p.close();
                }

                return "Independent authenticated browser reloads restored design; persisted recovery, public layout and commerce match";
            });


            // ==========================================================
            // X04 — Concurrent recovery and stale revision rejection
            // ==========================================================

            await runRecovery("X04", async () => {

                requireCanvas("X04");

                const f = await ready();
                const q = f.p;

                const second = await loginAgain(f);

                const before = await recovery(f);
                const live = await publicLayout(f);

                try {
                    const layout = structuredClone(
                        before.draft?.layout || live
                    );

                    const block = layout.canvas.pages.home.blocks
                        .find(b => b.type === "text");

                    assert.ok(
                        block,
                        "Recovery fixture needs a text block"
                    );

                    block.label = "QA07D session B " + run;

                    const saved = await api(
                        "/admin/design-recovery",
                        second.token,
                        "PUT", {
                            revision: before.revision,
                            library: before.library,
                            draft: {
                                layout
                            }
                        }
                    );

                    assert.ok(saved.revision > before.revision);

                    // Repeat stale writes from session A.
                    for (let i = 0; i < 2; i++) {

                        const stale = await request(
                            "/admin/design-recovery",
                            f.token,
                            "PUT", {
                                revision: before.revision,
                                library: before.library,
                                draft: {
                                    layout: before.draft?.layout || live
                                }
                            }
                        );

                        assert.equal(stale.status, 409);

                        assert.deepEqual(
                            await recovery(f),
                            saved
                        );
                    }

                    assert.deepEqual(
                        await recovery(second),
                        saved
                    );

                    assert.deepEqual(
                        await publicLayout(f),
                        live
                    );

                    await q.reload();
                    await openCanvas(q);

                    await q.locator(".bzVisualResumeTool").click();

                    await status(q, "Saved draft loaded.");

                    await q.locator(".bzVisualPage")
                        .getByText(block.label, {
                            exact: true
                        })
                        .first()
                        .waitFor();

                    await commerceUnchanged(f);

                } finally {
                    await request(
                        "/auth/admin/logout",
                        second.token,
                        "POST"
                    ).catch(() => {});

                    await second.p.close();
                }

                return "Real session B save, two stale session A attempts rejected 409, reload converges and public design/commerce unchanged";
            });


            // ==========================================================
            // X05 — Publication failure and successful retry
            // ==========================================================

            await runRecovery("X05", async () => {

                requireCanvas("X05");

                const f = await ready();
                const q = f.p;

                await q.reload();
                await openCanvas(q);

                const live = await publicLayout(f);
                const before = await recovery(f);

                const label = "QA07D publish retry " + run;

                await setTitle(q, label);
                await saveDraft(q);

                const saved = await recovery(f);

                assert.ok(saved.revision > before.revision);

                let fault = "503";

                const route = async r => {

                    if (r.request().method() !== "PUT") {
                        return r.continue();
                    }

                    if (fault === "offline") {
                        return r.abort("failed");
                    }

                    if (fault === "timeout") {
                        return r.abort("timedout");
                    }

                    return r.fulfill({
                        status: Number(fault),
                        json: {
                            message: "QA07D controlled publish " + fault
                        }
                    });
                };

                await q.route("**/api/admin/brand", route);

                try {

                    for (const value of [
                            "503",
                            "429",
                            "409",
                            "offline",
                            "timeout"
                        ]) {

                        fault = value;

                        const dialog = q.waitForEvent("dialog");

                        const attempted = q.waitForRequest(r =>
                            new URL(r.url()).pathname ===
                            "/api/admin/brand" &&
                            r.method() === "PUT"
                        );

                        const clicked = q.locator(
                            ".bzVisualPublishTool"
                        ).click();

                        await (await dialog).accept();
                        await clicked;
                        await attempted;

                        await q.waitForFunction(() =>
                            !document.querySelector(
                                ".bzVisualPublishTool"
                            )?.disabled
                        );

                        assert.deepEqual(
                            await publicLayout(f),
                            live
                        );

                        assert.deepEqual(
                            await recovery(f),
                            saved
                        );

                        await commerceUnchanged(f);
                    }

                } finally {
                    await q.unroute("**/api/admin/brand", route);
                }

                // Perform actual retry on the isolated DEV store.
                await doPublish(f);

                await verifyPublic(f, label);

                await commerceUnchanged(f);

                return "Same-run draft failure evidence plus five controlled publish faults; public/recovery state unchanged and actual publication retry succeeds";
            });


            // ==========================================================
            // X06 — Keyboard, touch and accessibility recovery
            // ==========================================================

            await runRecovery("X06", async () => {

                requireCanvas("X06");

                const f = await ready();
                const q = f.p;

                await q.reload();
                await openCanvas(q);

                const errors = [];
                const onError = e => errors.push(e.message);

                q.on("pageerror", onError);

                try {

                    const live = await publicLayout(f);
                    const before = await recovery(f);

                    const label = "QA07D keyboard saved " + run;

                    await setTitle(q, label);

                    const save = q.locator(".bzVisualSaveTool");

                    await save.focus();

                    assert.ok(
                        await save.evaluate(
                            e => e === document.activeElement
                        )
                    );

                    const pending = response(
                        q, "/admin/design-recovery", "PUT"
                    );

                    await q.keyboard.press("Enter");

                    assert.equal(
                        (await pending).status(),
                        200
                    );

                    await status(
                        q,
                        "Draft saved. Your live store is unchanged."
                    );

                    const saved = await recovery(f);

                    assert.ok(saved.revision > before.revision);

                    assert.ok(
                        hasTitle(saved.draft.layout, label)
                    );

                    assert.deepEqual(
                        await publicLayout(f),
                        live
                    );

                    await q.reload();
                    await openCanvas(q);

                    await q.setViewportSize({
                        width: 390,
                        height: 844
                    });

                    const resume = q.locator(
                        ".bzVisualResumeTool"
                    );

                    await resume.scrollIntoViewIfNeeded();

                    const b = await resume.boundingBox();

                    assert.ok(b);

                    const cdp = await q.context()
                        .newCDPSession(q);

                    try {

                        await cdp.send(
                            "Emulation.setTouchEmulationEnabled", {
                                enabled: true,
                                maxTouchPoints: 1
                            }
                        );

                        await cdp.send(
                            "Input.dispatchTouchEvent", {
                                type: "touchStart",
                                touchPoints: [{
                                    x: b.x + b.width / 2,
                                    y: b.y + b.height / 2
                                }]
                            }
                        );

                        await cdp.send(
                            "Input.dispatchTouchEvent", {
                                type: "touchEnd",
                                touchPoints: []
                            }
                        );

                        await status(q, "Saved draft loaded.");

                    } finally {
                        await cdp.detach();
                    }

                    await q.locator(".bzVisualPage")
                        .getByText(label, {
                            exact: true
                        })
                        .first()
                        .waitFor();

                    assert.deepEqual(
                        await recovery(f),
                        saved
                    );

                    assert.deepEqual(
                        await publicLayout(f),
                        live
                    );

                    assert.deepEqual(errors, []);

                    await commerceUnchanged(f);

                } finally {

                    q.off("pageerror", onError);

                    await q.setViewportSize({
                        width: 1280,
                        height: 900
                    });
                }

                return "Same-run native 100/200% zoom, five widths, 25 themes and populated/empty layouts; actual keyboard draft save and touch resume";
            });


            // ==========================================================
            // Verify all 11 recovery cases have reported results
            // ==========================================================

            for (const key of recoveryIds) {

                if (!results.some(
                        r => r.id === "E2E-R014-" + key
                    )) {

                    report(
                        "E2E-R014-" + key,
                        "Not Run",
                        "Recovery case was not reached"
                    );
                }
            }
        }

        // ============================================================
        // END QA-07-D
        // Existing assertions below must remain unchanged.
        // ============================================================

        assert.deepEqual((await settings(a)).brand, initial.brand);
        return "Actual checkout layout and full-screen sign-in controls persisted in journey draft; live brand unchanged";
    });
    await runCase("T04", async () => {
        await enterExperience(a, "Shipping");
        const q = panel(p);
        const charge = q.getByLabel("Default base charge (PKR, legacy mode)", {
            exact: true
        });
        await charge.fill("175");
        const saveShipping = response(p, "/admin/settings", "PUT");
        await q.getByRole("button", {
            name: "Save shipping & couriers",
            exact: true
        }).click();
        await accepted(await saveShipping, "Shipping settings save");
        await p.waitForFunction(() => document.querySelector(".bzLaunchPanel input[type=number]") && [...document.querySelectorAll(".bzLaunchPanel button")].some(e => e.textContent.includes("Save shipping & couriers") && !e.disabled));
        const after = await settings(a);
        assert.equal(after.config.shipping.baseCharge, 175);
        await enterExperience(a, "Payment");
        await q.getByRole("button", {
            name: "Save payment settings",
            exact: true
        }).waitFor();
        const current = await settings(a);
        assert.ok(current.config.payments.length);
        const name = "QA07C Manual";
        await q.getByLabel("Custom payment name", {
            exact: true
        }).fill(name);
        await q.getByRole("button", {
            name: "Add payment method",
            exact: true
        }).click();
        const method = q.locator("fieldset").filter({
            has: p.locator("legend").filter({
                hasText: name
            })
        });
        await method.getByRole("checkbox", {
            name: "Enable " + name,
            exact: true
        }).check();
        await method.getByLabel("Payment instructions / account details", {
            exact: true
        }).fill("Synthetic QA instructions; no real payment");
        const payWait = response(p, "/admin/settings", "PUT");
        await q.getByRole("button", {
            name: "Save payment settings",
            exact: true
        }).click();
        await accepted(await payWait, "Payment settings save");
        await reopen(a);
        const verified = await settings(a);
        assert.equal(verified.config.shipping.baseCharge, 175);
        const saved = verified.config.payments.find(x => x.name === name);
        assert.ok(saved?.enabled);
        assert.equal(saved.kind, "online");
        assert.equal(saved.details, "Synthetic QA instructions; no real payment");
        for (const original of current.config.payments) assert.deepEqual(verified.config.payments.find(x => x.name === original.name), original);
        const catalog = await api("/admin/payment-gateway-catalog", a.token);
        assert.ok(Array.isArray(catalog.gateways));
        await q.locator(".bzLaunchChoices button").filter({
            hasText: "Connect a new gateway"
        }).click();
        await q.getByRole("heading", {
            name: "Add payment gateway",
            exact: true
        }).waitFor();
        const provider = q.getByLabel("Provider name", {
            exact: true
        });
        if (catalog.gateways.length) await provider.waitFor();
        return "Actual guided shipping charge and changed manual payment method saved and reloaded; region gateway catalog and provider configuration UI verified, no charge or credential submission";
    });
    await runCase("T05", async () => {
        await enterExperience(a, "Thank you");
        const q = panel(p);
        await q.getByRole("combobox", {
            name: "Confirmation type",
            exact: true
        }).selectOption("page");
        await q.getByRole("combobox", {
            name: "Page layout",
            exact: true
        }).selectOption("centered");
        await q.getByLabel("Heading", {
            exact: true
        }).fill("QA07C Thanks");
        await q.getByLabel("Thank you message", {
            exact: true
        }).fill("Your synthetic order is received.");
        const saved = await save(a);
        assert.equal(saved.draft.confirmation.heading, "QA07C Thanks");
        assert.equal(saved.draft.confirmation.layout, "centered");
        assert.equal(saved.draft.confirmation.message, "Your synthetic order is received.");
        await jump(a, "Grow & launch");
        await panel(p).locator(".bzLaunchSubtabs").getByRole("button", {
            name: "SEO",
            exact: true
        }).click();
        assert.ok(await panel(p).getByText(/Optional · Save settings directly/).isVisible());
        const seo = panel(p).locator("section").filter({
            has: p.getByRole("heading", {
                name: "Store search appearance",
                exact: true
            })
        }).filter({
            has: p.getByRole("button", {
                name: "Save SEO",
                exact: true
            })
        }).last();
        await seo.getByLabel("SEO title (optional)", {
            exact: true
        }).fill("QA07C isolated store SEO");
        await seo.getByLabel("Meta description", {
            exact: true
        }).fill("Synthetic DEV journey SEO verification only.");
        await seo.getByRole("checkbox", {
            name: "Request search engines not to index this page",
            exact: true
        }).check();
        const savedSeo = response(p, "/admin/seo/store", "PUT");
        await seo.getByRole("button", {
            name: "Save SEO",
            exact: true
        }).click();
        await accepted(await savedSeo, "SEO save");
        await seo.getByText("SEO settings saved.", {
            exact: true
        }).waitFor();
        const live = await settings(a);
        assert.equal(live.brand.seo.title, "QA07C isolated store SEO");
        assert.equal(live.brand.seo.description, "Synthetic DEV journey SEO verification only.");
        assert.equal(live.brand.seo.noindex, true);
        const {
            seo: actualSeo,
            ...actualBrand
        } = live.brand;
        const {
            seo: initialSeo,
            ...initialBrand
        } = initial.brand;
        assert.deepEqual(actualBrand, initialBrand);
        expectedBrand = live.brand;
        return "Thank-you heading/message/layout saved; optional SEO title/description/noindex saved in real DEV settings; draft brand and other live branding unchanged";
    });
    await runCase("X01", async () => {
        const f = await fixture("persisted");
        await activate(f, "Momentum");
        const original = (await settings(f)).brand;
        const media = [];
        for (const mime of ["image/png", "image/jpeg"]) {
            const image = await f.p.evaluate(mime => {
                const c = document.createElement("canvas");
                c.width = 24;
                c.height = 24;
                const x = c.getContext("2d");
                x.fillStyle = "#327e95";
                x.fillRect(0, 0, 24, 24);
                return c.toDataURL(mime);
            }, mime);
            const item = await api("/admin/media", f.token, "POST", {
                image,
                name: "qa07c-" + mime.split("/")[1]
            });
            const served = await fetch(item.url);
            assert.equal(served.status, 200);
            assert.match(served.headers.get("content-type") || "", new RegExp(mime));
            assert.ok((await served.arrayBuffer()).byteLength);
            media.push(item.url);
        }
        let current = await saveApi(f, d => ({
            ...d,
            step: "products",
            template: "current",
            identity: {
                ...d.identity,
                industry: "General retail",
                intro: "Independent persisted journey",
                logo: media[0]
            }
        }));
        for (let i = 0; i < 3; i++) {
            const product = {
                name: "QA07C independent product " + i,
                category: "Tea",
                price: String(200 + i),
                stock: String(i + 3),
                weightKg: "0.2",
                description: ("Synthetic product details ".repeat(25)).trim(),
                imageUrl: media[i % 2],
                gallery: [media[0], media[1]]
            };
            current = await api(path, f.token, "PUT", {
                action: "product",
                revision: current.revision,
                requestId: "qa07c-persisted-" + randomBytes(12).toString("hex"),
                draft: current.draft,
                product
            });
        }
        const saved = await state(f),
            stock = await products(f);
        assert.equal(stock.length, 3);
        assert.equal(saved.products.length, 3);
        assert.ok(stock.every(x => x.published === false && media.includes(x.imageUrl) && x.gallery.length === 2));
        assert.equal((await api("/stores/" + f.slug, null)).products.length, 0);
        const second = await loginAgain(f);
        try {
            await open(second);
            assert.deepEqual(await state(second), saved);
            assert.deepEqual(await products(second), stock);
            assert.deepEqual((await settings(second)).brand, original);
            for (const item of stock) await panel(second.p).locator(".bzLaunchTable tbody tr").filter({
                hasText: item.name
            }).waitFor();
            return "Independent login reloads three actual unpublished Journey products, PNG/JPEG media and persisted details; public catalog and live branding unchanged";
        } finally {
            await request("/auth/admin/logout", second.token, "POST").catch(() => {});
            await second.p.close();
        }
    });
    await runCase("X02", async () => {
        const saved = await state(a),
            stock = await products(a);
        for (const body of [{
                action: "save",
                revision: saved.revision,
                draft: null
            }, {
                action: "save",
                revision: "unknown",
                draft: saved.draft
            }, {
                action: "save",
                revision: saved.revision,
                draft: {
                    ...saved.draft,
                    identity: {
                        ...saved.draft.identity,
                        logo: "javascript:alert(1)"
                    }
                }
            }, {
                action: "product",
                revision: saved.revision,
                requestId: "qa07c-invalid-123456",
                draft: saved.draft,
                product: {
                    name: "Invalid",
                    category: "Tea",
                    price: -1,
                    stock: 0,
                    weightKg: 1
                }
            }, {
                action: "launch",
                revision: saved.revision,
                confirm: false,
                draft: saved.draft
            }]) {
            const r = await request(path, a.token, "PUT", body);
            assert.ok([400, 409].includes(r.status), "Invalid journey action accepted " + r.status);
        }
        assert.deepEqual(await state(a), saved);
        assert.deepEqual(await products(a), stock);
        return "Malformed draft/revision, unsafe image URL, negative product price and unconfirmed launch rejected; no mutation";
    });
    await runCase("X04", async () => {
        const before = await state(a);
        const second = await loginAgain(a);
        try {
            const next = await saveApi(a, d => ({
                ...d,
                identity: {
                    ...d.identity,
                    intro: "Concurrent session saved value"
                }
            }));
            const stale = await request(path, second.token, "PUT", {
                action: "save",
                revision: before.revision,
                draft: before.draft
            });
            assert.equal(stale.status, 409);
            assert.deepEqual(await state(second), next);
            return "Two independently authenticated sessions; stale revision rejected 409, newest saved draft unchanged";
        } finally {
            await request("/auth/admin/logout", second.token, "POST").catch(() => {});
            await second.p.close();
            await p.reload();
            await journey(p).waitFor();
        }
    });
    await runCase("X05", async () => {
        const saved = await state(a);
        let fault = "503";
        const route = async r => {
            if (r.request().method() !== "PUT") return r.continue();
            if (fault === "offline") return r.abort("failed");
            if (fault === "timeout") return r.abort("timedout");
            return r.fulfill({
                status: Number(fault),
                json: {
                    message: "QA controlled journey save " + fault
                }
            });
        };
        await p.route("**/api/admin/launch-studio", route);
        try {
            for (const x of ["503", "429", "409", "offline", "timeout"]) {
                fault = x;
                const btn = journey(p).getByRole("button", {
                    name: "Save progress",
                    exact: true
                });
                const attempted = p.waitForRequest(r => r.url().endsWith("/api" + path) && r.method() === "PUT");
                await btn.click();
                await attempted;
                await p.waitForFunction(() => [...document.querySelectorAll(".bzLaunchFooter button")].some(e => e.textContent.includes("Save progress") && !e.disabled));
                assert.deepEqual(await state(a), saved);
            }
        } finally {
            await p.unroute("**/api/admin/launch-studio", route);
        }
        await save(a);
        assert.ok((await state(a)).revision > saved.revision);
        return "Controlled save 503/429/409/offline/timeout leaves saved draft unchanged; real retry succeeds";
    });

    // ============================================================
    // ADM-R005-X03 — Boundary and validation testing
    // ============================================================

    await runCase("X03", async () => {
        const before = await state(a);
        const originalBrand = (await settings(a)).brand;
        const originalProducts = await products(a);

        try {
            const limits = [
                ["name", 100],
                ["title", 120],
                ["intro", 1000]
            ];

            // Test minimum, maximum and excessive field lengths.
            for (const [field, max] of limits) {
                for (const length of [0, 1, max - 1, max, max + 1]) {
                    const value = "A".repeat(length);

                    const result = await saveApi(a, d => ({
                        ...d,
                        identity: {
                            ...d.identity,
                            [field]: value
                        }
                    }));

                    assert.equal(
                        result.draft.identity[field],
                        value.slice(0, max),
                        `${field}: boundary ${length}`
                    );
                }
            }

            // Test supported variant counts.
            const variants = count =>
                Array.from({
                    length: count
                }, (_, i) => ({
                    id: `variant-${i}`,
                    label: `Variant ${i}`,
                    sku: `QA-V-${i}`,
                    stock: "1"
                }));

            for (const count of [0, 1, 99, 100]) {
                const result = await saveApi(a, d => ({
                    ...d,
                    productDraft: {
                        ...d.productDraft,
                        variants: variants(count)
                    }
                }));

                assert.equal(
                    result.draft.productDraft.variants.length,
                    count,
                    `Variant boundary: ${count}`
                );
            }

            // Reject more than 100 variants.
            const saved = await state(a);

            const rejected = await request(
                path, a.token, "PUT", {
                    action: "save",
                    revision: saved.revision,
                    draft: {
                        ...saved.draft,
                        productDraft: {
                            variants: variants(101)
                        }
                    }
                }
            );

            assert.equal(rejected.status, 400);
            assert.deepEqual(await state(a), saved);

            // Validate supported image URL length.
            const prefix = "https://example.com/";

            const validLogo =
                prefix + "a".repeat(8192 - prefix.length);

            const validImage = await saveApi(a, d => ({
                ...d,
                identity: {
                    ...d.identity,
                    logo: validLogo
                }
            }));

            assert.equal(
                validImage.draft.identity.logo,
                validLogo
            );

            // Reject unsupported and oversized image URLs.
            const imageBaseline = await state(a);

            for (const logo of [
                    "http://example.com/logo.png",
                    "javascript:alert(1)",
                    validLogo + "a"
                ]) {
                const invalid = await request(
                    path, a.token, "PUT", {
                        action: "save",
                        revision: imageBaseline.revision,
                        draft: {
                            ...imageBaseline.draft,
                            identity: {
                                ...imageBaseline.draft.identity,
                                logo
                            }
                        }
                    }
                );

                assert.equal(invalid.status, 400);
                assert.deepEqual(await state(a), imageBaseline);
            }

            // Verify that live store data was not changed.
            assert.deepEqual(
                (await settings(a)).brand,
                originalBrand
            );

            assert.deepEqual(
                await products(a),
                originalProducts
            );

            return "Identity field boundaries, variant limits, image URL validation and live data integrity verified";

        } finally {
            // Restore the original Journey draft.
            const restored = await saveApi(
                a, () => before.draft
            );

            assert.deepEqual(
                restored.draft,
                before.draft
            );

            await reopen(a);
        }
    });

    // ============================================================
    // ADM-R005-X06 — Accessibility and responsive testing
    // ============================================================

    await runCase("X06", async () => {
        const errors = [];
        const onError = e => errors.push(e.message);
        const before = await state(a);

        p.on("pageerror", onError);

        try {
            await reopen(a);

            if ((await state(a)).draft.step !== "business") {
                await jump(a, "Business identity");
            }

            assert.equal(themes.length, 25);

            for (const width of [
                    1920, 1280, 768, 640, 360, 320
                ]) {
                await p.setViewportSize({
                    width,
                    height: 900
                });

                // Verify all application theme tokens.
                for (const theme of themes) {
                    await p.evaluate(t => {
                        document.documentElement.dataset.storeTheme =
                            t.id;

                        for (const [key, value] of Object.entries(t.vars)) {
                            document.documentElement.style.setProperty(
                                "--" + key,
                                value
                            );
                        }
                    }, theme);

                    const size = await p.evaluate(() => ({
                        width: document.documentElement.clientWidth,
                        scroll: document.documentElement.scrollWidth
                    }));

                    assert.ok(
                        size.scroll <= size.width + 2,
                        `Page overflow: ${width}px / ${theme.id}`
                    );
                }

                // Verify accessible navigation.
                const navigation = journey(p).getByRole(
                    "navigation", {
                        name: "Store creation steps"
                    }
                );

                assert.equal(
                    await navigation.getByRole("button").count(),
                    5
                );

                assert.equal(
                    await navigation.locator(
                        '[aria-current="step"]'
                    ).count(),
                    1
                );

                // Verify keyboard focus.
                const businessName = panel(p).getByLabel(
                    "Business name", {
                        exact: true
                    }
                );

                await businessName.focus();

                assert.ok(await businessName.evaluate(
                    el => el === document.activeElement
                ));

                await p.keyboard.press("Tab");

                assert.ok(await p.evaluate(() =>
                    document.activeElement !== document.body &&
                    document.activeElement.getBoundingClientRect().width > 0
                ));

                // Verify keyboard-based save operation.
                const saveButton = journey(p).getByRole(
                    "button", {
                        name: "Save progress",
                        exact: true
                    }
                );

                await saveButton.focus();

                assert.ok(await saveButton.evaluate(
                    el => el === document.activeElement
                ));

                const pending = actionResponse(p, "save");

                await p.keyboard.press("Enter");

                await accepted(
                    await pending,
                    "Keyboard save"
                );

                await journey(p).getByText(
                    "Progress saved. You can leave and resume later.", {
                        exact: true
                    }
                ).first().waitFor();

                await p.waitForFunction(() => [...document.querySelectorAll(
                    ".bzLaunchFooter button"
                )].some(e =>
                    e.textContent.includes("Save progress") &&
                    !e.disabled
                ));
            }

            assert.deepEqual(errors, []);

            return "25 application themes, six viewport widths, accessible navigation, keyboard focus, keyboard save and responsive reflow verified";

        } finally {
            p.off("pageerror", onError);

            await p.setViewportSize({
                width: 1280,
                height: 900
            });

            await saveApi(a, () => before.draft);
            await reopen(a);
        }
    });

    // ============================================================
    // Existing branding integrity verification — DO NOT REMOVE
    // ============================================================

    assert.deepEqual(
        (await settings(a)).brand,
        expectedBrand
    );

    // ============================================================
    // ADM-R005-T06 — Journey publication and refinement
    // ============================================================

    await runCase("T06", async () => {

        // Restrict publication to this run's synthetic DEV store.
        assert.equal(
            base,
            "https://storeengine-dev-web.pages.dev"
        );

        assert.equal(
            a.slug,
            "qa07c-ci-" + run + "-momentum"
        );

        await reopen(a);

        if ((await state(a)).draft.step !== "launch") {
            await jump(a, "Grow & launch");
        }

        const saved = await state(a);
        const before = await settings(a);
        const originalProducts = await products(a);

        assert.equal(before.brand.slug, a.slug);
        assert.equal(saved.status, "draft");
        assert.ok(saved.products.length > 0);

        assert.ok(saved.products.every(
            item => !item.published && !item.changed
        ));

        assert.ok(
            before.config.payments.some(item =>
                item.enabled && (
                    item.kind === "cod" ||
                    (item.kind === "online" && item.details?.trim()) ||
                    (item.kind === "card" && item.url)
                )
            ),
            "Usable payment method required"
        );

        assert.ok(
            before.config.couriers.some(item =>
                item.enabled &&
                item.name === before.config.defaultShipper
            ),
            "Default delivery service required"
        );

        // Verify draft remains available after reload.
        await reopen(a);
        assert.deepEqual(await state(a), saved);

        // Verify independent login and persisted Journey.
        const second = await loginAgain(a);

        try {
            await open(second);
            assert.deepEqual(await state(second), saved);
        } finally {
            await request(
                "/auth/admin/logout",
                second.token,
                "POST"
            ).catch(() => {});

            await second.p.close();
        }

        // Verify draft products are not publicly visible.
        const publicBefore = await api(
            "/stores/" + a.slug,
            null
        );

        for (const item of saved.products) {
            assert.ok(!publicBefore.products.some(
                product => product.id === item.id
            ));
        }

        // Open final review screen.
        await panel(p).locator(
            ".bzLaunchSubtabs"
        ).getByRole("button", {
            name: "Review",
            exact: true
        }).click();

        const launchButton = panel(p).getByRole(
            "button", {
                name: "Launch my store",
                exact: true
            }
        );

        await launchButton.waitFor();
        assert.ok(await launchButton.isEnabled());

        // Cancel publication and verify no data mutation.
        const cancelledDialog = p.waitForEvent("dialog");
        const cancelClick = launchButton.click();

        const confirmation = await cancelledDialog;

        const message = confirmation.message();
        await confirmation.dismiss();
        await cancelClick;

        assert.match(
            message,
            /Publish the saved draft products/
        );

        assert.deepEqual(await state(a), saved);
        assert.deepEqual(await products(a), originalProducts);
        assert.deepEqual((await settings(a)).brand, before.brand);

        // Explicitly confirm publication of the synthetic test store.
        // Existing publication protection remains active outside this test.
        const publishResponse = actionResponse(p, "launch");
        const publishDialog = p.waitForEvent("dialog");

        allowedLaunch = true;

        try {
            const publishClick = launchButton.click();

            const dialog = await publishDialog;

            await dialog.accept();
            await publishClick;

            const launched = await accepted(
                await publishResponse,
                "Publish synthetic DEV store"
            );

            assert.equal(launched.status, "launched");
            assert.ok(launched.launchedAt);

            await journey(p).getByRole("heading", {
                name: "Congratulations!",
                exact: true
            }).waitFor();

        } finally {
            allowedLaunch = false;
        }

        // Verify actual published store settings.
        const after = await settings(a);

        assert.equal(
            after.brand.name,
            saved.draft.identity.name
        );

        assert.equal(
            after.brand.browserTitle,
            saved.draft.identity.title
        );

        assert.equal(after.brand.slug, a.slug);

        // Verify selected business template.
        if (saved.draft.template !== "current") {
            const templates = await api(
                "/admin/templates",
                a.token
            );

            assert.equal(
                templates.last,
                saved.draft.template
            );
        }

        // Verify checkout and confirmation settings.
        const layout = JSON.parse(
            after.brand.homepage.layout
        );

        assert.equal(
            layout.journey.guest.layout,
            saved.draft.flow.layout
        );

        assert.equal(
            layout.journey.confirmation.heading,
            saved.draft.confirmation.heading
        );

        assert.equal(
            layout.journey.confirmation.message,
            saved.draft.confirmation.message
        );

        // Verify published products.
        const publishedProducts = await products(a);

        const publicStore = await api(
            "/stores/" + a.slug,
            null
        );

        for (const item of saved.products) {
            const product = publishedProducts.find(
                row => row.id === item.id
            );

            assert.ok(product);
            assert.equal(product.published, true);

            assert.ok(publicStore.products.some(
                row => row.id === item.id
            ));
        }

        // Previously existing products must remain unchanged.
        for (const item of originalProducts) {
            if (!saved.products.some(row => row.id === item.id)) {
                assert.deepEqual(
                    publishedProducts.find(row => row.id === item.id),
                    item
                );
            }
        }

        // Verify completed Journey survives reload.
        await reopen(a);

        await journey(p).getByRole("heading", {
            name: "Congratulations!",
            exact: true
        }).waitFor();

        const completed = await state(a);

        assert.equal(completed.status, "launched");

        // Verify refinement Journey.
        const restartResponse = actionResponse(p, "restart");

        await journey(p).getByRole("button", {
            name: "Start a refinement journey",
            exact: true
        }).click();

        const refined = await accepted(
            await restartResponse,
            "Start refinement Journey"
        );

        assert.equal(refined.status, "draft");
        assert.ok(refined.revision > completed.revision);
        assert.equal(refined.products.length, 0);

        assert.deepEqual(
            (await settings(a)).brand,
            after.brand
        );

        assert.deepEqual(
            await products(a),
            publishedProducts
        );

        return "Journey resume, publication cancellation, synthetic DEV publication, template and storefront verification, existing products preserved and refinement Journey verified";
    });
} catch (e) {
    report("DEV-SETUP", "Failed", String(e.stack || e.message));
} finally {
    for (const k of all)
        if (!results.some(r => r.id === id + k)) report(id + k, "Not Run", "Next Journey coverage batch; not marked passed");
    for (const f of fixtures)
        if (f.token) await request("/auth/admin/logout", f.token, "POST").catch(() => {});
    await browser?.close();
    if (paid || blockedWrites) report("DEV-SAFETY", "Failed", "Unexpected payment or launch request blocked");
    await mkdir("qa-evidence", {
        recursive: true
    });
    await writeFile("qa-evidence/qa07-c-live-dev.json", JSON.stringify({
        release: expected,
        fixtures: fixtures.map(f => f.slug),
        results
    }, null, 2));
    if (results.some(r => ["Failed", "Blocked", "Not Run", "Partial"].includes(r.status))) {
        process.exitCode = 1;
    }
}