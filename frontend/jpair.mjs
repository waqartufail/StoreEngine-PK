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
const base = "https://fixture.example",
    expected = "0367463c588bc7df55e6289a5548f35308232d0f";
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
import {setup} from "../cloudflare/qaJPair.mjs";import {build} from "esbuild";
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Admin,AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="admin" Dashboard={Admin}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});

const x=await setup({plan:"Momentum"});async function request(path,t,m="GET",b){let r=await x.api(path,m,b,t);return Response.json(r.data??{},{status:r.code})}
async function api(...args){let r=await request(...args);assert.ok(r.ok,args[0]+" HTTP "+r.status);return r.json()}
async function fixture(letter){
const token=(await x.login("a")).data.token,p=await browser.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(6000);
const f={p,token,slug:x.a.slug};fixtures.push(f);
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
await p.route("**/*",async route=>{
const r=route.request(),u=new URL(r.url());if(u.origin!==base)return route.abort();
if(u.pathname.startsWith('/api/')){let path=u.pathname.slice(4)+u.search;if(path.includes('subscription-payments')&&r.method()!=="GET"){paid++;return route.abort()}
let v=await x.api(path,r.method(),r.postData()?r.postDataJSON():undefined,token);return route.fulfill({status:v.code,json:v.data??{}})}
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

return route.fulfill({contentType:"text/html",body:'<div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});
p.on("pageerror",e=>console.log("UI error",e.message.slice(0,95)));return f}
async function loginAgain(){return fixture("again")}
const response = (p, path, method = "POST") => p.waitForResponse(r => new URL(r.url()).origin === base && new URL(r.url()).pathname === "/api" + path && r.request().method() === method, {
    timeout: 45000
});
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
    await f.p.goto(base + "/admin.html#/admin#launchStudioJourney");
    await journey(f.p).waitFor({
        timeout: 12000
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
    browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox"]
    });
    const a = await fixture("momentum");
    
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
    await runCase("C02", async () => {
        assert.equal((await request(path, null)).status, 401);
        const other={token:(await x.login('b')).data.token,slug:x.b.slug};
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
        const email = "member@example.com",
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
        let staffToken;try{staffToken=(await x.login("member","admin",code)).data.token;assert.ok(staffToken);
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
            return "Anonymous request denied, restricted staff Journey read-write denied, synthetic staff login and revocation, two Momentum tenant drafts isolated";
        } finally {
            if (staffToken) await request("/auth/admin/logout", staffToken, "POST").catch(() => {});
            const latest = await api("/admin/staff-access", a.token).catch(() => null);
            if (latest && latest.staff.some(r => r.id === staffId && r.status !== "Revoked")) await api("/admin/staff-access", a.token, "PUT", {
                action: "Revoke",
                revision: latest.revision,
                confirm: true,
                staffId
            });
            
        }
    });
    await runCase("X01", async () => {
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
        const second=await loginAgain(a);await open(second);assert.notEqual(a.token,second.token);const persisted=await state(second);assert.equal(persisted.draft.template,item.id);assert.equal(persisted.draft.identity.industry,item.industry);assert.equal(persisted.draft.identity.name,brandName);assert.deepEqual(await products(second),[]);await second.p.close();
return "New browser session, API template, industry, business name and empty catalog verified. Actual industry and free eligible template selected in UI and persisted; live branding unchanged";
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