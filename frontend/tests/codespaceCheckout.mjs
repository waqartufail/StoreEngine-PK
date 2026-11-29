import {generateKeyPairSync,sign} from "node:crypto";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
const root = fileURLToPath(new URL(process.env.NW_FULL_ROOT ? "../../" : "../../github-pages/", import.meta.url)),
  dir = await mkdtemp(join(tmpdir(), "nw-service-"));
const api = "http://127.0.0.1:19287",
  env = { ...process.env, NW_DATA_DIR: dir, PORT: "19287" };
const keys=generateKeyPairSync("rsa",{modulusLength:2048});
const clientId="123456-test.apps.googleusercontent.com";
function signedGoogle(email,overrides={}) {
  const encode=v=>Buffer.from(JSON.stringify(v)).toString("base64url");
  const claims={aud:clientId,iss:"https://accounts.google.com",email,email_verified:true,exp:Math.floor(Date.now()/1000)+600,...overrides};
  const unsigned=encode({alg:"RS256",kid:"qa"})+"."+encode(claims);
  return unsigned+"."+sign("RSA-SHA256",Buffer.from(unsigned),keys.privateKey).toString("base64url");
}
const pub={...keys.publicKey.export({format:"jwk"}),kid:"qa"};
const preload=join(dir,"test-provider.mjs");
await writeFile(preload,'const orig=globalThis.fetch;globalThis.fetch=(url,...args)=>url==="https://www.googleapis.com/oauth2/v3/certs"?Promise.resolve(Response.json({keys:['+JSON.stringify(pub)+']})):orig(url,...args);');
env.NODE_OPTIONS="--import="+preload;
const cli = (...args) =>
  execFileSync("bash", ["checkout-service/run.sh", ...args], {
    cwd: root,
    env,
    encoding: "utf8",
  });
const web = createServer(async (req, res) => {
  const file =
    new URL(req.url, "http://localhost").pathname.replace(/^\/storeengine\//, "") || "index.html";
  if (!["admin.html","executive.html", "index.html", "central-config.js", "store.html", "RUN-LOCAL.html", "PORTAL-START.html"].includes(file)) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    file.endsWith(".js") ? "text/javascript" : "text/html",
  );
  res.end(
    file === "central-config.js"
      ? "window.NATUR_WALA_CHECKOUT_ORIGIN=" + JSON.stringify(api)
      : await readFile(join(root, file)),
  );
});
await new Promise((done) => web.listen(0, "127.0.0.1", done));
const origin = "http://127.0.0.1:" + web.address().port + "/storeengine";
let worker, browser;
async function start() {
  worker = spawn("bash", ["checkout-service/run.sh", "serve"], {
    cwd: root,
    env,
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; i < 80; i++) {
    if ((await fetch(api + "/health").catch(() => null))?.ok) return;
    await new Promise((r) => setTimeout(r, 70));
  }
  throw Error("Service startup failed.");
}
async function stop() {
  if (worker && worker.exitCode === null) {
    const ended = once(worker, "exit");
    worker.kill("SIGTERM");
    await ended;
  }
  worker = null;
}
async function call(path, method = "GET", data, token) {
  const r = await fetch(api + "/api" + path, {
    method,
    headers: {
      "X-NW-Request": "portal",
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}
try {
  const executiveEmail="samar4250@gmail.com";
  const executivePassword=cli("init",origin,executiveEmail).match(/Executive password:\s*(\S+)/)[1];
  const password="Fresh-QA-Merchant-one",second="Fresh-QA-Merchant-two";
  await start();
  assert.deepEqual((await call("/directory")).body,[]);
  assert.equal((await call("/stores/natur-wala")).status,404);
  const executive=(await call("/auth/owner/login","POST",{email:executiveEmail,password:executivePassword})).body.token;
  for(const [name,email,pass] of [["Store A","admin@example.test",password],["Store B","second@example.test",second]]) {
    const signup=await call("/auth/signup","POST",{email,password:pass,name,adminName:"Merchant"});
    assert.ok(signup.body.slug);
    assert.equal((await call("/auth/admin/login","POST",{email,password:pass})).status,403);
  }
  assert.equal((await call("/owner/plans","PUT",{name:"Quarterly",days:90},executive)).status,200);
  const shops=(await call("/owner/stores","GET",null,executive)).body;
  for(const shop of shops) {
    await call("/owner/stores/"+shop.id,"PUT",{plan:"Quarterly",action:"Activate"},executive);
    assert.equal((await call("/stores/"+shop.slug)).body.products.length,0);
  }
  const login = async () =>
    (
      await call("/auth/admin/login", "POST", {
        email: "admin@example.test",
        password,
      })
    ).body.token;
  let token = await login();
  assert.equal((await call("/owner/plans","PUT",{name:"Forbidden",days:3},token)).status,401);
  for(const [name,price] of [["Wildflower Honey",850],["Mint Green Tea",520]]) {
    const product=await call("/admin/products","POST",{name,price,promoLabel:"QA offer",category:"Test",stock:12,weightKg:0.5,shippingCharge:0,promoKind:name==="Wildflower Honey"?"Percent":"None",promoValue:name==="Wildflower Honey"?10:0},token);
    assert.equal(product.status,200,JSON.stringify(product.body));
  }
  assert.equal((await call("/admin/orders")).status, 401);
  assert.equal((await call("/stores/store-b-2")).body.products.length, 0);
  browser = await chromium.launch({
    args: ["--no-sandbox"],
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  const admin = await (await browser.newContext()).newPage(),
    shopper = await (
      await browser.newContext({ viewport: { width: 375, height: 780 } })
    ).newPage();
  for (const p of [admin, shopper]) p.setDefaultTimeout(10000);
  const btn = (p, name) => p.getByRole("button", { name, exact: true });
  await shopper.goto(origin+"/index.html");
  await shopper.getByText("Store B",{exact:true}).waitFor();
  assert.equal(await shopper.locator(".product").count(),0);
  const execPage=await (await browser.newContext()).newPage();
  execPage.on("dialog",d=>d.accept());
  await execPage.goto(origin+"/executive.html");
  await execPage.getByLabel("Email",{exact:true}).fill(executiveEmail);
  await execPage.getByLabel("Password",{exact:true}).fill(executivePassword);
  await btn(execPage,"Sign in").click();
  await execPage.getByRole("heading",{name:"Store approvals",exact:true}).waitFor();
  assert.equal(await execPage.locator("header .brand").innerText(),"Store Engine");
  const queuedStore=await call("/auth/signup","POST",{email:"queue@example.test",password:"Queue-registration7",name:"Queue Shop",adminName:"Queue Merchant"});
  assert.ok(queuedStore.body.slug);
  await execPage.locator(".ownerRow").filter({hasText:"Queue Shop"}).getByText("Pending",{exact:true}).waitFor({timeout:12000});
  await btn(execPage,"Executive accounts").click();
  await execPage.getByLabel("Executive email").fill("secondexec@gmail.com");
  await execPage.getByLabel("Executive password").fill("New-executive-pw123");
  await btn(execPage,"Add executive").click();await execPage.getByText("Executive added.").waitFor();
  assert.ok((await call("/auth/owner/login","POST",{email:"secondexec@gmail.com",password:"New-executive-pw123"})).body.token);
  assert.equal((await call("/owner/executives","GET",null,token)).status,401);
  await btn(execPage,"Plans & fees").click();
  await execPage.getByLabel("Plan to price").selectOption("Monthly");
  await execPage.getByLabel("Plan fee (PKR)").fill("1200");
  await btn(execPage,"Publish fee").click();await execPage.getByText("Fee published to merchant plans.").waitFor();
  await execPage.getByLabel("Custom plan name").fill("Seasonal");
  await execPage.getByLabel("Duration in days").fill("120");
  await btn(execPage,"Save plan").click();
  await btn(execPage,"Approvals").click();
  const activeShop=execPage.locator(".ownerRow").filter({hasText:"Store B"});
  await activeShop.getByLabel("Approval plan").selectOption("Seasonal");
  await activeShop.getByRole("button",{name:"Set plan",exact:true}).click();
  await execPage.getByText("Store B updated.",{exact:true}).waitFor();
  const assigned=(await call("/owner/stores","GET",null,executive)).body.find(shop=>shop.name==="Store B");
  assert.equal(assigned.plan,"Seasonal");
  assert.equal(Math.round((Date.parse(assigned.expiresAt)-Date.now())/86400000),120);
  const misconfigured=await (await browser.newContext()).newPage();
  await misconfigured.route("**/central-config.js",r=>r.fulfill({contentType:"text/javascript",body:""}));
  await misconfigured.goto(origin+"/index.html");
  await misconfigured.getByText(/Store setup incomplete/).waitFor();
  assert.equal(await misconfigured.locator(".product").count(),0);
  await admin.goto(origin + "/admin.html#/admin#orders");
  await admin.getByText("E-Com Store Engine",{exact:true}).waitFor();
  assert.equal(await admin.locator("header").innerText(),"E-Com Store Engine");
  await admin.getByLabel("Email", { exact: true }).fill("admin@example.test");
  await admin.getByLabel("Password", { exact: true }).fill(password);
  await btn(admin, "Sign in").click();
  await admin.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor();
  await btn(admin,"Product Details").click();
  const editor=admin.locator(".productDetailEditor");
  const selector=await editor.getByLabel("Product to configure").boundingBox();
  const toolbar=await editor.getByRole("group",{name:"Description formatting"}).boundingBox();
  assert.ok(toolbar.y-(selector.y+selector.height)>=12);
  await btn(admin,"Dashboard").click();
  await btn(admin,"Active plan").click();await btn(admin,"Select Monthly").click();
  await admin.getByText(/Awaiting Executive approval.*Monthly.*1,200/).waitFor();
  await execPage.getByText(/Requested plan.*Monthly.*1,200/).waitFor();
  await btn(admin,"Dashboard").click();
  const tile = label => admin.locator(".metricBody").filter({has:admin.locator(".metricLabel",{hasText:label})});
  await tile("Products").getByText("Available stock · 12").waitFor();
  await btn(admin,"Next Products slide").click();
  await tile("Products").getByText("Mint Green Tea").waitFor();
  await btn(admin,"Next Traffic slide").click();
  await tile("Traffic").getByText(/Maximum traffic/).waitFor();
  for (const [label,tab] of [["Total orders","orders"],["Courier","shipping"],["Payment","payments"],["Active plan","plan"],["Products","products"]]) {
    await tile(label).click();
    assert.ok(admin.url().endsWith("#"+tab));
    await btn(admin,"Dashboard").click();
  }
  await btn(admin,"Themes & Appearance").click();
  assert.equal(await admin.locator(".themeChoice").count(),25);
  assert.equal(await admin.locator(".themeChoice b").filter({hasText:/Glass$/}).count(),10);
  await admin.getByRole("button",{name:/Glacier Glass/}).click();
  await admin.waitForFunction(()=>document.documentElement.dataset.glass==="true");
  await admin.reload();
  await admin.waitForFunction(()=>document.documentElement.dataset.glass==="true");
  await btn(admin,"Languages").click();
  assert.equal(await admin.getByLabel("Available languages").locator("option").count(),8);
  assert.deepEqual((await admin.getByLabel("Available languages").locator("option").evaluateAll(nodes=>nodes.map(n=>n.value))).sort(),["","ar","en","es","fr","hi","ur","zh"]);
  await btn(admin,"Store").click();
  await admin.getByLabel("Store name",{exact:true}).fill("Honey Studio");
  await admin.locator('input[type=file]').first().setInputFiles(fileURLToPath(new URL("../public/natur-wala.png",import.meta.url)));
  await admin.getByRole("button",{name:"Save branding",exact:true}).click();
  await admin.locator(".merchantIdentity").getByText("Honey Studio").waitFor();
  await admin.waitForFunction(()=>document.querySelector(".merchantIdentity img")?.naturalWidth>0);
  await admin.setViewportSize({width:360,height:780});
  await btn(admin,"Toggle admin menu").click();
  await btn(admin,"Dashboard").click();
  assert.equal(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await tile("Traffic").click();
  await admin.getByText("No visits recorded for this period.").waitFor();
  const visit=shopper.waitForResponse(r=>r.url().endsWith("/traffic")&&r.request().method()==="POST");
  await shopper.goto(origin+"/index.html?store=store-a-1");
  assert.equal((await visit).status(),204);
  await admin.locator(".visitChart").waitFor({timeout:16000});
  for (const group of ["Date","Month","Year"]) {
    await admin.getByLabel("Group by").selectOption(group);
    await admin.getByRole("img",{name:new RegExp("visits by "+group.toLowerCase())}).waitFor();
  }
  const report=(await call("/admin/traffic","GET",null,token)).body;
  assert.equal(report.current,1);assert.equal(report.maximum,1);assert.equal(report.days[0].visits,1);
  assert.equal((await call("/admin/traffic")).status,401);
  await admin.setViewportSize({width:1280,height:900});
  console.log("PASS dashboard login, six destinations, carousels, glass theme persistence, uploaded branding, mobile menu, storefront pulse and Date/Month/Year charts.");
  await btn(admin, "Product Addition").click();
  const storeLink = new URL(
    await admin.getByRole("link", { name: /Open store/ }).getAttribute("href"),
    origin + "/admin.html",
  ).href;
  assert.equal(new URL(storeLink).searchParams.get("store"), "store-a-1");
  const secondAdmin=await (await browser.newContext()).newPage();
  await secondAdmin.goto(origin+"/admin.html");
  await secondAdmin.getByLabel("Email",{exact:true}).fill("second@example.test");
  await secondAdmin.getByLabel("Password",{exact:true}).fill(second);
  await btn(secondAdmin,"Sign in").click();
  await secondAdmin.locator(".metricBody").filter({hasText:"No products yet"}).waitFor();
  assert.equal(await secondAdmin.locator(".merchantIdentity img").count(),0);
  await secondAdmin.locator(".metricBody").filter({hasText:"Current traffic"}).getByText("0",{exact:true}).waitFor();
  await btn(secondAdmin,"Product Addition").click();
  const form=secondAdmin.locator("#product-editor"), name="Second merchant exclusive";
  await form.getByLabel("Product name",{exact:true}).fill(name);
  await form.getByLabel("Stock quantity").fill("3");
  await form.getByLabel("Price (PKR)").fill("450");
  await btn(secondAdmin,"Save product").click();
  await secondAdmin.getByText("Product saved.",{exact:true}).waitFor();
  const opening=secondAdmin.waitForEvent("popup");
  await secondAdmin.getByRole("link",{name:/Open store/}).click();
  const storeTwo=await opening;
  const checkTwo=async()=>{
    await storeTwo.getByRole("heading",{name,exact:true}).waitFor();
    assert.equal(new URL(storeTwo.url()).searchParams.get("store"),"store-b-2");
    assert.equal(await storeTwo.getByRole("heading",{name:"Wildflower Honey",exact:true}).count(),0);
  };
  await checkTwo();await storeTwo.reload();await checkTwo();
  await shopper.goto(storeTwo.url());
  await shopper.getByRole("heading",{name,exact:true}).waitFor();
  assert.equal(await shopper.getByRole("heading",{name:"Wildflower Honey",exact:true}).count(),0);
  await shopper.goto(origin+"/index.html?store=store-b-2#/store/store-a-1");
  await shopper.getByRole("heading",{name,exact:true}).waitFor();
  await btn(shopper,"Add "+name+" to bag").click();
  await btn(shopper,"Bag (1)").click();
  await btn(shopper,"Checkout").click();
  for (const [label,value] of [["Full name","QA Buyer"],["Phone number","03001234567"],["Delivery city","Lahore"],["Delivery address","QA road"]]) await shopper.getByLabel(label).fill(value);
  await shopper.route("**/api/stores/store-b-2/orders",r=>r.fulfill({status:503,contentType:"application/json",body:JSON.stringify({message:"Checkout temporarily unavailable"})}),{times:1});
  await btn(shopper,"Place order").click();
  await shopper.getByText("Checkout temporarily unavailable",{exact:true}).first().waitFor();
  assert.equal(await shopper.getByRole("heading",{name:"Thank you for your order!"}).count(),0);
  assert.equal((await call("/stores/store-b-2")).body.products[0].stock,3);
  await btn(shopper,"Place order").click();
  await shopper.getByRole("heading",{name:"Thank you for your order!"}).waitFor();
  await secondAdmin.getByText(/Stock 2 · Packed/).first().waitFor({timeout:4500});
  assert.equal((await call("/admin/orders","GET",null,token)).body.length,0);
  console.log("PASS fresh executive initialization, two registrations, per-store custom plan, mobile Store B link, mobile order and live stock on second laptop admin.");
  if(process.env.NW_FULL_ROOT){
    for(const entry of ["RUN-LOCAL.html","PORTAL-START.html"]){
      await storeTwo.goto(origin+"/"+entry+"?store=store-b-2");await checkTwo();
    }
  }else{await storeTwo.goto(origin+"/store.html?store=store-b-2");await checkTwo();}
  await storeTwo.goto(origin+"/index.html?store=unpublished-store");
  await storeTwo.getByText("Unknown store",{exact:true}).waitFor();
  assert.equal(await storeTwo.locator(".product").count(),0);
  console.log("PASS second Admin Open store, reload, legacy links and unknown tenant under /storeengine/ ("+(process.env.NW_FULL_ROOT?"source root":"Pages root")+").");
  const qty = admin.getByText(/Stock 11 · Packed/).first();
  await admin
    .getByText(/Stock 12 · Packed/)
    .first()
    .waitFor();
  await shopper.goto(storeLink);
  await btn(shopper, "Add Wildflower Honey to bag").click();
  await btn(shopper, "Bag (1)").click();
  await btn(shopper, "Checkout").click();
  for (const [label, value] of [
    ["Full name", "Buyer"],
    ["Phone number", "03001234567"],
    ["Delivery city", "Lahore"],
    ["Delivery address", "Test address"],
  ])
    await shopper.getByLabel(label).fill(value);
  await btn(shopper, "Place order").click();
  await shopper
    .getByRole("heading", { name: "Thank you for your order!" })
    .waitFor();
  await qty.waitFor({ timeout: 4500 });
  const [receipt] = (await call("/admin/orders", "GET", null, token)).body;
  assert.equal(
    (await shopper.locator(".orderNumber strong").innerText()).replace("#", ""),
    String(receipt.id),
  );
  const overview=(await call("/admin/overview","GET",null,token)).body;
  assert.equal(overview.totalOrders,1);
  assert.equal(overview.products.find(p=>p.id===receipt.items[0].productId).stock,11);
  const id = receipt.items[0].productId,
    path = "/stores/store-a-1/orders";
  const order = {
    customerName: "QA buyer",
    phone: "03001234567",
    city: "Lahore",
    address: "Test location",
    paymentMethod: "Cash on Delivery",
    requestId: receipt.requestId,
    items: [{ productId: id, quantity: 1 }],
    expectedTotal: 965,
  };
  const replay = await call(path, "POST", order);
  assert.equal(replay.body.id, receipt.id);
  assert(!("address" in replay.body));
  const products = async () =>
    (await call("/admin/products", "GET", null, token)).body;
  const p = (await products()).find((x) => x.id === id);
  assert.equal(p.stock, 11);
  assert.equal(
    (await call("/admin/products/" + id, "PUT", { ...p, stock: 1 }, token))
      .status,
    200,
  );
  const pair = await Promise.all(
    [0, 1].map(() =>
      call(path, "POST", { ...order, requestId: crypto.randomUUID() }),
    ),
  );
  assert.deepEqual(pair.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await products()).find((x) => x.id === id).stock, 0);
  assert.equal(
    (
      await call("/stores/store-b-2/orders", "POST", {
        ...order,
        requestId: crypto.randomUUID(),
      })
    ).status,
    409,
  );
  await btn(admin,"Promotions").click();
  await admin.getByLabel("Enable newsletter promotion").check();
  const googleToggle=admin.getByLabel("Enable Google sign-in for newsletter signup");
  const requiredGoogle=admin.getByLabel("Require Google sign-in to claim the offer");
  await googleToggle.check();
  await requiredGoogle.check();
  await admin.getByText(/You can save this choice now/).waitFor();
  await btn(admin,"Save newsletter rule").click();
  await admin.getByText("Newsletter rule saved.",{exact:true}).waitFor();
  await admin.reload();
  await googleToggle.waitFor();
  assert.ok(await googleToggle.isChecked());
  assert.ok(await requiredGoogle.isChecked());
  const offerRule=async()=> (await call("/stores/store-a-1")).body.newsletter;
  assert.equal((await offerRule()).googleClientId,"");
  assert.equal((await call("/stores/store-a-1/newsletter","POST",{consent:true,email:"qa@example.test"})).status,400);
  await btn(execPage,"Google settings").click();
  await execPage.getByLabel("Google web client ID").fill(clientId);
  await btn(execPage,"Save Google settings").click();
  await execPage.getByText("Platform Google settings saved.",{exact:true}).waitFor();
  assert.equal((await offerRule()).googleClientId,clientId);
  assert.equal((await call("/auth/owner/google","POST",{credential:signedGoogle("unlisted@gmail.com")})).status,403);
  assert.equal((await call("/auth/owner/google","POST",{credential:signedGoogle(executiveEmail,{aud:"wrong"})})).status,401);
  assert.equal((await call("/auth/owner/google","POST",{credential:signedGoogle(executiveEmail,{email_verified:false})})).status,401);
  const signIn=await (await browser.newContext()).newPage();
  await signIn.route("https://accounts.google.com/gsi/client",r=>r.fulfill({contentType:"text/javascript",body:'window.google={accounts:{id:{initialize(o){this.o=o},renderButton(el){const b=document.createElement("button");b.textContent="Test executive Google";b.onclick=()=>this.o.callback({credential:'+JSON.stringify(signedGoogle(executiveEmail))+'});el.append(b)}}}}'}));
  await signIn.goto(origin+"/admin.html");await btn(signIn,"Test executive Google").click();
  await signIn.getByRole("heading",{name:"Store approvals",exact:true}).waitFor();
  assert.ok(signIn.url().endsWith("/executive.html"));
  console.log("PASS live approval queue, fees, merchant selection, executive password account, allowlisted verified Google redirect (test issuer keys).");

  assert.ok(!(await call("/stores/store-b-2")).body.newsletter.googleClientId);
  const widget=await (await browser.newContext()).newPage();
  await widget.route("https://accounts.google.com/gsi/client",r=>r.fulfill({contentType:"text/javascript",body:'window.google={accounts:{id:{initialize(o){window.testClient=o.client_id},renderButton(el){el.textContent="Test Google button"}}}}'}));
  await widget.goto(origin+"/index.html?store=store-a-1");
  await widget.getByLabel(/I agree to receive/).check();
  await widget.getByText("Test Google button",{exact:true}).waitFor();
  assert.equal(await widget.evaluate(()=>window.testClient),clientId);
  await googleToggle.uncheck();
  assert.equal(await requiredGoogle.isChecked(),false);
  await btn(admin,"Save newsletter rule").click();
  await admin.getByText("Newsletter rule saved.",{exact:true}).waitFor();
  assert.equal((await offerRule()).googleClientId,"");
  console.log("PASS newsletter Google selection before setup, persisted choice, blocked unverified claim, Executive activation, consent-gated mock button, store isolation and opt-out.");
  const hidden = await fetch(api + "/workspace.json");
  assert.equal(hidden.status, 404);
  await stop();
  assert.equal(
    (await readFile(join(dir, "workspace.json"), "utf8")).includes(password),
    false,
  );
  await start();
  token = await login();
  assert.equal((await products()).find((x) => x.id === id).stock, 0);
  assert.equal(
    (await call("/admin/orders", "GET", null, token)).body.length,
    2,
  );
  const pending = await call("/auth/signup", "POST", {
    name: "New shop",
    adminName: "Manager",
    email: "pending@example.test",
    password: "Local-QA-12345",
  });
  const creds = { email: "pending@example.test", password: "Local-QA-12345" };
  assert.equal((await call("/auth/admin/login", "POST", creds)).status, 403);
  await stop();
  cli("approve",pending.body.slug,"Trial");
  const testFile=join(dir,"workspace.json");
  const testState=JSON.parse(await readFile(testFile,"utf8"));
  testState.stores.find(s=>s.slug===pending.body.slug).expiresAt = new Date(Date.now()-60000).toISOString();
  await writeFile(testFile,JSON.stringify(testState));
  await start();
  const limited=(await call("/auth/admin/login","POST",creds)).body.token;
  assert.ok((await call("/admin/settings","GET",null,limited)).body.renewalOnly);
  assert.equal((await call("/admin/products","GET",null,limited)).status,401);
  assert.equal((await call("/stores/"+pending.body.slug)).status,404);
  const expired=await (await browser.newContext()).newPage();
  await expired.goto(origin+"/admin.html");await expired.getByLabel("Email",{exact:true}).fill(creds.email);
  await expired.getByLabel("Password",{exact:true}).fill(creds.password);await btn(expired,"Sign in").click();
  await expired.getByRole("heading",{name:"Renew your plan"}).waitFor();await btn(expired,"Select Monthly").click();
  await expired.getByText(/Awaiting Executive approval.*Monthly.*1,200/).waitFor();
  const freshOwner=(await call("/auth/owner/login","POST",{email:executiveEmail,password:executivePassword})).body.token;
  const renewal=(await call("/owner/stores","GET",null,freshOwner)).body.find(s=>s.slug===pending.body.slug);
  assert.equal(renewal.requestedFee,1200);
  assert.equal((await call("/owner/stores/"+renewal.id,"PUT",{action:"Set plan",plan:"Monthly"},freshOwner)).status,204);
  const renewed=(await call("/auth/admin/login","POST",creds)).body.token;
  assert.equal((await call("/admin/settings","GET",null,renewed)).body.plan,"Monthly");
  console.log("PASS expired trial, renewal-only sign-in, fee selection, Executive approval and restored merchant access.");
  console.log(
    "PASS independent Pages Admin and mobile checkout with live stock, idempotent receipt, concurrent final unit, store isolation, approval and private-file restart recovery.",
  );
} finally {
  await browser?.close();
  await stop();
  web.close();
  web.closeAllConnections();
  await rm(dir, { recursive: true, force: true });
}
