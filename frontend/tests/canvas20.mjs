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
const base = "https://storeengine-qa-web.pages.dev",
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
    console.log("QA07_CANVAS " + JSON.stringify(results.at(-1)));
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
async function api(path, token, method = "GET", body, attempt=0) {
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
    if(method==="GET"&&attempt<2&&[503,409].includes(r.status)){console.log("Read retry",r.status,path.split("?")[0]);await new Promise(r=>setTimeout(r,2000*(attempt+1)));return api(path,token,method,body,attempt+1)}
    assert.equal(r.status, 200, method + " " + path + " HTTP " + r.status + (r.ok ? "" : " " + String((await r.json().catch(() => null))?.message || "").slice(0, 180)));
    return r.json();
}
const response = (p, path, method = "POST") => p.waitForResponse(r => new URL(r.url()).origin === base && new URL(r.url()).pathname === "/api" + path && r.request().method() === method, {
    timeout: 45000
});
async function fixture(letter) {
    const slug = "qa07b-ci-" + run + "-" + letter,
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
    await readyCountries(p);await p.locator('select[name="businessCountry"]').selectOption("PK");
    for (const [k, v] of Object.entries({
            adminName: "QA07 Canvas CI",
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
    for(let attempt=0;;attempt++){
 await f.p.waitForTimeout(1750+attempt*1500);
 try{await api("/admin/start-tier-trial",f.token,"POST",{name});break}
 catch(e){if(attempt>=2||!String(e.message).includes("409 Store changed while opening"))throw e}
}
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
const id = "ADM-R004-",
    all = ["C01", "C02", "C03", ...Array.from({
        length: 10
    }, (_, i) => "T" + String(i + 1).padStart(2, "0")), ...Array.from({
        length: 6
    }, (_, i) => "X" + String(i + 1).padStart(2, "0"))];
async function runCase(k, fn) {if(!["C01","C02","T01"].includes(k))return;
    try {
        const d = await fn();
        report(id + k, d?.status || "Passed", d?.detail || d);
        return true;
    } catch (e) {
        report(id + k, "Failed", String(e.message).split("\n").slice(0, 5).join(" | ").slice(0, 900));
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
const recovery = f => api("/admin/design-recovery", f.token);
const settings = f => api("/admin/settings", f.token);
const blockList = r => r.draft?.layout?.canvas?.pages?.home?.blocks || [];
const studio = p => p.getByRole("main", {
    name: "Buildzy Canvas",
    exact: true
});
const tool = (p, type) => p.locator('#bz-visual-toolbox button[data-canvas-block-type="' + type + '"]');
const status = (p, msg) => p.locator(".bzVisualStatus").filter({
    hasText: msg
}).waitFor({
    state: "visible"
});
async function openCanvas(p) {
    if (await studio(p).isVisible()) return;
    await p.goto(base + "/admin.html#/admin#launchStudio");
    await p.getByRole("region", {
        name: "Buildzy Canvas",
        exact: true
    }).getByRole("button", {
        name: "Launch Studio",
        exact: true
    }).click();
    await studio(p).waitFor();
}
async function saveDraft(p) {
    const wait = response(p, "/admin/design-recovery", "PUT");
    await p.locator(".bzVisualSaveTool").click();
    assert.equal((await wait).status(), 200);
    await status(p, "Draft saved. Your live store is unchanged.");
}
async function exitCanvas(p) {
    await p.locator(".bzVisualExitTool").click();
    if (await p.getByRole("button", {
            name: "Discard edits",
            exact: true
        }).isVisible()) await p.getByRole("button", {
        name: "Discard edits",
        exact: true
    }).click();
    await p.getByRole("region", {
        name: "Buildzy Canvas",
        exact: true
    }).waitFor();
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
        token: (await r.json()).token
    };
}
let blockedWrites = 0;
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
    assert.ok(ready, "Exact QA deployment not ready");
    report("QA-RELEASE", "Passed", expected);
    browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox"]
    });
    const a = await fixture("momentum");
    await activate(a, "Momentum");
    const p = a.p;
    const initial = await settings(a),
        baseline = await recovery(a);
    const productNames = ["QA07B Tea Long " + ("Organic harvest ".repeat(5)).trim(), "QA07B Green Tea", "QA07B Black Tea"];
    for (const name of productNames) await api("/admin/products", a.token, "POST", {
        name,
        description: "Synthetic QA Canvas fixture",
        category: "Tea",
        price: 250,
        stock: 5,
        weightKg: 0.1,
        shippingCharge: 0,
        promoKind: "None",
        promoValue: 0,
        promoLabel: "",
        imageUrl: "",
        published: true,
        ...(name === productNames[0] ? {
            variantOptionName: "Size",
            variants: [{
                id: "small",
                label: "Small",
                sku: "QA07-S",
                stock: 2
            }, {
                id: "large",
                label: "Large",
                sku: "QA07-L",
                stock: 3
            }]
        } : {})
    });
    const initialProducts = await api("/admin/products", a.token);
    assert.equal(initialProducts.length, 3, "Expected exactly three fixture products");
    const png = await p.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 32;
        c.height = 32;
        const x = c.getContext("2d");
        x.fillStyle = "#248965";
        x.fillRect(0, 0, 32, 32);
        return c.toDataURL("image/png");
    });
    const gif = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    let media;
    async function ensureMedia() {
        if (media) return media;
        const image = await api("/admin/media", a.token, "POST", {
                image: png,
                name: "qa07b-image.png"
            }),
            promo = await api("/admin/media", a.token, "POST", {
                promo: gif,
                name: "qa07b-promo.gif"
            });
        for (const [item, mime] of [
                [image, "image/png"],
                [promo, "image/gif"]
            ]) {
            assert.ok(item.url.startsWith(base + "/api/media/"));
            const r = await fetch(item.url);
            assert.equal(r.status, 200);
            assert.match(r.headers.get("content-type") || "", new RegExp(mime));
            assert.ok((await r.arrayBuffer()).byteLength > 0);
        }
        return media = {
            image,
            promo
        };
    }

    await p.route("**/api/admin/brand", r => {
        if (r.request().method() !== "GET") {
            blockedWrites++;
            return r.abort();
        }
        return r.continue();
    });
    await openCanvas(p);
    await runCase("T01", async () => {
        assert.ok(await studio(p).isVisible());
        assert.ok(await p.locator(".bzVisualExitTool").isVisible());
        assert.equal(await p.locator(".merchantShell").isVisible(), false);
        await exitCanvas(p);
        assert.equal(await studio(p).count(), 0);
        assert.ok(await p.getByRole("region", {
            name: "Buildzy Canvas",
            exact: true
        }).isVisible());
        assert.equal(JSON.stringify((await settings(a)).brand), JSON.stringify(initial.brand));
        await openCanvas(p);
        return "Momentum merchant opened fullscreen Canvas and exited to original Canvas launcher; published brand unchanged";
    });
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
                        scroll: document.documentElement.scrollWidth,
                        overflow: [...document.querySelectorAll(".bzVisualStudio *")].filter(e => {
                            const r = e.getBoundingClientRect();
                            return r.width && r.right > document.documentElement.clientWidth + 2 && getComputedStyle(e).position !== "fixed" && !e.closest(".bzVisualControlTree");
                        }).slice(0, 6).map(e => ({
                            tag: e.tagName,
                            cls: typeof e.className === "string" ? e.className.slice(0, 100) : "",
                            right: Math.round(e.getBoundingClientRect().right)
                        }))
                    }));
                    assert.ok(m.scroll <= m.width + 2, "Unintended overflow " + width + " " + JSON.stringify(m));
                }
                for (const label of ["Exit Studio", "Desktop", "Mobile", "Business Templates", "Preview", "Save draft", "Resume draft", "Publish design"]) assert.ok(await studio(p).getByRole("button", {
                    name: label,
                    exact: true
                }).isVisible(), "Missing " + label);
                await p.locator(".bzVisualExitTool").focus();
                await p.keyboard.press("Tab");
                assert.ok(await p.evaluate(() => document.activeElement !== document.body));
            }
            assert.deepEqual(errors, []);
            return "Four widths, all " + themes.length + " theme token sets, named toolbar controls and keyboard focus verified";
        } finally {
            p.off("pageerror", onError);
            await p.setViewportSize({
                width: 1280,
                height: 900
            });
        }
    });
    await runCase("C02", async () => {
        const low = await fixture("launch");
        await activate(low, "Launch");
        assert.equal((await request("/admin/design-recovery", null)).status, 401);
        assert.equal((await request("/admin/design-recovery", low.token, "PUT", {
            revision: 0,
            library: [],
            draft: null
        })).status, 403);
        const read = async (path, token) => fetch(base + "/api" + path, {
            headers: {
                Origin: base,
                "X-NW-Request": "portal",
                Authorization: "Bearer " + token
            },
            signal: AbortSignal.timeout(25000)
        });
        assert.equal((await read("/admin/design-recovery", low.token)).status, 403, "Launch must not access Canvas recovery");
        assert.equal((await api("/admin/settings", low.token)).brand.slug, low.slug);
        assert.equal((await api("/admin/settings", a.token)).brand.slug, a.slug);
        assert.notEqual(low.slug, a.slug);
        const ownDraft = await api("/admin/design-recovery", a.token);
        const other = await fixture("momentum-other");
        await activate(other, "Momentum");
        const otherInitial = await recovery(other);
        const otherTitle = "QA07B separate tenant";
        const otherDraft = await api("/admin/design-recovery", other.token, "PUT", {
            revision: otherInitial.revision,
            library: [],
            draft: {
                layout: {
                    canvas: {
                        version: 1,
                        pages: {
                            home: {
                                layout: "flow",
                                blocks: [{
                                    id: "control-other-tenant",
                                    type: "text",
                                    label: otherTitle,
                                    width: 100,
                                    height: 72
                                }]
                            }
                        }
                    }
                }
            }
        });
        assert.ok(blockList(otherDraft).some(b => b.label === otherTitle));
        assert.deepEqual(await recovery(a), ownDraft);
        const query = "/admin/design-recovery?store=" + encodeURIComponent(other.slug);
        assert.deepEqual(await api(query, a.token), ownDraft, "Query cannot select a different tenant");
        assert.deepEqual(await api("/admin/design-recovery?store=" + encodeURIComponent(a.slug), other.token), otherDraft);
        const otherProduct = await api("/admin/products", other.token, "POST", {
            name: "Other tenant only",
            description: "QA fixture",
            category: "Tea",
            price: 300,
            stock: 7,
            weightKg: 0.1,
            shippingCharge: 0,
            promoKind: "None",
            promoValue: 0,
            promoLabel: "",
            imageUrl: "",
            published: true
        });
        assert.ok(!(await api("/admin/products?store=" + encodeURIComponent(other.slug), a.token)).some(x => x.id === otherProduct.id));
        assert.deepEqual(await api("/admin/products", a.token), initialProducts);
        const access = await api("/admin/staff-access", a.token);
        const role = await api("/admin/staff-access", a.token, "PUT", {
            action: "SaveRole",
            revision: access.revision,
            confirm: true,
            name: "QA Canvas catalog only",
            permissions: ["catalog.read"]
        });
        const roleId = role.roles.find(r => r.name === "QA Canvas catalog only")?.id;
        assert.ok(roleId);
        const email = a.slug + "-staff@example.com",
            password = "Q!a9" + randomBytes(24).toString("hex");
        const inv = await api("/admin/staff-access", a.token, "PUT", {
            action: "Invite",
            revision: role.revision,
            confirm: true,
            roleId,
            name: "QA Canvas restricted staff",
            email
        });
        const code = inv.invitation?.code,
            staffId = inv.staff.find(r => r.email === email)?.id;
        assert.ok(code && staffId, "Synthetic staff invite missing");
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
            const login = response(sp, "/auth/admin/login");
            await sp.getByRole("button", {
                name: "Sign in",
                exact: true
            }).click();
            const rr = await login;
            assert.equal(rr.status(), 200, "Actual QA Firebase staff sign-in");
            staffToken = (await rr.json()).token;
            assert.ok(staffToken);
            const info = await api("/admin/settings", staffToken);
            assert.equal(info.staff, true);
            assert.equal(info.brand.slug, a.slug);
            assert.deepEqual(info.principal.permissions, ["catalog.read"]);
            assert.equal((await request("/admin/design-recovery", staffToken, "PUT", {
                revision: ownDraft.revision,
                library: [],
                draft: null
            })).status, 403);
            assert.equal((await read("/admin/design-recovery", staffToken)).status, 403);
            assert.equal((await read("/admin/staff-access", staffToken)).status, 403);
            assert.deepEqual(await api("/admin/design-recovery", a.token), ownDraft);
            assert.deepEqual((await settings(a)).brand, initial.brand);
            assert.deepEqual(await recovery(other), otherDraft);
            const current = await api("/admin/staff-access", a.token);
            await api("/admin/staff-access", a.token, "PUT", {
                action: "Revoke",
                revision: current.revision,
                confirm: true,
                staffId
            });
            const revoked = await read("/admin/settings", staffToken);
            assert.ok([401, 403].includes(revoked.status), "Revoked staff session must be denied");
            return "Real QA catalog-only staff login; anonymous, Launch and staff Canvas read/write denied; separate Momentum draft and product isolation including query spoof; revoked staff session denied";
        } finally {
            if (staffToken) await fetch(base + "/api/auth/admin/logout", {
                method: "POST",
                headers: {
                    Origin: base,
                    "X-NW-Request": "portal",
                    Authorization: "Bearer " + staffToken
                },
                signal: AbortSignal.timeout(10000)
            }).catch(() => {});
            const current = await api("/admin/staff-access", a.token).catch(() => null);
            if (current && current.staff.some(r => r.id === staffId && r.status !== "Revoked")) await api("/admin/staff-access", a.token, "PUT", {
                action: "Revoke",
                revision: current.revision,
                confirm: true,
                staffId
            });
            await sp.close();
        }
    });
    await runCase("T07", async () => {
        const stage = p.locator(".bzVisualStage");
        for (const d of ["Mobile", "Desktop"]) {
            await studio(p).getByRole("button", {
                name: d,
                exact: true
            }).click();
            assert.equal(await stage.getAttribute("data-device"), d.toLowerCase());
        }
        await p.locator(".bzVisualPreviewTool").click();
        assert.equal(await p.locator(".bzVisualGrid").evaluate(e => e.classList.contains("is-preview")), true);
        assert.equal(await p.locator("#bz-visual-toolbox").count(), 0);
        await p.locator(".bzVisualPreviewTool").click();
        assert.ok(await p.locator("#bz-visual-toolbox").isVisible());
        return "Actual mobile/desktop preview and return to editor, editor-only controls hidden during preview";
    });
    const count = () => p.locator(".bzVisualPage .bzVisualBlock[data-control-id]").count();
    const n = await count();
    let title = "QA07B independent draft";
    await runCase("T02", async () => {
        const before = await count();
        await tool(p, "text").click();
        assert.equal(await count(), before + 1);
        const first = p.locator(".bzVisualPage .bzVisualBlock[data-selected=true]");
        await first.waitFor();
        const firstId = await first.getAttribute("data-control-id");
        await p.locator("#bz-visual-properties").getByRole("button", {
            name: "Style",
            exact: true
        }).click();
        await p.getByLabel("Width (%)", {
            exact: true
        }).fill("65");
        await p.getByLabel("Width (%)", {
            exact: true
        }).blur();
        assert.match(await first.getAttribute("style"), /65%/);
        const page = p.locator(".bzVisualPage");
        await tool(p, "button").dragTo(page, {
            targetPosition: {
                x: 20,
                y: 20
            }
        });
        assert.equal(await count(), before + 2, "Toolbox drag must create a control");
        const selected = p.locator(".bzVisualPage .bzVisualBlock[data-selected=true]");
        const secondId = await selected.getAttribute("data-control-id");
        assert.ok(secondId && secondId !== firstId);
        const resize = selected.getByRole("button", {
            name: "Resize control",
            exact: true
        });
        await resize.scrollIntoViewIfNeeded();
        const box = await resize.boundingBox();
        assert.ok(box);
        const previous = await selected.evaluate(e => parseFloat(e.style.getPropertyValue("--bz-canvas-width")));
        await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await p.mouse.down();
        await p.mouse.move(box.x + box.width / 2 - 55, box.y + box.height / 2 + 25, {
            steps: 8
        });
        await p.mouse.up();
        const current = await selected.evaluate(e => parseFloat(e.style.getPropertyValue("--bz-canvas-width")));
        assert.ok(Number.isFinite(current) && current < previous, "Pointer resize must reduce width");
        await p.getByRole("button", {
            name: "Delete control",
            exact: true
        }).click();
        assert.equal(await count(), before + 1);
        await p.locator('[data-control-id="' + firstId + '"]').click({
            position: {
                x: 12,
                y: 12
            }
        });
        await p.getByRole("button", {
            name: "Delete control",
            exact: true
        }).click();
        assert.equal(await count(), before);
        return "Actual toolbox drag-and-drop, selection, properties resize, pointer resize and deletion verified on Canvas";
    });
    await runCase("T08", async () => {
        const before = await count();
        await tool(p, "text").click();
        assert.equal(await count(), before + 1);
        await p.locator(".bzVisualUndoTool").click();
        assert.equal(await count(), before);
        await p.locator(".bzVisualRedoTool").click();
        assert.equal(await count(), before + 1);
        await p.locator(".bzVisualPage .bzVisualBlock[data-control-id]").last().click({
            position: {
                x: 12,
                y: 12
            }
        });
        await p.locator("#bz-visual-properties").getByRole("button", {
            name: "Content",
            exact: true
        }).click();
        await p.getByLabel("Title", {
            exact: true
        }).fill(title);
        await saveDraft(p);
        const saved = await recovery(a);
        assert.ok(blockList(saved).some(b => b.type === "text" && b.label === title));
        await exitCanvas(p);
        await openCanvas(p);
        await p.locator(".bzVisualResumeTool").click();
        await status(p, "Saved draft loaded.");
        assert.ok(await p.locator(".bzVisualPage").getByText(title, {
            exact: true
        }).count());
        assert.deepEqual(await recovery(a), saved);
        return "Undo/redo, actual draft save, exit, reopen and resume; saved title verified against API";
    });
    async function ensureIndependentDraft() {
        const current = await recovery(a);
        if (blockList(current).some(b => b.label === title)) return current;
        const r = await api("/admin/design-recovery", a.token, "PUT", {
            revision: current.revision,
            library: current.library,
            draft: {
                layout: {
                    ...(current.draft?.layout || {}),
                    canvas: {
                        version: 1,
                        pages: {
                            home: {
                                layout: "flow",
                                blocks: [{
                                    id: "control-qa07b-independent",
                                    type: "text",
                                    label: title,
                                    text: "Independent persisted verification fixture",
                                    width: 100,
                                    height: 72
                                }]
                            }
                        }
                    }
                }
            }
        });
        assert.ok(blockList(r).some(b => b.label === title));
        return r;
    }
    await runCase("X01", async () => {
        const current = await ensureIndependentDraft(),
            files = await ensureMedia(),
            longText = "QA07B " + ("Independent persisted long content. ".repeat(30)).trim();
        const next = structuredClone(current.draft.layout);
        next.canvas.pages.home.blocks = blockList(current).filter(b => b.id !== "control-qa07b-media-image" && b.id !== "control-qa07b-media-promo");
        next.canvas.pages.home.blocks.find(b => b.label === title).text = longText;
        next.canvas.pages.home.blocks.push({
            id: "control-qa07b-media-image",
            type: "image",
            label: "QA07B media image",
            image: files.image.url,
            alt: "QA fixture image",
            width: 100,
            height: 120
        }, {
            id: "control-qa07b-media-promo",
            type: "hero",
            label: "QA07B media promo",
            media: files.promo.url,
            mediaKind: "gif",
            trigger: "click",
            width: 100,
            height: 180
        });
        const saved = await api("/admin/design-recovery", a.token, "PUT", {
            revision: current.revision,
            library: current.library,
            draft: {
                layout: next
            }
        });
        assert.equal(blockList(saved).find(b => b.label === title).text, longText);
        assert.equal(blockList(saved).find(b => b.id === "control-qa07b-media-image").image, files.image.url);
        assert.equal(blockList(saved).find(b => b.id === "control-qa07b-media-promo").media, files.promo.url);
        const second = await loginAgain(a);
        try {
            assert.deepEqual(await api("/admin/design-recovery", second.token), saved);
            await openCanvas(second.p);
            await second.p.locator(".bzVisualResumeTool").click();
            await status(second.p, "Saved draft loaded.");
            assert.ok(await second.p.locator(".bzVisualPage").getByText(title, {
                exact: true
            }).count());
            assert.equal(await second.p.locator(".bzVisualPage").getByText(longText, {
                exact: true
            }).count(), 1);
            await second.p.locator('img[src="' + files.image.url + '"]').first().waitFor();
            assert.deepEqual(await api("/admin/products", second.token), initialProducts);
            assert.equal((await api("/stores/" + a.slug, null)).products.length, 3);
            assert.deepEqual((await settings(a)).brand, initial.brand);
            return "Independent new browser verifies actual three-product inventory, PNG/GIF media persisted and served, long text and saved draft; published brand unchanged";
        } finally {
            await request("/auth/admin/logout", second.token, "POST").catch(() => {});
            await second.p.close();
        }
    });
    await runCase("X02", async () => {
        const saved = await recovery(a);
        for (const body of [{
                revision: saved.revision,
                library: [],
                draft: {
                    layout: null
                }
            }, {
                revision: saved.revision,
                library: null,
                draft: null
            }, {
                revision: "unknown",
                library: [],
                draft: null
            }]) {
            const r = await request("/admin/design-recovery", a.token, "PUT", body);
            assert.ok([400, 409].includes(r.status), "Invalid recovery accepted " + r.status);
        }
        for (const body of [{
                image: "data:image/png;base64,AAAA",
                name: "bad.png"
            }, {
                image: "data:image/svg+xml;base64,PHN2Zz4=",
                name: "bad.svg"
            }, {
                promo: "data:video/mp4;base64,AAAA",
                name: "bad.mp4"
            }]) {
            const r = await request("/admin/media", a.token, "POST", body);
            assert.equal(r.status, 400, "Malformed or unsupported media accepted");
        }
        const invalid = structuredClone(saved.draft?.layout || {
            canvas: {
                version: 1,
                pages: {
                    home: {
                        blocks: []
                    }
                }
            }
        });
        invalid.canvas.pages.home.blocks = [{
            id: "control-qa07b-invalid",
            type: "image",
            image: "javascript:alert(1)",
            label: "Invalid media"
        }, {
            id: "control-qa07b-rich",
            type: "text",
            label: "Unsafe content",
            text: "<!--buildzy-rich-v1--><p>Safe</p><script>alert(1)</script>"
        }];
        // The server normalizes invalid layout fields; test a separate tenant's draft, not the saved primary fixture.
        const isolated = await fixture("negative");
        await activate(isolated, "Momentum");
        const before = await recovery(isolated);
        const sanitized = await api("/admin/design-recovery", isolated.token, "PUT", {
            revision: before.revision,
            library: [],
            draft: {
                layout: invalid
            }
        });
        assert.equal(blockList(sanitized).find(b => b.id === "control-qa07b-invalid")?.image, "");
        assert.ok(!/<script/i.test(blockList(sanitized).find(b => b.id === "control-qa07b-rich")?.text || ""));
        assert.deepEqual(await recovery(a), saved);
        const files = await ensureMedia();
        assert.equal((await fetch(files.image.url)).status, 200);
        return "Malformed layout/library/revision and media API rejected; unsafe URL/script removed from isolated draft, valid media succeeds; primary draft unchanged";
    });
    await runCase("X04", async () => {
        const saved = await ensureIndependentDraft();
        assert.ok(saved.draft);
        const second = await loginAgain(a);
        try {
            const r = await request("/admin/design-recovery", second.token, "PUT", {
                revision: saved.revision - 1,
                library: saved.library,
                draft: {
                    layout: saved.draft.layout
                }
            });
            assert.equal(r.status, 409);
            assert.deepEqual(await recovery(a), saved);
            return "Independent authenticated session stale revision rejected 409; saved draft unchanged";
        } finally {
            await request("/auth/admin/logout", second.token, "POST").catch(() => {});
            await second.p.close();
        }
    });
    await runCase("C03", async () => {
        const saved = await ensureIndependentDraft();
        await p.reload();
        const route = async r => r.request().method() === "GET" ? r.fulfill({
            status: 503,
            json: {
                message: "QA controlled recovery read unavailable"
            }
        }) : r.continue();
        await p.route("**/api/admin/design-recovery", route);
        try {
            await openCanvas(p);
            await status(p, "QA controlled recovery read unavailable");
            assert.equal(await p.locator(".bzVisualResumeTool").isDisabled(), true);
            assert.deepEqual(await recovery(a), saved);
        } finally {
            await p.unroute("**/api/admin/design-recovery", route);
        }
        await exitCanvas(p);
        await openCanvas(p);
        await p.locator(".bzVisualResumeTool").click();
        await status(p, "Saved draft loaded.");
        assert.deepEqual(await recovery(a), saved);
        const empty = await fixture("empty");
        await activate(empty, "Momentum");
        await openCanvas(empty.p);
        assert.equal((await recovery(empty)).draft, null);
        assert.equal(await empty.p.locator(".bzVisualResumeTool").isDisabled(), true);
        assert.match(await empty.p.locator(".bzVisualResumeTool").getAttribute("title"), /No saved Canvas draft/);
        await exitCanvas(empty.p);
        return "Actual saved draft persists reload; controlled read 503 disables resume and shows error; reopen retry recovers same draft; fresh tenant empty state verified";
    });
    await runCase("T06", async () => {
        await tool(p, "products").click();
        await p.getByLabel("Lazy loading", {
            exact: true
        }).check();
        const batch = p.getByLabel("Products per load", {
            exact: true
        });
        await batch.fill("2");
        await batch.blur();
        assert.equal(await batch.inputValue(), "2");
        const cards = p.locator(".bzVisualPage .bzCanvasCardGrid .bzCanvasProduct");
        await p.waitForFunction(() => document.querySelectorAll(".bzVisualPage .bzCanvasCardGrid .bzCanvasProduct").length === 2);
        assert.equal(await cards.count(), 2);
        await p.locator(".bzVisualPage .bzCanvasCardGrid").getByRole("button", {
            name: "Load more products",
            exact: true
        }).click();
        await p.waitForFunction(() => document.querySelectorAll(".bzVisualPage .bzCanvasCardGrid .bzCanvasProduct").length === 3);
        assert.equal(await cards.count(), 3);
        for (const name of productNames) assert.ok(await cards.filter({
            hasText: name
        }).count() > 0, "Expected catalog product " + name);
        await saveDraft(p);
        const saved = await recovery(a);
        assert.ok(blockList(saved).some(b => b.type === "products" && b.productsPaging?.lazy === true && b.productsPaging?.batch === 2));
        assert.deepEqual(await api("/admin/products", a.token), initialProducts);
        return "Real three-product catalog renders two first, Load more renders third, all names verified; lazy batch=2 persisted, stock unchanged";
    });
    await runCase("X05", async () => {
        await tool(p, "text").click();
        const saved = await recovery(a);
        let fault = "503";
        const route = async r => {
            if (r.request().method() !== "PUT") return r.continue();
            if (fault === "offline") return r.abort("failed");
            if (fault === "timeout") return r.abort("timedout");
            return r.fulfill({
                status: Number(fault),
                json: {
                    message: "Controlled draft save fault " + fault
                }
            });
        };
        await p.route("**/api/admin/design-recovery", route);
        try {
            for (const x of ["503", "429", "409", "offline", "timeout"]) {
                fault = x;
                await p.locator(".bzVisualSaveTool").click();
                await p.locator(".bzVisualStatus").waitFor();
                await p.waitForFunction(() => !document.querySelector(".bzVisualSaveTool")?.disabled);
                assert.deepEqual(await recovery(a), saved);
            }
        } finally {
            await p.unroute("**/api/admin/design-recovery", route);
        }
        await saveDraft(p);
        assert.ok((await recovery(a)).revision > saved.revision);
        return "Controlled save 503/429/409/offline/timeout; no persisted change; actual retry succeeds";
    });

    await runCase("T03", async () => {
        await tool(p, "text").click();
        const selected = p.locator(".bzVisualPage .bzVisualBlock[data-selected=true]");
        const controlId = await selected.getAttribute("data-control-id");
        assert.ok(controlId);
        await selected.locator(".bzCanvasInlineBlockText").click();
        const dialog = p.getByRole("dialog", {
            name: "Edit text on canvas"
        });
        await dialog.waitFor();
        await dialog.getByLabel("Text to edit", {
            exact: true
        }).selectOption("label");
        await dialog.getByLabel("Title", {
            exact: true
        }).fill("QA07B inline title");
        await dialog.getByRole("button", {
            name: "Apply text",
            exact: true
        }).click();
        await selected.getByText("QA07B inline title", {
            exact: true
        }).waitFor();
        const inspector = p.locator("#bz-visual-properties");
        const rich = inspector.getByRole("textbox", {
            name: "Section text",
            exact: true
        });
        await rich.fill("QA07B rich formatting");
        await rich.press("ControlOrMeta+a");
        await inspector.getByRole("button", {
            name: "B",
            exact: true
        }).click();
        await saveDraft(p);
        const b = blockList(await recovery(a)).find(x => x.id === controlId);
        assert.equal(b?.label, "QA07B inline title");
        assert.match(b?.text || "", /QA07B rich formatting/);
        assert.match(b.text, /<(?:b|strong)(?:\s|>)/i);
        assert.equal(await selected.locator("b,strong").filter({
            hasText: "QA07B rich formatting"
        }).count() > 0, true);
        return "Inline canvas text dialog and WYSIWYG bold formatting verified in rendered block and actual persisted draft";
    });
    await runCase("T04", async () => {
        const inspector = p.locator("#bz-visual-properties");
        await p.locator("#bz-visual-toolbox").getByRole("button", {
            name: "Product card",
            exact: true
        }).click();
        await inspector.getByLabel("Style applies to", {
            exact: true
        }).selectOption("default");
        await inspector.getByLabel("Shape", {
            exact: true
        }).selectOption("square");
        await inspector.getByLabel("Hover effect", {
            exact: true
        }).selectOption("flip");
        await inspector.getByLabel("Show product name on front", {
            exact: true
        }).check();
        await inspector.getByLabel("Back layout", {
            exact: true
        }).selectOption("stack");
        await inspector.getByLabel("Show product name on back", {
            exact: true
        }).check();
        await inspector.getByLabel("Card action", {
            exact: true
        }).selectOption("add");
        await inspector.getByLabel("Add button format", {
            exact: true
        }).selectOption("text");
        await inspector.getByLabel("Add button text", {
            exact: true
        }).fill("QA07 Add");
        await inspector.getByLabel("Show card action on", {
            exact: true
        }).selectOption("back");
        await inspector.getByLabel("Share button placement", {
            exact: true
        }).selectOption("inside");
        const share = inspector.locator(".bzVisualGlyphs").getByRole("button", {
            name: "WhatsApp",
            exact: true
        });
        if (await share.getAttribute("aria-pressed") !== "true") await share.click();
        const pair = p.locator(".bzVisualCards");
        const front = pair.locator('.bzCanvasProduct[data-back="false"]'),
            back = pair.locator('.bzCanvasProduct[data-back="true"]');
        await front.waitFor();
        await back.waitFor();
        assert.equal(await front.getAttribute("data-shape"), "square");
        assert.equal(await back.locator(".bzCanvasCardBack").getAttribute("data-layout"), "stack");
        const variants = back.locator(".bzCanvasCardVariant select");
        await variants.waitFor();
        const option = await variants.locator("option").evaluateAll(es => es.find(e => e.value && !e.disabled)?.value);
        assert.ok(option);
        await variants.selectOption(option);
        assert.equal(await back.getByRole("button", {
            name: "QA07 Add",
            exact: true
        }).isEnabled(), true);
        assert.ok(await back.getByRole("button", {
            name: "Share",
            exact: true
        }).isVisible());
        await saveDraft(p);
        const card = (await recovery(a)).draft.layout.canvas.card;
        assert.equal(card.shape, "square");
        assert.equal(card.hover, "flip");
        assert.equal(card.backLayout, "stack");
        assert.equal(card.actionSide, "back");
        assert.ok(card.share.includes("whatsapp"));
        assert.equal(card.addLabel, "QA07 Add");
        assert.deepEqual(await api("/admin/products", a.token), initialProducts);
        return "Product card editor front/back, flip setting, selectable variant, action state, share destination and persisted customization; no inventory mutation";
    });
    let videoBuffer;
    async function makeVideo() {
        if (videoBuffer) return videoBuffer;
        const data = await p.evaluate(async () => {
            const c = document.createElement("canvas");
            c.width = 32;
            c.height = 32;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#248965";
            ctx.fillRect(0, 0, 32, 32);
            const stream = c.captureStream(12),
                parts = [];
            const recorder = new MediaRecorder(stream, {
                mimeType: "video/webm"
            });
            const done = new Promise((resolve, reject) => {
                recorder.ondataavailable = e => parts.push(e.data);
                recorder.onerror = reject;
                recorder.onstop = async () => {
                    try {
                        const bytes = new Uint8Array(await new Blob(parts, {
                            type: "video/webm"
                        }).arrayBuffer());
                        resolve(Array.from(bytes));
                    } catch (e) {
                        reject(e);
                    }
                }
            });
            recorder.start();
            await new Promise(r => setTimeout(r, 450));
            ctx.fillStyle = "#e4a038";
            ctx.fillRect(0, 0, 32, 32);
            await new Promise(r => setTimeout(r, 300));
            recorder.stop();
            const bytes = await done;
            stream.getTracks().forEach(t => t.stop());
            return bytes;
        });
        videoBuffer = Buffer.from(data);
        assert.ok(videoBuffer.length > 100);
        return videoBuffer;
    }
    await runCase("T05", async () => {
        const pic = Buffer.from(png.split(",")[1], "base64");
        await tool(p, "image").click();
        const selected = p.locator(".bzVisualPage .bzVisualBlock[data-selected=true]");
        const imageId = await selected.getAttribute("data-control-id");
        const inspector = p.locator("#bz-visual-properties");
        const imageWait = response(p, "/admin/media");
        await inspector.getByLabel("Upload Section image", {
            exact: true
        }).setInputFiles({
            name: "qa07b-ui.png",
            mimeType: "image/png",
            buffer: pic
        });
        const im = await imageWait;
        assert.equal(im.status(), 200);
        const img = (await im.json()).url;
        await selected.locator("img").waitFor();
        assert.equal(await selected.locator("img").getAttribute("src"), img);
        await tool(p, "hero").click();
        const hero = p.locator(".bzVisualPage .bzVisualBlock[data-selected=true]");
        const heroId = await hero.getAttribute("data-control-id");
        await inspector.getByRole("button", {
            name: "Interaction",
            exact: true
        }).click();
        await inspector.getByLabel("Reveal", {
            exact: true
        }).selectOption("video");
        const upload = inspector.getByLabel("Upload video", {
            exact: true
        });
        await upload.setInputFiles({
            name: "invalid.txt",
            mimeType: "text/plain",
            buffer: Buffer.from("invalid")
        });
        await status(p, "Choose an MP4 or WebM up to 15 MB.");
        await upload.setInputFiles({
            name: "oversize.webm",
            mimeType: "video/webm",
            buffer: Buffer.alloc(15 * 1024 * 1024 + 1)
        });
        await status(p, "Choose an MP4 or WebM up to 15 MB.");
        const bytes = await makeVideo();
        const vwait = response(p, "/admin/media");
        await upload.setInputFiles({
            name: "qa07b-ui.webm",
            mimeType: "video/webm",
            buffer: bytes
        });
        const vr = await vwait;
        assert.equal(vr.status(), 200);
        const video = (await vr.json()).url;
        await status(p, "Promo uploaded.");
        assert.equal(await inspector.getByLabel("Promo media HTTPS URL", {
            exact: true
        }).inputValue(), video);
        const served = await fetch(video);
        assert.equal(served.status, 200);
        assert.match(served.headers.get("content-type") || "", /video\/webm/);
        assert.deepEqual(Buffer.from(await served.arrayBuffer()), bytes);
        await saveDraft(p);
        const blocks = blockList(await recovery(a));
        assert.equal(blocks.find(b => b.id === imageId)?.image, img);
        assert.equal(blocks.find(b => b.id === heroId)?.media, video);
        assert.deepEqual(await api("/admin/products", a.token), initialProducts);
        return "Actual UI PNG and browser-generated WebM upload; invalid extension and 15 MiB+1 rejected; served video byte equality and saved image/video references verified";
    });
    // Publish and restore are permitted only on a new, isolated synthetic QA tenant.
    let publisherFixture, publishedTitle = "QA07B published layout A",
        secondTitle = "QA07B published layout B",
        publishedInventory, publishedOrders;
    async function publishFixture() {
        if (publisherFixture) return publisherFixture;
        const f = await fixture("publish");
        await activate(f, "Momentum");
        assert.ok(f.slug.startsWith("qa07b-ci-" + run + "-publish"));
        assert.equal((await settings(f)).brand.slug, f.slug);
        await api("/admin/products", f.token, "POST", {
            name: "QA07B publish stock",
            description: "Synthetic design restoration fixture",
            category: "Tea",
            price: 200,
            stock: 9,
            weightKg: 0.1,
            shippingCharge: 0,
            promoKind: "None",
            promoValue: 0,
            promoLabel: "",
            imageUrl: "",
            published: true
        });
        publishedInventory = await api("/admin/products", f.token);
        publishedOrders = await api("/admin/orders", f.token);
        await f.p.route("**/api/admin/brand", async r => {
            if (r.request().method() === "GET") return r.continue();
            let payload;
            try {
                payload = r.request().postDataJSON();
            } catch {}
            if (payload?.slug !== f.slug || !payload?.homepage?.layout) {
                blockedWrites++;
                return r.abort();
            }
            return r.continue();
        });
        publisherFixture = f;
        return f;
    }
    const publicLayout = async (f, {
        requirePublished = false
    } = {}) => {
        const data = await api("/stores/" + encodeURIComponent(f.slug), null);
        assert.equal(data?.brand?.slug, f.slug, "Public response must belong to isolated fixture");
        const raw = data.brand.homepage?.layout;
        if (raw == null || raw === "") {
            assert.ok(!requirePublished, "Published storefront must expose its layout");
            return {};
        }
        assert.equal(typeof raw, "string", "Published layout should be serialized JSON");
        return JSON.parse(raw);
    };
    const hasTitle = (layout, name) => layout?.canvas?.pages?.home?.blocks?.some(b => b.label === name);
    async function verifyPublic(f, name, absent) {
        assert.ok(hasTitle(await publicLayout(f, {
            requirePublished: true
        }), name), "Public API layout lacks " + name);
        const shop = await browser.newPage({
            viewport: {
                width: 1280,
                height: 900
            }
        });
        try {
            await shop.goto(base + "/?store=" + encodeURIComponent(f.slug));
            await shop.getByText(name, {
                exact: true
            }).first().waitFor({
                timeout: 45000
            });
            if (absent) assert.equal(await shop.getByText(absent, {
                exact: true
            }).count(), 0);
            return true;
        } finally {
            await shop.close();
        }
    }
    async function doPublish(f) {
        const q = f.p;
        const confirm = q.waitForEvent("dialog");
        const wait = response(q, "/admin/brand", "PUT");
        const clicked = q.locator(".bzVisualPublishTool").click();
        const d = await confirm;
        assert.match(d.message(), /Publish this Canvas design/);
        await d.accept();
        await clicked;
        assert.equal((await wait).status(), 200);
        await status(q, "Store design published.");
    }
    async function addPublishedTitle(f, name) {
        const q = f.p;
        await openCanvas(q);
        await tool(q, "text").click();
        await q.locator("#bz-visual-properties").getByLabel("Title", {
            exact: true
        }).fill(name);
    }
    await runCase("T09", async () => {
        const f = await publishFixture();
        await addPublishedTitle(f, publishedTitle);
        assert.ok(!hasTitle(await publicLayout(f), publishedTitle));
        await doPublish(f);
        await verifyPublic(f, publishedTitle);
        assert.deepEqual(await api("/admin/products", f.token), publishedInventory);
        assert.deepEqual(await api("/admin/orders", f.token), publishedOrders);
        return "Confirmed actual Canvas publish on isolated QA store; published API and independent storefront render agree; stock/orders unchanged";
    });
    await runCase("T10", async () => {
        const f = await publishFixture();
        if (!hasTitle(await publicLayout(f), publishedTitle)) {
            await f.p.reload();
            await addPublishedTitle(f, publishedTitle);
            await doPublish(f);
        }
        await f.p.reload();
        await openCanvas(f.p);
        const old = f.p.locator(".bzVisualPage .bzVisualBlock").filter({
            hasText: publishedTitle
        }).first();
        await old.click({
            position: {
                x: 12,
                y: 12
            }
        });
        await f.p.locator("#bz-visual-properties").getByLabel("Title", {
            exact: true
        }).fill(secondTitle);
        await doPublish(f);
        await verifyPublic(f, secondTitle, publishedTitle);
        const current = await recovery(f);
        const snapshot = current.versions.find(v => hasTitle(v.layout, publishedTitle) && !hasTitle(v.layout, secondTitle));
        assert.ok(snapshot, "Server previous published layout snapshot missing");
        // Load the exact server-recorded historical snapshot into a saved draft; publish through Canvas.
        const restored = await api("/admin/design-recovery", f.token, "PUT", {
            revision: current.revision,
            library: current.library,
            draft: {
                layout: snapshot.layout
            }
        });
        assert.ok(hasTitle(restored.draft.layout, publishedTitle));
        assert.ok(hasTitle(await publicLayout(f), secondTitle), "Restore draft unexpectedly published");
        await f.p.reload();
        await openCanvas(f.p);
        await f.p.locator(".bzVisualResumeTool").click();
        await status(f.p, "Saved draft loaded.");
        await doPublish(f);
        await verifyPublic(f, publishedTitle, secondTitle);
        assert.deepEqual(await api("/admin/products", f.token), publishedInventory);
        assert.deepEqual(await api("/admin/orders", f.token), publishedOrders);
        return "Actual second publish archived original design; server snapshot restored into draft, resumed and republished via Canvas; independent storefront and exact stock/orders verified";
    });
    await runCase("X03", async () => {
        const f = await fixture("boundary");
        await activate(f, "Momentum");
        let current = await recovery(f);
        for (const n of [0, 1, 17, 18, 19]) {
            const blocks = Array.from({
                length: n
            }, (_, i) => ({
                id: "control-boundary-" + i,
                type: "text",
                label: "Boundary " + i,
                width: i === 0 ? 19 : 101,
                height: i === 0 ? 23 : 761
            }));
            current = await api("/admin/design-recovery", f.token, "PUT", {
                revision: current.revision,
                library: [],
                draft: {
                    layout: {
                        canvas: {
                            version: 1,
                            pages: {
                                home: {
                                    layout: "flow",
                                    blocks
                                }
                            }
                        }
                    }
                }
            });
            assert.equal(blockList(current).length, Math.min(n, 18));
            if (n) {
                assert.equal(blockList(current)[0].width, 20);
                assert.equal(blockList(current)[0].height, 24);
                if (n > 1) {
                    assert.equal(blockList(current)[1].width, 100);
                    assert.equal(blockList(current)[1].height, 760);
                }
            }
        }
        for (const n of [47, 48, 49]) {
            const pages = {};
            let remaining = n;
            for (const key of ["home", "product", "bag", "checkout"]) {
                const count = Math.min(18, remaining);
                remaining -= count;
                pages[key] = {
                    layout: "flow",
                    blocks: Array.from({
                        length: count
                    }, (_, i) => ({
                        id: "control-" + key + "-" + i,
                        type: "text",
                        label: "Boundary " + i
                    }))
                };
            }
            current = await api("/admin/design-recovery", f.token, "PUT", {
                revision: current.revision,
                library: [],
                draft: {
                    layout: {
                        canvas: {
                            version: 1,
                            pages
                        }
                    }
                }
            });
            assert.equal(Object.values(current.draft.layout.canvas.pages).reduce((n, p) => n + p.blocks.length, 0), Math.min(n, 48));
        }
        // Use a valid GIF with a standards-compliant comment extension to exercise exact byte bounds.
        const gifBytes = Buffer.from(gif.split(",")[1], "base64");

        function gifAtSize(size) {
            const extra = size - gifBytes.length;
            assert.ok(extra > 3);
            const parts = [gifBytes.subarray(0, -1), Buffer.from([0x21, 0xfe])];
            let remain = extra - 3;
            while (remain) {
                const n = Math.min(255, remain - 1);
                assert.ok(n > 0);
                if (remain - n - 1 === 1) {
                    parts.push(Buffer.from([n - 1]), Buffer.alloc(n - 1, 65));
                    remain -= n;
                } else {
                    parts.push(Buffer.from([n]), Buffer.alloc(n, 65));
                    remain -= n + 1;
                }
            }
            parts.push(Buffer.from([0, 0x3b]));
            const result = Buffer.concat(parts);
            assert.equal(result.length, size);
            return result;
        }
        for (const n of [1048575, 1048576, 1048577]) {
            const bytes = gifAtSize(n);
            const r = await request("/admin/media", f.token, "POST", {
                promo: "data:image/gif;base64," + bytes.toString("base64"),
                name: "qa07b-bound-" + n + ".gif"
            });
            assert.equal(r.status, n <= 1048576 ? 200 : 400, "GIF boundary " + n);
            if (r.ok) {
                const saved = await r.json();
                assert.equal((await (await fetch(saved.url)).arrayBuffer()).byteLength, n);
            }
        }
        // Extend the real browser-recorded WebM with an EBML Void element; exact sizes
        // keep valid media headers and do not fake a successful content-type check.
        const max = 15 * 1024 * 1024,
            originalVideo = await makeVideo();

        function webmAtSize(n) {
            const padding = n - originalVideo.length - 5;
            assert.ok(padding > 0 && padding < 0x0fffffff);
            const header = Buffer.alloc(5);
            header[0] = 0xec;
            header.writeUInt32BE(0x10000000 + padding, 1);
            const bytes = Buffer.concat([originalVideo, header, Buffer.alloc(padding)]);
            assert.equal(bytes.length, n);
            return bytes;
        }
        for (const n of [max - 1, max, max + 1]) {
            const bytes = webmAtSize(n);
            const r = await fetch(base + "/api/admin/media?name=qa07b-bound-" + n + ".webm", {
                method: "POST",
                headers: {
                    Origin: base,
                    "X-NW-Request": "portal",
                    Authorization: "Bearer " + f.token,
                    "Content-Type": "video/webm"
                },
                body: bytes,
                signal: AbortSignal.timeout(90000)
            });
            assert.equal(r.status, n <= max ? 200 : 413, "Video boundary " + n + " " + (r.ok ? "" : (await r.text()).slice(0, 150)));
            if (r.ok) {
                const saved = await r.json(),
                    head = await fetch(saved.url, {
                        method: "HEAD"
                    });
                assert.equal(head.status, 200);
                assert.equal(Number(head.headers.get("content-length")), n);
                const range = await fetch(saved.url, {
                    headers: {
                        Range: "bytes=0-63"
                    }
                });
                assert.equal(range.status, 206);
                assert.deepEqual(Buffer.from(await range.arrayBuffer()), bytes.subarray(0, 64));
            }
        }
        await openCanvas(f.p);
        await f.p.locator(".bzVisualResumeTool").click();
        await status(f.p, "Saved draft loaded.");
        for (const width of [320, 768, 1920]) {
            await f.p.setViewportSize({
                width,
                height: 900
            });
            assert.ok(await f.p.locator(".bzVisualExitTool").isVisible());
            assert.ok(await f.p.locator(".bzVisualPage").isVisible());
        }
        await exitCanvas(f.p);
        await f.p.setViewportSize({
            width: 1280,
            height: 900
        });
        return "Actual section bounds 0/1/17/18/19 and global 47/48/49; dimension clamping, valid GIF 1 MiB and WebM 15 MiB limit−1/limit/limit+1 with stored byte length and range checks, viewport 320/768/1920";
    });
    await runCase("X06", async () => {
        const root = await mkdtemp(join(tmpdir(), "buildzy-qa07b-zoom-")),
            ext = join(root, "ext");
        let ctx, token;
        const errors = [];
        try {
            await mkdir(ext);
            await writeFile(join(ext, "manifest.json"), JSON.stringify({
                manifest_version: 3,
                name: "Buildzy Canvas local QA zoom",
                version: "1.0.0",
                permissions: ["tabs"],
                background: {
                    service_worker: "worker.js"
                }
            }));
            await writeFile(join(ext, "worker.js"), "chrome.runtime.onInstalled.addListener(()=>{});");
            ctx = await chromium.launchPersistentContext(join(root, "profile"), {
                channel: "chromium",
                headless: true,
                args: ["--no-sandbox", "--disable-extensions-except=" + ext, "--load-extension=" + ext],
                viewport: {
                    width: 1280,
                    height: 900
                }
            });
            const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", {
                    timeout: 20000
                }),
                q = ctx.pages()[0] || await ctx.newPage();
            q.on("pageerror", e => errors.push(e.message));
            await q.route("**/api/admin/brand", r => r.request().method() === "GET" ? r.continue() : r.abort());
            await q.route("**/api/admin/subscription-payments", r => r.request().method() === "GET" ? r.continue() : r.abort());
            await q.goto(base + "/admin.html");
            await q.locator('input[name="email"]').fill(a.email);
            await q.locator('input[name="password"]').fill(a.password);
            const login = response(q, "/auth/admin/login");
            await q.getByRole("button", {
                name: "Sign in",
                exact: true
            }).click();
            const rr = await login;
            assert.equal(rr.status(), 200);
            token = (await rr.json()).token;
            await openCanvas(q);
            const dpr = await q.evaluate(() => devicePixelRatio);
            const setZoom = async value => sw.evaluate(async ({
                origin,
                value
            }) => {
                const tabs = await chrome.tabs.query({});
                const tab = tabs.find(t => t.url?.startsWith(origin));
                if (!tab) throw Error("QA tab unavailable");
                await chrome.tabs.setZoom(tab.id, value);
                return chrome.tabs.getZoom(tab.id);
            }, {
                origin: base,
                value
            });
            const testLayout = async (label) => {
                const metrics = await q.evaluate(() => ({
                    w: document.documentElement.clientWidth,
                    s: document.documentElement.scrollWidth,
                    overflow: [...document.querySelectorAll(".bzVisualToolbarRow button")].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 2).map(e => e.textContent)
                }));
                assert.ok(metrics.s <= metrics.w + 2 && !metrics.overflow.length, label + " " + JSON.stringify(metrics));
                for (const cls of [".bzVisualExitTool", ".bzVisualSaveTool", ".bzVisualResumeTool", ".bzVisualPublishTool", ".bzVisualPreviewTool"]) assert.ok(await q.locator(cls).isVisible(), label + " missing " + cls);
            };
            for (const populated of [false, true]) {
                if (populated) {
                    await q.locator(".bzVisualResumeTool").click();
                    await status(q, "Saved draft loaded.");
                }
                for (const zoom of [1, 2]) {
                    assert.equal(await setZoom(zoom), zoom);
                    await q.waitForFunction(({
                        dpr,
                        zoom
                    }) => Math.abs(devicePixelRatio - dpr * zoom) < 0.05, {
                        dpr,
                        zoom
                    });
                    for (const width of [320, 390, 768, 1280, 1920]) {
                        await q.setViewportSize({
                            width: width * zoom,
                            height: 900
                        });
                        for (const t of themes) {
                            await q.evaluate(t => {
                                document.documentElement.dataset.storeTheme = t.id;
                                for (const [k, v] of Object.entries(t.vars)) document.documentElement.style.setProperty("--" + k, v);
                            }, t);
                            await testLayout((populated ? "populated" : "empty") + " " + width + " native " + zoom + " " + t.id);
                        }
                        await q.locator(".bzVisualExitTool").focus();
                        await q.keyboard.press("Tab");
                        assert.ok(await q.evaluate(() => document.activeElement !== document.body));
                    }
                }
            }
            await setZoom(1);
            await q.setViewportSize({
                width: 390,
                height: 844
            });
            const cdp = await q.context().newCDPSession(q);
            try {
                await cdp.send("Emulation.setTouchEmulationEnabled", {
                    enabled: true,
                    maxTouchPoints: 1
                });
                const mobile = studio(q).getByRole("button", {
                    name: "Mobile",
                    exact: true
                });
                await mobile.scrollIntoViewIfNeeded();
                const b = await mobile.boundingBox();
                assert.ok(b);
                const x = b.x + b.width / 2,
                    y = b.y + b.height / 2;
                await cdp.send("Input.dispatchTouchEvent", {
                    type: "touchStart",
                    touchPoints: [{
                        x,
                        y
                    }]
                });
                await cdp.send("Input.dispatchTouchEvent", {
                    type: "touchEnd",
                    touchPoints: []
                });
                await q.waitForFunction(() => document.querySelector(".bzVisualStage")?.dataset.device === "mobile");
            } finally {
                await cdp.detach();
            }
            assert.deepEqual(errors, []);
            return "Actual native Chromium zoom 100/200%, five effective viewport widths, all 25 themes, empty/populated Canvas, keyboard and touch controls; no page overflow or console errors";
        } finally {
            if (token) await request("/auth/admin/logout", token, "POST").catch(() => {});
            await ctx?.close();
            await rm(root, {
                recursive: true,
                force: true
            });
        }
    });
    assert.deepEqual((await settings(a)).brand, initial.brand);
    {
        let a = ["C01", "C02", "C03", "T01", "T02", "X01", "X02", "X03", "X04", "X05", "X06"],
            e = (...a) => {
                for (let e of a) {
                    let t = results.find(a => a.id === "ADM-R004-" + e);
                    assert.equal(t?.status, "Passed", "Required Canvas evidence: " + e)
                }
            },
            t = async (a, e) => {
                if(!["C01","C02","X02"].includes(a))return;try {
                    report("E2E-R014-" + a, "Passed", await e())
                } catch (t) {
                    report("E2E-R014-" + a, "Failed", String(t.stack || t.message))
                }
            }, i = {
                C01: ["C01", "Four viewport widths, 25 theme token sets, named recovery controls and keyboard focus"],
                C02: ["C02", "Recovery read/write permissions, revoked staff, independent tenants and query isolation"],
                C03: ["C03", "Saved draft reload, controlled recovery GET 503, successful retry and empty-state resume disabled"],
                T02: ["T10", "Restored published storefront verified independently; exact product inventory and order records unchanged"],
                X02: ["X02", "Malformed recovery revision, layout and media rejected; unsafe content sanitized and valid media works"],
                X03: ["X03", "Section and global count boundaries, dimensions, viewport and GIF/WebM size limit adjacent values"]
            };
        for (let [o, [r, l]] of Object.entries(i)) await t(o, async () => (e(r), "Same-run shared evidence ADM-R004-" + r + ": " + l));
        let s, d, n, u = async (a, e) => {
            await tool(a, "text").click(), await a.locator("#bz-visual-properties").getByLabel("Title", {
                exact: !0
            }).fill(e)
        }, w = async a => {
            assert.deepEqual(await api("/admin/products", a.token), publishedInventory), assert.deepEqual(await api("/admin/orders", a.token), publishedOrders)
        }, c = async () => {
            e("T09", "T10");
            let a = await publishFixture();
            return assert.equal(base, "https://storeengine-qa-web.pages.dev"), assert.equal(a.slug, "qa07b-ci-" + run + "-publish"), assert.equal((await settings(a)).brand.slug, a.slug), a
        };
        for (let y of (await t("T01", async () => {
                let a = s = await c(),
                    e = a.p,
                    t = await publicLayout(a, {
                        requirePublished: !0
                    });
                assert.ok(hasTitle(t, publishedTitle)), n = publishedTitle, d = structuredClone(t), await e.reload(), await openCanvas(e);
                let i = "QA07D saved recovery " + run;
                await u(e, i), await saveDraft(e);
                let o = await recovery(a);
                assert.ok(hasTitle(o.draft.layout, i)), assert.deepEqual(await publicLayout(a), t);
                let r = "QA07D interrupted unsaved " + run;
                await u(e, r), assert.ok(await e.locator(".bzVisualPage").getByText(r, {
                    exact: !0
                }).count()), await e.reload(), await openCanvas(e), assert.deepEqual(await recovery(a), o), await e.locator(".bzVisualResumeTool").click(), await status(e, "Saved draft loaded."), assert.ok(await e.locator(".bzVisualPage").getByText(i, {
                    exact: !0
                }).count()), assert.equal(await e.locator(".bzVisualPage").getByText(r, {
                    exact: !0
                }).count(), 0), await doPublish(a), await verifyPublic(a, i, r);
                let l = await recovery(a),
                    y = l.versions.find(a => hasTitle(a.layout, n) && !hasTitle(a.layout, i));
                assert.ok(y, "Previous published snapshot missing");
                let $ = await api("/admin/design-recovery", a.token, "PUT", {
                    revision: l.revision,
                    library: l.library,
                    draft: {
                        layout: y.layout
                    }
                });
                return assert.ok(hasTitle($.draft.layout, n)), assert.ok(hasTitle(await publicLayout(a), i)), await e.reload(), await openCanvas(e), await e.locator(".bzVisualResumeTool").click(), await status(e, "Saved draft loaded."), await doPublish(a), await verifyPublic(a, n, i), await w(a), "Actual saved draft, hard reload of unsaved edit, resume, publish, previous snapshot restore and republish; storefront and commerce verified"
            }), await t("X01", async () => {
                assert.equal(results.find(a => "E2E-R014-T01" === a.id)?.status, "Passed", "T01 prerequisite"), e("X01");
                let a = s,
                    t = await recovery(a),
                    i = await publicLayout(a);
                assert.ok(hasTitle(i, n));
                let o = await loginAgain(a);
                try {
                    assert.deepEqual(await recovery(o), t), await openCanvas(o.p), await o.p.locator(".bzVisualPage").getByText(n, {
                        exact: !0
                    }).first().waitFor(), await verifyPublic(a, n), await w(a)
                } finally {
                    await request("/auth/admin/logout", o.token, "POST").catch(() => {}), await o.p.close()
                }
                return "Independent authenticated browser reloads restored design; persisted recovery, public layout and commerce match"
            }), await t("X04", async () => {
                e("X04");
                let a = await c(),
                    t = a.p,
                    i = await loginAgain(a),
                    o = await recovery(a),
                    r = await publicLayout(a);
                try {
                    let l = structuredClone(o.draft?.layout || r),
                        s = l.canvas.pages.home.blocks.find(a => "text" === a.type);
                    assert.ok(s, "Recovery fixture needs a text block"), s.label = "QA07D session B " + run;
                    let d = await api("/admin/design-recovery", i.token, "PUT", {
                        revision: o.revision,
                        library: o.library,
                        draft: {
                            layout: l
                        }
                    });
                    assert.ok(d.revision > o.revision);
                    for (let n = 0; n < 2; n++) {
                        let u = await request("/admin/design-recovery", a.token, "PUT", {
                            revision: o.revision,
                            library: o.library,
                            draft: {
                                layout: o.draft?.layout || r
                            }
                        });
                        assert.equal(u.status, 409), assert.deepEqual(await recovery(a), d)
                    }
                    assert.deepEqual(await recovery(i), d), assert.deepEqual(await publicLayout(a), r), await t.reload(), await openCanvas(t), await t.locator(".bzVisualResumeTool").click(), await status(t, "Saved draft loaded."), await t.locator(".bzVisualPage").getByText(s.label, {
                        exact: !0
                    }).first().waitFor(), await w(a)
                } finally {
                    await request("/auth/admin/logout", i.token, "POST").catch(() => {}), await i.p.close()
                }
                return "Real session B save, two stale session A attempts rejected 409, reload converges and public design/commerce unchanged"
            }),             
await t("X05", async () => {
  e("X05");

  const fixture = await c();
  const page = fixture.p;

  await page.reload();
  await openCanvas(page);

  const originalLive = await publicLayout(fixture);
  const originalRecovery = await recovery(fixture);

  const title = "QA07D publish retry " + run;

  await u(page, title);
  await saveDraft(page);

  const savedRecovery = await recovery(fixture);

  assert.ok(
    savedRecovery.revision > originalRecovery.revision
  );

  assert.ok(
    hasTitle(savedRecovery.draft.layout, title),
    "Recovery draft was not saved"
  );

  assert.ok(
    !hasTitle(originalLive, title),
    "Draft must not already be published"
  );

  // Open the saved draft in an independent session.
  async function openRecoverySession() {
    const session = await loginAgain(fixture);

    try {
      await session.p.route(
        "**/api/admin/subscription-payments",
        route => {
          if (route.request().method() !== "GET") {
            paid++;
            return route.abort();
          }

          return route.continue();
        }
      );

      assert.equal(
        (await settings(session)).brand.slug,
        fixture.slug
      );

      assert.deepEqual(
        await recovery(session),
        savedRecovery
      );

      await openCanvas(session.p);

      const resumeButton = session.p.locator(
        ".bzVisualResumeTool"
      );

      const draftTitle = session.p.locator(".bzVisualPage")
        .getByText(title, { exact: true })
        .first();

      // Wait for either an already loaded draft
      // or an enabled Resume button.
      await session.p.waitForFunction(
        expectedTitle => {
          const resume = document.querySelector(
            ".bzVisualResumeTool"
          );

          const titleVisible = Array.from(
            document.querySelectorAll(".bzVisualPage *")
          ).some(element =>
            element.textContent.trim() === expectedTitle &&
            element.getClientRects().length > 0
          );

          return titleVisible ||
            Boolean(resume && !resume.disabled);
        },
        title,
        { timeout: 30000 }
      );

      if (!(await draftTitle.isVisible())) {
        await resumeButton.click();

        await status(
          session.p,
          "Saved draft loaded."
        );
      }

      await draftTitle.waitFor({
        state: "visible"
      });

      await session.p.waitForFunction(() => {
        const publish = document.querySelector(
          ".bzVisualPublishTool"
        );

        return publish && !publish.disabled;
      });

      assert.deepEqual(
        await publicLayout(fixture),
        originalLive
      );

      return session;

    } catch (error) {
      const diagnostic = await session.p.evaluate(() => ({
        resumeReason: document.querySelector(
          ".bzVisualResumeTool"
        )?.title,

        resumeDisabled: document.querySelector(
          ".bzVisualResumeTool"
        )?.disabled,

        publishDisabled: document.querySelector(
          ".bzVisualPublishTool"
        )?.disabled,

        status: document.querySelector(
          ".bzVisualStatus"
        )?.textContent
      })).catch(() => null);

      await closeRecoverySession(session);

      throw new Error(
        error.message +
        "; Recovery diagnostics: " +
        JSON.stringify(diagnostic)
      );
    }
  }

  async function closeRecoverySession(session) {
    if (!session) return;

    await request(
      "/auth/admin/logout",
      session.token,
      "POST"
    ).catch(() => {});

    await session.p.close();
  }

  // Verify each fault using a separate browser session.
  const faults = [
    "503",
    "429",
    "409",
    "offline",
    "timeout"
  ];

  for (const fault of faults) {
    let session;

    console.log(
      "QA07D X05 preparing fault: " + fault
    );

    try {
      session = await openRecoverySession();

      const faultPage = session.p;

      let interceptedRequests = 0;
      let invalidPayload = false;

      const faultRoute = async route => {
        const req = route.request();

        if (req.method() !== "PUT") {
          return route.continue();
        }

        const payload = req.postDataJSON();

        interceptedRequests++;

        // Protect unrelated stores.
        if (payload?.slug !== fixture.slug) {
          invalidPayload = true;
          return route.abort();
        }

        if (fault === "offline") {
          return route.abort("failed");
        }

        if (fault === "timeout") {
          return route.abort("timedout");
        }

        return route.fulfill({
          status: Number(fault),
          json: {
            message: "QA07D controlled publish " + fault
          }
        });
      };

      await faultPage.route(
        "**/api/admin/brand",
        faultRoute
      );

      try {
        console.log(
          "QA07D X05 fault started: " + fault
        );

        const requestPromise = faultPage.waitForRequest(
          req =>
            new URL(req.url()).pathname ===
              "/api/admin/brand" &&
            req.method() === "PUT",
          { timeout: 45000 }
        );

        const dialogPromise =
          faultPage.waitForEvent("dialog");

        await Promise.all([
          requestPromise,

          faultPage.locator(
            ".bzVisualPublishTool"
          ).click(),

          dialogPromise.then(async dialog => {
            assert.match(
              dialog.message(),
              /Publish this Canvas design/
            );

            await dialog.accept();
          })
        ]);

        // Wait for the failed operation to complete.
        await faultPage.waitForFunction(() => {
          const message = document.querySelector(
            ".bzVisualStatus"
          )?.textContent?.trim();

          return Boolean(
            message &&
            !message.includes("Saved draft loaded.") &&
            !message.includes("Store design published.")
          );
        });

        assert.equal(
          invalidPayload,
          false,
          "Unexpected tenant payload"
        );

        assert.equal(
          interceptedRequests,
          1,
          "Unexpected publication request count: " + fault
        );

        assert.deepEqual(
          await publicLayout(fixture),
          originalLive,
          "Live design changed during " + fault
        );

        assert.deepEqual(
          await recovery(fixture),
          savedRecovery,
          "Saved recovery changed during " + fault
        );

        await w(fixture);

        console.log(
          "QA07D X05 fault passed: " + fault
        );

      } finally {
        await faultPage.unroute(
          "**/api/admin/brand",
          faultRoute
        );
      }

    } catch (error) {
      throw new Error(
        "X05 scenario failed: " +
        fault +
        "; " +
        error.message
      );

    } finally {
      await closeRecoverySession(session);
    }
  }

  // Final real publication retry.
  let retrySession;

  try {
    retrySession = await openRecoverySession();

    await retrySession.p.route(
      "**/api/admin/brand",
      route => {
        if (route.request().method() === "GET") {
          return route.continue();
        }

        const payload = route.request().postDataJSON();

        if (
          payload?.slug !== fixture.slug ||
          !payload?.homepage?.layout
        ) {
          blockedWrites++;
          return route.abort();
        }

        return route.continue();
      }
    );

    await doPublish({
      ...fixture,
      p: retrySession.p,
      token: retrySession.token
    });

    await verifyPublic(fixture, title);

    await w(fixture);

    console.log(
      "QA07D X05 final publication retry passed"
    );

  } finally {
    await closeRecoverySession(retrySession);
  }

  return (
    "Five independent publication fault scenarios passed; " +
    "saved draft and live layout preserved; " +
    "actual publication retry and commerce integrity verified"
  );
}),


            // ============================================
            // X06 — Keyboard and touch recovery
            // ============================================

            await t("X06", async () => {
              e("X06");

              const fixture = await c();
              const page = fixture.p;

              await page.reload();
              await openCanvas(page);

              const errors = [];

              const onError = (error) => {
                errors.push(error.message);
              };

              page.on("pageerror", onError);

              let mobileContext;
              let mobileToken;

              try {
                const originalLive =
                  await publicLayout(fixture);

                const originalRecovery =
                  await recovery(fixture);

                const title =
                  "QA07D keyboard saved " + run;

                await u(page, title);

                const saveButton = page.locator(
                  ".bzVisualSaveTool"
                );

                await page.waitForFunction(() => {
                  const button =
                    document.querySelector(
                      ".bzVisualSaveTool"
                    );

                  return button && !button.disabled;
                });

                // Verify actual keyboard focus.
                await saveButton.focus();

                assert.ok(
                  await saveButton.evaluate(
                    (element) =>
                      element === document.activeElement
                  )
                );

                const saveResponse = response(
                  page,
                  "/admin/design-recovery",
                  "PUT"
                );

                await page.keyboard.press("Enter");

                assert.equal(
                  (await saveResponse).status(),
                  200
                );

                await status(
                  page,
                  "Draft saved. Your live store is unchanged."
                );

                const savedRecovery =
                  await recovery(fixture);

                assert.ok(
                  savedRecovery.revision >
                    originalRecovery.revision
                );

                assert.ok(
                  hasTitle(
                    savedRecovery.draft.layout,
                    title
                  )
                );

                assert.deepEqual(
                  await publicLayout(fixture),
                  originalLive
                );

                // Use an independent touch-enabled session.
                mobileContext = await browser.newContext({
                  viewport: {
                    width: 390,
                    height: 844
                  },
                  hasTouch: true,
                  isMobile: true,
                  deviceScaleFactor: 2
                });

                const mobilePage =
                  await mobileContext.newPage();

                mobilePage.on("pageerror", onError);

                mobilePage.setDefaultTimeout(45000);

                await mobilePage.goto(
                  base + "/admin.html"
                );

                await mobilePage
                  .locator('input[name="email"]')
                  .fill(fixture.email);

                await mobilePage
                  .locator('input[name="password"]')
                  .fill(fixture.password);

                const loginResponse = response(
                  mobilePage,
                  "/auth/admin/login"
                );

                await mobilePage.getByRole("button", {
                  name: "Sign in",
                  exact: true
                }).click();

                const logged = await loginResponse;

                assert.equal(logged.status(), 200);

                mobileToken = (await logged.json()).token;

                assert.ok(mobileToken);

                // Verify independently persisted draft.
                assert.deepEqual(
                  await api(
                    "/admin/design-recovery",
                    mobileToken
                  ),
                  savedRecovery
                );

                await openCanvas(mobilePage);

                const resumeButton = mobilePage.locator(
                  ".bzVisualResumeTool"
                );

                await resumeButton.waitFor({
                  state: "visible"
                });

                // Wait for recovery data to become available.
                await mobilePage.waitForFunction(
                  () => {
                    const button =
                      document.querySelector(
                        ".bzVisualResumeTool"
                      );

                    return button && !button.disabled;
                  },
                  null,
                  { timeout: 45000 }
                );

                assert.ok(
                  await resumeButton.isEnabled(),
                  "Resume draft button is disabled"
                );

                await resumeButton.scrollIntoViewIfNeeded();

                // Actual Playwright touchscreen interaction.
                await resumeButton.tap();

                await status(
                  mobilePage,
                  "Saved draft loaded."
                );

                await mobilePage
                  .locator(".bzVisualPage")
                  .getByText(title, {
                    exact: true
                  })
                  .first()
                  .waitFor();

                assert.deepEqual(
                  await recovery(fixture),
                  savedRecovery
                );

                assert.deepEqual(
                  await publicLayout(fixture),
                  originalLive
                );

                assert.deepEqual(errors, []);

                await w(fixture);

                return (
                  "Existing native zoom and theme coverage; " +
                  "actual keyboard save and independent " +
                  "touchscreen resume verified"
                );

              } finally {
                page.off("pageerror", onError);

                if (mobileToken) {
                  await request(
                    "/auth/admin/logout",
                    mobileToken,
                    "POST"
                  ).catch(() => {});
                }

                await mobileContext?.close();

                await page.setViewportSize({
                  width: 1280,
                  height: 900
                });
              }
            }), a)) results.some(a => a.id === "E2E-R014-" + y) || report("E2E-R014-" + y, "Not Run", "Recovery case was not reached")
    }
    assert.deepEqual(await api("/admin/products", a.token), initialProducts);
} catch (e) {
    report("QA-SETUP", "Failed", String(e.message).split("\n").slice(0, 4).join(" | ").slice(0, 900));
} finally {
    for (const k of all)
        if (!results.some(r => r.id === id + k)) report(id + k, "Not Run", "Next Canvas coverage batch; not marked passed");
    for (const f of fixtures)
        if (f.token) await request("/auth/admin/logout", f.token, "POST").catch(() => {});
    await browser?.close();
    if (paid || blockedWrites) report("QA-SAFETY", "Failed", "Unexpected payment or live brand mutation blocked");
    await mkdir("qa-evidence", {
        recursive: true
    });
    await writeFile("qa-evidence/qa07-b-live-qa.json", JSON.stringify({
        release: expected,
        fixtures: fixtures.map(f => f.slug),
        results
    }, null, 2));
    if (results.some(r => r.status !== "Passed")) process.exitCode = 1;
}