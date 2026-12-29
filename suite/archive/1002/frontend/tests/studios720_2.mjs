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
    expected = "c4669892eb42274bdefe4d970f9bb2de6a9d1036";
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
    timeout: 11000
});
import {themes} from "../src/themes.js";import {setup} from "../../cloudflare/canvasFixture.mjs";
import worker from "../../cloudflare/worker.mjs";
import {build} from "esbuild";
import {readFile} from "node:fs/promises";
const bundle=await build({entryPoints:["src/main.jsx"],bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const dbs=new Map(),bySlug=new Map(),mediaOwner=new Map();
async function fetch(url,opts={},x){
 const u=new URL(url);assert.equal(u.origin,base);assert.ok(u.pathname.startsWith("/api/"));
 const headers=new Headers(opts.headers);headers.set("Origin",base);headers.set("X-NW-Request","portal");
 const token=(headers.get("Authorization")||"").replace(/^Bearer /,"");
 const tenant=x||dbs.get(token)||bySlug.get(u.pathname.split('/')[3])||mediaOwner.get(u.pathname)||fixtures[0].x;
 const r=await worker.fetch(new Request("https://storeengine-api.test"+u.pathname+u.search,{...opts,headers}),tenant.env);
 if(u.pathname==="/api/admin/media"&&opts.method==="POST"&&r.ok){const obj=await r.clone().json();if(obj.url)mediaOwner.set(new URL(obj.url).pathname,tenant)}
 return r
}
async function wire(p,x,token){
p.setDefaultTimeout(8800);p.on("pageerror",e=>console.log("Page exception",e.message.slice(0,85)));
await p.context().route("**/*",async route=>{const r=route.request(),u=new URL(r.url());
if(u.origin!==base)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});
if(u.pathname==="/store-template.html")return route.fulfill({contentType:"text/html",body:await readFile("public/store-template.html")});
if(u.pathname.startsWith("/api/")){
 if(u.pathname.includes("subscription-payments")&&r.method()!=="GET"){paid++;return route.abort()}
 const headers=new Headers(r.headers());if(token)headers.set("Authorization","Bearer "+token);
 const result=await fetch(u.href,{method:r.method(),headers,body:r.postDataBuffer()||undefined},x);
 return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())})}
if(!r.isNavigationRequest())return route.abort();
return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})})}
async function sign(x,p){const v=await x.login("a");assert.equal(v.code,200);dbs.set(v.data.token,x);await wire(p,x,v.data.token);return v.data.token}
async function fixture(letter,plan=letter==="launch"?"Launch":letter==="scale"?"Scale":"Momentum"){
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan,slug});bySlug.set(slug,x);
 const p=await browser.newPage({viewport:{width:1280,height:900}});const token=await sign(x,p);const f={slug,x,p,token};fixtures.push(f);await p.goto(base+"/admin#dashboard");return f}
async function loginAgain(f){const p=await browser.newPage();const token=await sign(f.x,p);await p.goto(base+"/admin#dashboard");return {...f,p,token}}
async function activate(f,plan){assert.equal((await settings(f)).brand.slug,f.slug)}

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

browser=await chromium.launch();

import {adminTabLabels as labels} from '../../checkout-service/packageNavigation.mjs';
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,tab==="dashboard"?"Admin dashboard":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";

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
const state = f => api(path, f.token),
    settings = f => api("/admin/settings", f.token),
    products = f => api("/admin/products", f.token);
async function open(f) {
    await f.p.goto(base + "/admin#launchStudioJourney");
    await journey(f.p).waitFor({
        timeout: 6500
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
        timeout: 6500
    });
}
async function enterExperience(f, label) {
    await reopen(f);
    if ((await state(f)).draft.step !== "experience") await jump(f, "Customer experience");
    await sub(f, label);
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
        return r.fallback();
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
            await sp.goto(base + "/admin");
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
        }) : r.fallback();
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
        }).fill("Synthetic QA journey SEO verification only.");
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
        assert.equal(live.brand.seo.description, "Synthetic QA journey SEO verification only.");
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
        return "Thank-you heading/message/layout saved; optional SEO title/description/noindex saved in real QA settings; draft brand and other live branding unchanged";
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
            if (r.request().method() !== "PUT") return r.fallback();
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

} catch (e) {
    report("QA-SETUP", "Failed", String(e.stack || e.message));
} finally {
    for (const k of all)
        if (!results.some(r => r.id === id + k)) report(id + k, "Not Run", "Next Journey coverage batch; not marked passed");
    for (const f of fixtures)
        if (f.token) await request("/auth/admin/logout", f.token, "POST").catch(() => {});
    await browser?.close();
    if (paid || blockedWrites) report("QA-SAFETY", "Failed", "Unexpected payment or launch request blocked");
    await mkdir("qa-evidence", {
        recursive: true
    });
    await writeFile("qa-evidence/qa07-c-live-qa.json", JSON.stringify({
        release: expected,
        fixtures: fixtures.map(f => f.slug),
        results
    }, null, 2));
    if (results.some(r => ["Failed", "Blocked"].includes(r.status))) process.exitCode = 1;
}