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
    console.log("WB " + JSON.stringify(results.at(-1)));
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
import {setup} from "../../cloudflare/qa1113Fixture.mjs";import {build} from "esbuild";
const bundle=await build({entryPoints:["src/main.jsx"],bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});

const x=await setup({plan:"Apex"});async function request(path,t,m="GET",b){let r=await x.api(path,m,b,t);return Response.json(r.data??{},{status:r.code})}
async function api(...args){let r=await request(...args);assert.ok(r.ok,args[0]+" HTTP "+r.status);return r.json()}
async function fixture(letter){
const token=(await x.login("a")).data.token,p=await browser.newPage({hasTouch:true,viewport:{width:1280,height:900}});p.setDefaultTimeout(11000);
const f={p,token,slug:x.a.slug};fixtures.push(f);
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
await p.route("**/*",async route=>{
const r=route.request(),u=new URL(r.url());if(u.origin!==base)return route.abort();
if(u.pathname.startsWith('/api/')){let path=u.pathname.slice(4)+u.search;if(path.includes('subscription-payments')&&r.method()!=="GET"){paid++;return route.abort()}
let v=await x.api(path,r.method(),r.postData()?r.postDataJSON():undefined,token);return route.fulfill({status:v.code,json:v.data??{}})}
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

return route.fulfill({contentType:"text/html",body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});
p.on("pageerror",e=>console.log("UI error",e.message.slice(0,95)));return f}

async function qa14CheckLayout(page, width, height = 900) {

    await page.setViewportSize({ width, height });

    await page.waitForTimeout(100);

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
            documentWidth: root.scrollWidth,offenders: [...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>innerWidth+4).map(e=>e.tagName+"."+e.className).slice(0,9),
            workspaceVisible: !!workspace,
            buttons: buttons.length,
            invalidButtons: buttons.filter(el => {
                const rect = el.getBoundingClientRect();
                return rect.width <= 0 || rect.height <= 0;
            }).length
        };
    });

    if(metrics.documentWidth>width+2)console.log("TRACE",await page.evaluate(()=>{const a=[];for(const el of document.querySelectorAll("body *")){if(el.getBoundingClientRect().right<=innerWidth+3)continue;let chain=[],c=el;while(c&&c.tagName!=="BODY"){let v=getComputedStyle(c);chain.push(c.tagName+"."+c.className+" "+v.width+" "+v.minWidth+" "+v.overflowX);if(v.overflowX!=="visible"&&c!==el)break;c=c.parentElement}if(c?.tagName==="BODY")a.push(chain.join(" > "))}return a.slice(-10)}));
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
await mkdir("qa14-results",{recursive:true});browser=await chromium.launch();const {p:page,token}=await fixture('apex');const qa14Read=(t,path)=>api(path,t);
try{await page.goto(base+"/admin.html#/admin#commerceChannels");await page.locator('.bzCommerceWorkspace').waitFor();const cdp=await page.context().newCDPSession(page);
async function exportCheck(rows){
const b=page.getByRole("button",{name:"Download product feed",exact:true});await b.scrollIntoViewIfNeeded();await b.focus();assert.ok(await b.evaluate(el=>el===document.activeElement));
for(const input of ["keyboard","touch"]){const downloading=page.waitForEvent("download");if(input==="keyboard")await page.keyboard.press("Enter");else await b.tap();const d=await downloading;const parts=[];for await(let x of await d.createReadStream())parts.push(x);assert.equal(Buffer.concat(parts).toString().trim().split("\n").length,rows+1)}
}
const checkTheme=async()=>{

    const { themes } = await import(
        "../src/themes.js"
    );

    assert.equal(themes.length, 25);

    const errors = [];
    const evidence = [];

    const onError = error =>
        errors.push(error.message);

    page.on("pageerror", onError);

    const widths = [320, 360, 390, 768, 1280, 1920];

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
            return route.fallback();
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

await page.setViewportSize({width:390,height:840});await exportCheck(0);
const product={name:"Independent green tea",price:1499.5,stock:5,category:"QA",weightKg:1,shippingCharge:0,sku:"GT-DEMO",description:"Fresh",imageUrl:"https://example.com/tea.png",published:true,promoKind:"None",promoValue:0,promoLabel:""};product.name="QA "+'Tea'.repeat(20);await api('/admin/products',token,'POST',product);
await page.reload();await openOperations();await exportCheck(1);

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

            for(const populatedState of [true,false]){if(!populatedState){await page.unroute(pattern,handler);await page.reload();await openOperations();await qa14OpenWorkspace(page)} for (const theme of themes) {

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

                    await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await page.evaluate(()=>visualViewport.scale),2);await qa14CheckLayout(page,width);const tables=await checkTables(populatedState);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});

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

        }} finally {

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
            2 * themes.length * widths.length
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
                "Empty and populated operations tables, 300 theme/width combinations at normal and 200% pinch zoom, touch and keyboard downloads with zero and one long-title product, " +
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
};let out=await checkTheme();report("ADM-R009-X06",out.status,out.detail)}catch(e){report("ADM-R009-X06","Review",e.stack.slice(0,700));process.exitCode=1}finally{await browser.close()}