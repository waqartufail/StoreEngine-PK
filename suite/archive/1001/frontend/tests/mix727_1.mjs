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
async function fixture(letter,plan="Apex"){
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

const a=await fixture("channels","Scale"),token=a.token;
const qa14Read=(t,path)=>api(path,t),qa14Request=(t,path)=>request(path,t),qa14RequireStatus=async(t,path,m,b,codes)=>{let r=await request(path,t,m,b);assert.ok(codes.includes(r.status),path+' '+r.status)}
const qa14IndependentTenant=async()=>{let f=await fixture("other","Scale");return {...f,context:f.p.context()}}
const qa14CreateProduct=(t,obj)=>api("/admin/products",t,"POST",{category:"Tea",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",...obj})
async function qa14CreateRestrictedStaff(){const access=await api("/admin/staff-access",a.token);
  const role=await api("/admin/staff-access",a.token,"PUT",{action:"SaveRole",revision:access.revision,confirm:true,name:"QA AI catalog only",permissions:["catalog.read"]});
  const roleId=role.roles.find(r=>r.name==="QA AI catalog only")?.id;assert.ok(roleId);
  const email="member@example.com",password="Q!a9"+randomBytes(24).toString("hex");
  const inv=await api("/admin/staff-access",a.token,"PUT",{action:"Invite",revision:role.revision,confirm:true,roleId,name:"QA AI restricted staff",email});
  const code=inv.invitation?.code,staffId=inv.staff.find(r=>r.email===email)?.id;assert.ok(code&&staffId,"Synthetic staff invite missing");
  
let r=await a.x.login("member","admin",code);assert.equal(r.code,200);dbs.set(r.data.token,a.x);let done=false;return {token:r.data.token,context:a.p.context(),revoke:async()=>{if(done)return;let curr=await api("/admin/staff-access",token);await api("/admin/staff-access",token,"PUT",{action:"Revoke",revision:curr.revision,confirm:true,staffId});done=true}}}
async function qa14Case(k,fn){try{let r=await fn();report("ADM-R009-C02",r.status,r.detail)}catch(e){report("ADM-R009-C02","Review",e.stack.slice(0,194))}finally{await browser.close()}}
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
                "synthetic restricted staff, revoked staff session, " +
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

    