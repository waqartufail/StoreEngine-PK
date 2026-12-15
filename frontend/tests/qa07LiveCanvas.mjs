import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {mkdir,writeFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {chromium} from "playwright-core";
const base="https://storeengine-dev-web.pages.dev",expected=process.env.QA_EXPECTED_RELEASE;
const results=[],fixtures=[];let browser,paid=0;
const run=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
function report(id,status,detail){results.push({id,status,detail});console.log("QA07_CANVAS "+JSON.stringify(results.at(-1)));}
async function check(id,fn){try{report(id,"Passed",await fn());return true;}catch(e){report(id,"Failed",String(e.message).split("\n")[0].slice(0,200));return false;}}
async function api(path,token,method="GET",body){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});assert.equal(r.status,200,method+" "+path+" HTTP "+r.status+(r.ok?"":" "+String((await r.json().catch(()=>null))?.message||"").slice(0,180)));return r.json();}
const response=(p,path,method="POST")=>p.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api"+path&&r.request().method()===method,{timeout:45000});
async function fixture(letter){const slug="qa07b-ci-"+run+"-"+letter,email=slug+"@example.com",password="Q!a9"+randomBytes(24).toString("hex");
 const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:"reduce"});p.setDefaultTimeout(30000);
 const f={slug,p,email,password,token:null};fixtures.push(f);
 await p.route("**/api/admin/subscription-payments",r=>{if(r.request().method()!=="GET"){paid++;return r.abort();}return r.continue();});
 await p.goto(base+"/admin.html");await p.getByRole("button",{name:/New here\? Create your store/}).click();await p.locator('select[name="businessCountry"]').selectOption("PK");
 for(const [k,v] of Object.entries({adminName:"QA07 Canvas CI",name:slug,slug,email,password}))await p.locator('input[name="'+k+'"]').fill(v);
 const signup=response(p,"/auth/signup");await p.locator("form button.cta").click();const registered=await signup;assert.equal(registered.status(),200,"Signup");assert.equal((await registered.json()).slug,slug);
 await p.goto(base+"/admin.html");await p.locator('input[name="email"]').fill(email);await p.locator('input[name="password"]').fill(password);
 const login=response(p,"/auth/admin/login");await p.getByRole("button",{name:"Sign in",exact:true}).click();const logged=await login;assert.equal(logged.status(),200,"Admin login");f.token=(await logged.json()).token;assert.ok(f.token);
 await p.getByRole("heading",{name:"Choose your Buildzy plan"}).waitFor({timeout:60000});assert.equal((await api("/admin/settings",f.token)).brand.slug,slug);return f;}
async function activate(f,name){await api("/admin/start-tier-trial",f.token,"POST",{name});await f.p.reload();await f.p.getByRole("heading",{name:"Admin dashboard",exact:true}).waitFor({timeout:60000});}


import {themes} from "../src/themes.js";
const id="ADM-R004-",all=["C01","C02","C03",...Array.from({length:10},(_,i)=>"T"+String(i+1).padStart(2,"0")),...Array.from({length:6},(_,i)=>"X"+String(i+1).padStart(2,"0"))];
async function runCase(k,fn){try{const d=await fn();report(id+k,d?.status||"Passed",d?.detail||d);return true;}catch(e){report(id+k,"Failed",String(e.message).split("\n").slice(0,5).join(" | ").slice(0,900));return false;}}
async function request(path,token,method="GET",body){return fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});}
const recovery=f=>api("/admin/design-recovery",f.token);
const settings=f=>api("/admin/settings",f.token);
const blockList=r=>r.draft?.layout?.canvas?.pages?.home?.blocks||[];
const studio=p=>p.getByRole("main",{name:"Buildzy Canvas",exact:true});
const tool=(p,type)=>p.locator('#bz-visual-toolbox button[data-canvas-block-type="'+type+'"]');
const status=(p,msg)=>p.locator(".bzVisualStatus").filter({hasText:msg}).waitFor({state:"visible"});
async function openCanvas(p){if(await studio(p).isVisible())return;await p.goto(base+"/admin.html#/admin#launchStudio");await p.getByRole("region",{name:"Buildzy Canvas",exact:true}).getByRole("button",{name:"Launch Studio",exact:true}).click();await studio(p).waitFor();}
async function saveDraft(p){const wait=response(p,"/admin/design-recovery","PUT");await p.locator(".bzVisualSaveTool").click();assert.equal((await wait).status(),200);await status(p,"Draft saved. Your live store is unchanged.");}
async function exitCanvas(p){await p.locator(".bzVisualExitTool").click();if(await p.getByRole("button",{name:"Discard edits",exact:true}).isVisible())await p.getByRole("button",{name:"Discard edits",exact:true}).click();await p.getByRole("region",{name:"Buildzy Canvas",exact:true}).waitFor();}
async function loginAgain(f){const p=await browser.newPage({viewport:{width:1280,height:900}});await p.goto(base+"/admin.html");await p.locator('input[name="email"]').fill(f.email);await p.locator('input[name="password"]').fill(f.password);const pending=response(p,"/auth/admin/login");await p.getByRole("button",{name:"Sign in",exact:true}).click();const r=await pending;assert.equal(r.status(),200);return {p,token:(await r.json()).token};}
let blockedWrites=0;
try{
 assert.match(expected||"",/^[a-f0-9]{40}$/);let ready=false;const deadline=Date.now()+600000;
 while(Date.now()<deadline){try{const r=await fetch(base+"/buildzy-release.json",{cache:"no-store",signal:AbortSignal.timeout(12000)});if(r.ok&&(await r.json()).commit===expected){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,15000));}
 assert.ok(ready,"Exact DEV deployment not ready");report("DEV-RELEASE","Passed",expected);
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 const a=await fixture("momentum");await activate(a,"Momentum");const p=a.p;
 const initial=await settings(a),baseline=await recovery(a);
 const productNames=["QA07B Tea Long "+("Organic harvest ".repeat(5)).trim(),"QA07B Green Tea","QA07B Black Tea"];
 for(const name of productNames)await api("/admin/products",a.token,"POST",{name,description:"Synthetic DEV Canvas fixture",category:"Tea",price:250,stock:5,weightKg:0.1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",imageUrl:"",published:true});
 const initialProducts=await api("/admin/products",a.token);assert.equal(initialProducts.length,3,"Expected exactly three fixture products");
 const png=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=32;c.height=32;const x=c.getContext("2d");x.fillStyle="#248965";x.fillRect(0,0,32,32);return c.toDataURL("image/png");});
 const gif="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
 let media;
 async function ensureMedia(){if(media)return media;const image=await api("/admin/media",a.token,"POST",{image:png,name:"qa07b-image.png"}),promo=await api("/admin/media",a.token,"POST",{promo:gif,name:"qa07b-promo.gif"});for(const [item,mime] of [[image,"image/png"],[promo,"image/gif"]]){assert.ok(item.url.startsWith(base+"/api/media/"));const r=await fetch(item.url);assert.equal(r.status,200);assert.match(r.headers.get("content-type")||"",new RegExp(mime));assert.ok((await r.arrayBuffer()).byteLength>0);}return media={image,promo};}

 await p.route("**/api/admin/brand",r=>{if(r.request().method()!=="GET"){blockedWrites++;return r.abort();}return r.continue();});
 await openCanvas(p);
 await runCase("T01",async()=>{assert.ok(await studio(p).isVisible());assert.ok(await p.locator(".bzVisualExitTool").isVisible());assert.equal(await p.locator(".merchantShell").isVisible(),false);await exitCanvas(p);assert.equal(await studio(p).count(),0);assert.ok(await p.getByRole("region",{name:"Buildzy Canvas",exact:true}).isVisible());assert.equal(JSON.stringify((await settings(a)).brand),JSON.stringify(initial.brand));await openCanvas(p);return "Momentum merchant opened fullscreen Canvas and exited to original Canvas launcher; published brand unchanged";});
 await runCase("C01",async()=>{const errors=[],onError=e=>errors.push(e.message);p.on("pageerror",onError);try{for(const width of [360,768,1280,1920]){await p.setViewportSize({width,height:900});for(const t of themes){await p.evaluate(t=>{document.documentElement.dataset.storeTheme=t.id;for(const [k,v] of Object.entries(t.vars))document.documentElement.style.setProperty("--"+k,v);},t);const m=await p.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll(".bzVisualStudio *")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>document.documentElement.clientWidth+2&&getComputedStyle(e).position!=="fixed"&&!e.closest(".bzVisualControlTree");}).slice(0,6).map(e=>({tag:e.tagName,cls:typeof e.className==="string"?e.className.slice(0,100):"",right:Math.round(e.getBoundingClientRect().right)}))}));assert.ok(m.scroll<=m.width+2,"Unintended overflow "+width+" "+JSON.stringify(m));}for(const label of ["Exit Studio","Desktop","Mobile","Business Templates","Preview","Save draft","Resume draft","Publish design"])assert.ok(await studio(p).getByRole("button",{name:label,exact:true}).isVisible(),"Missing "+label);await p.locator(".bzVisualExitTool").focus();await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>document.activeElement!==document.body));}assert.deepEqual(errors,[]);return "Four widths, all "+themes.length+" theme token sets, named toolbar controls and keyboard focus verified";}finally{p.off("pageerror",onError);await p.setViewportSize({width:1280,height:900});}});
 await runCase("C02",async()=>{
  const low=await fixture("launch");await activate(low,"Launch");
  assert.equal((await request("/admin/design-recovery",null)).status,401);
  assert.equal((await request("/admin/design-recovery",low.token,"PUT",{revision:0,library:[],draft:null})).status,403);
  const read=async(path,token)=>fetch(base+"/api"+path,{headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+token},signal:AbortSignal.timeout(25000)});
  assert.equal((await read("/admin/design-recovery",low.token)).status,403,"Launch must not access Canvas recovery");
  assert.equal((await api("/admin/settings",low.token)).brand.slug,low.slug);
  assert.equal((await api("/admin/settings",a.token)).brand.slug,a.slug);
  assert.notEqual(low.slug,a.slug);
  const ownDraft=await api("/admin/design-recovery",a.token);
  const other=await fixture("momentum-other");await activate(other,"Momentum");
  const otherInitial=await recovery(other);const otherTitle="QA07B separate tenant";
  const otherDraft=await api("/admin/design-recovery",other.token,"PUT",{revision:otherInitial.revision,library:[],draft:{layout:{canvas:{version:1,pages:{home:{layout:"flow",blocks:[{id:"control-other-tenant",type:"text",label:otherTitle,width:100,height:72}]}}}}}});
  assert.ok(blockList(otherDraft).some(b=>b.label===otherTitle));assert.deepEqual(await recovery(a),ownDraft);
  const query="/admin/design-recovery?store="+encodeURIComponent(other.slug);
  assert.deepEqual(await api(query,a.token),ownDraft,"Query cannot select a different tenant");
  assert.deepEqual(await api("/admin/design-recovery?store="+encodeURIComponent(a.slug),other.token),otherDraft);
  const otherProduct=await api("/admin/products",other.token,"POST",{name:"Other tenant only",description:"QA fixture",category:"Tea",price:300,stock:7,weightKg:0.1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",imageUrl:"",published:true});
  assert.ok(!(await api("/admin/products?store="+encodeURIComponent(other.slug),a.token)).some(x=>x.id===otherProduct.id));
  assert.deepEqual(await api("/admin/products",a.token),initialProducts);
  const access=await api("/admin/staff-access",a.token);
  const role=await api("/admin/staff-access",a.token,"PUT",{action:"SaveRole",revision:access.revision,confirm:true,name:"QA Canvas catalog only",permissions:["catalog.read"]});
  const roleId=role.roles.find(r=>r.name==="QA Canvas catalog only")?.id;assert.ok(roleId);
  const email=a.slug+"-staff@example.com",password="Q!a9"+randomBytes(24).toString("hex");
  const inv=await api("/admin/staff-access",a.token,"PUT",{action:"Invite",revision:role.revision,confirm:true,roleId,name:"QA Canvas restricted staff",email});
  const code=inv.invitation?.code,staffId=inv.staff.find(r=>r.email===email)?.id;assert.ok(code&&staffId,"Synthetic staff invite missing");
  const sp=await browser.newPage({viewport:{width:1280,height:900}});let staffToken;
  try{
   await sp.goto(base+"/admin.html");await sp.locator('input[name="email"]').fill(email);await sp.locator('input[name="password"]').fill(password);await sp.locator('input[name="inviteCode"]').fill(code);
   await sp.getByRole("button",{name:"Create invited staff sign-in",exact:true}).click();
   await sp.getByText("Staff sign-in created. Sign in with your invitation code.",{exact:true}).first().waitFor({timeout:45000});
   const login=response(sp,"/auth/admin/login");await sp.getByRole("button",{name:"Sign in",exact:true}).click();
   const rr=await login;assert.equal(rr.status(),200,"Actual DEV Firebase staff sign-in");staffToken=(await rr.json()).token;assert.ok(staffToken);
   const info=await api("/admin/settings",staffToken);assert.equal(info.staff,true);assert.equal(info.brand.slug,a.slug);assert.deepEqual(info.principal.permissions,["catalog.read"]);
   assert.equal((await request("/admin/design-recovery",staffToken,"PUT",{revision:ownDraft.revision,library:[],draft:null})).status,403);
   assert.equal((await read("/admin/design-recovery",staffToken)).status,403);
   assert.equal((await read("/admin/staff-access",staffToken)).status,403);
   assert.deepEqual(await api("/admin/design-recovery",a.token),ownDraft);
   assert.deepEqual((await settings(a)).brand,initial.brand);
   assert.deepEqual(await recovery(other),otherDraft);
   const current=await api("/admin/staff-access",a.token);
   await api("/admin/staff-access",a.token,"PUT",{action:"Revoke",revision:current.revision,confirm:true,staffId});
   const revoked=await read("/admin/settings",staffToken);assert.ok([401,403].includes(revoked.status),"Revoked staff session must be denied");
   return "Real DEV catalog-only staff login; anonymous, Launch and staff Canvas read/write denied; separate Momentum draft and product isolation including query spoof; revoked staff session denied";
  }finally{
   if(staffToken)await fetch(base+"/api/auth/admin/logout",{method:"POST",headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+staffToken},signal:AbortSignal.timeout(10000)}).catch(()=>{});
   const current=await api("/admin/staff-access",a.token).catch(()=>null);
   if(current&&current.staff.some(r=>r.id===staffId&&r.status!=="Revoked"))await api("/admin/staff-access",a.token,"PUT",{action:"Revoke",revision:current.revision,confirm:true,staffId});
   await sp.close();
  }
 });
 await runCase("T07",async()=>{const stage=p.locator(".bzVisualStage");for(const d of ["Mobile","Desktop"]){await studio(p).getByRole("button",{name:d,exact:true}).click();assert.equal(await stage.getAttribute("data-device"),d.toLowerCase());}await p.locator(".bzVisualPreviewTool").click();assert.equal(await p.locator(".bzVisualGrid").evaluate(e=>e.classList.contains("is-preview")),true);assert.equal(await p.locator("#bz-visual-toolbox").count(),0);await p.locator(".bzVisualPreviewTool").click();assert.ok(await p.locator("#bz-visual-toolbox").isVisible());return "Actual mobile/desktop preview and return to editor, editor-only controls hidden during preview";});
 const count=()=>p.locator(".bzVisualPage .bzVisualBlock[data-control-id]").count();
 const n=await count();let title="QA07B independent draft";
 await runCase("T02",async()=>{
  const before=await count();await tool(p,"text").click();assert.equal(await count(),before+1);
  const first=p.locator(".bzVisualPage .bzVisualBlock[data-selected=true]");await first.waitFor();const firstId=await first.getAttribute("data-control-id");
  await p.locator("#bz-visual-properties").getByRole("button",{name:"Style",exact:true}).click();await p.getByLabel("Width (%)",{exact:true}).fill("65");await p.getByLabel("Width (%)",{exact:true}).blur();assert.match(await first.getAttribute("style"),/65%/);
  const page=p.locator(".bzVisualPage");await tool(p,"button").dragTo(page,{targetPosition:{x:20,y:20}});assert.equal(await count(),before+2,"Toolbox drag must create a control");
  const selected=p.locator(".bzVisualPage .bzVisualBlock[data-selected=true]");const secondId=await selected.getAttribute("data-control-id");assert.ok(secondId&&secondId!==firstId);
  const resize=selected.getByRole("button",{name:"Resize control",exact:true});await resize.scrollIntoViewIfNeeded();const box=await resize.boundingBox();assert.ok(box);const previous=await selected.evaluate(e=>parseFloat(e.style.getPropertyValue("--bz-canvas-width")));await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2-55,box.y+box.height/2+25,{steps:8});await p.mouse.up();const current=await selected.evaluate(e=>parseFloat(e.style.getPropertyValue("--bz-canvas-width")));assert.ok(Number.isFinite(current)&&current<previous,"Pointer resize must reduce width");
  await p.getByRole("button",{name:"Delete control",exact:true}).click();assert.equal(await count(),before+1);
  await p.locator('[data-control-id="'+firstId+'"]').click({position:{x:12,y:12}});await p.getByRole("button",{name:"Delete control",exact:true}).click();assert.equal(await count(),before);
  return "Actual toolbox drag-and-drop, selection, properties resize, pointer resize and deletion verified on Canvas";
 });
 await runCase("T08",async()=>{const before=await count();await tool(p,"text").click();assert.equal(await count(),before+1);await p.locator(".bzVisualUndoTool").click();assert.equal(await count(),before);await p.locator(".bzVisualRedoTool").click();assert.equal(await count(),before+1);await p.locator(".bzVisualPage .bzVisualBlock[data-control-id]").last().click({position:{x:12,y:12}});await p.locator("#bz-visual-properties").getByRole("button",{name:"Content",exact:true}).click();await p.getByLabel("Title",{exact:true}).fill(title);await saveDraft(p);const saved=await recovery(a);assert.ok(blockList(saved).some(b=>b.type==="text"&&b.label===title));await exitCanvas(p);await openCanvas(p);await p.locator(".bzVisualResumeTool").click();await status(p,"Saved draft loaded.");assert.ok(await p.locator(".bzVisualPage").getByText(title,{exact:true}).count());assert.deepEqual(await recovery(a),saved);return "Undo/redo, actual draft save, exit, reopen and resume; saved title verified against API";});
 async function ensureIndependentDraft(){const current=await recovery(a);if(blockList(current).some(b=>b.label===title))return current;const r=await api("/admin/design-recovery",a.token,"PUT",{revision:current.revision,library:current.library,draft:{layout:{...(current.draft?.layout||{}),canvas:{version:1,pages:{home:{layout:"flow",blocks:[{id:"control-qa07b-independent",type:"text",label:title,text:"Independent persisted verification fixture",width:100,height:72}]}}}}}});assert.ok(blockList(r).some(b=>b.label===title));return r;}
 await runCase("X01",async()=>{
  const current=await ensureIndependentDraft(),files=await ensureMedia(),longText="QA07B "+("Independent persisted long content. ".repeat(30)).trim();
  const next=structuredClone(current.draft.layout);
  next.canvas.pages.home.blocks=blockList(current).filter(b=>b.id!=="control-qa07b-media-image"&&b.id!=="control-qa07b-media-promo");
  next.canvas.pages.home.blocks.find(b=>b.label===title).text=longText;
  next.canvas.pages.home.blocks.push({id:"control-qa07b-media-image",type:"image",label:"QA07B media image",image:files.image.url,alt:"QA fixture image",width:100,height:120},{id:"control-qa07b-media-promo",type:"hero",label:"QA07B media promo",media:files.promo.url,mediaKind:"gif",trigger:"click",width:100,height:180});
  const saved=await api("/admin/design-recovery",a.token,"PUT",{revision:current.revision,library:current.library,draft:{layout:next}});
  assert.equal(blockList(saved).find(b=>b.label===title).text,longText);assert.equal(blockList(saved).find(b=>b.id==="control-qa07b-media-image").image,files.image.url);assert.equal(blockList(saved).find(b=>b.id==="control-qa07b-media-promo").media,files.promo.url);
  const second=await loginAgain(a);try{assert.deepEqual(await api("/admin/design-recovery",second.token),saved);await openCanvas(second.p);await second.p.locator(".bzVisualResumeTool").click();await status(second.p,"Saved draft loaded.");assert.ok(await second.p.locator(".bzVisualPage").getByText(title,{exact:true}).count());assert.equal(await second.p.locator(".bzVisualPage").getByText(longText,{exact:true}).count(),1);await second.p.locator('img[src="'+files.image.url+'"]').first().waitFor();assert.deepEqual(await api("/admin/products",second.token),initialProducts);assert.equal((await api("/stores/"+a.slug,null)).products.length,3);assert.deepEqual((await settings(a)).brand,initial.brand);return "Independent new browser verifies actual three-product inventory, PNG/GIF media persisted and served, long text and saved draft; published brand unchanged";}finally{await request("/auth/admin/logout",second.token,"POST").catch(()=>{});await second.p.close();}
 });
 await runCase("X02",async()=>{
  const saved=await recovery(a);
  for(const body of [{revision:saved.revision,library:[],draft:{layout:null}},{revision:saved.revision,library:null,draft:null},{revision:"unknown",library:[],draft:null}]){const r=await request("/admin/design-recovery",a.token,"PUT",body);assert.ok([400,409].includes(r.status),"Invalid recovery accepted "+r.status);}
  for(const body of [{image:"data:image/png;base64,AAAA",name:"bad.png"},{image:"data:image/svg+xml;base64,PHN2Zz4=",name:"bad.svg"},{promo:"data:video/mp4;base64,AAAA",name:"bad.mp4"}]){const r=await request("/admin/media",a.token,"POST",body);assert.equal(r.status,400,"Malformed or unsupported media accepted");}
  const invalid=structuredClone(saved.draft?.layout||{canvas:{version:1,pages:{home:{blocks:[]}}}});invalid.canvas.pages.home.blocks=[{id:"control-qa07b-invalid",type:"image",image:"javascript:alert(1)",label:"Invalid media"},{id:"control-qa07b-rich",type:"text",label:"Unsafe content",text:"<!--buildzy-rich-v1--><p>Safe</p><script>alert(1)</script>"}];
  // The server normalizes invalid layout fields; test a separate tenant's draft, not the saved primary fixture.
  const isolated=await fixture("negative");await activate(isolated,"Momentum");const before=await recovery(isolated);
  const sanitized=await api("/admin/design-recovery",isolated.token,"PUT",{revision:before.revision,library:[],draft:{layout:invalid}});
  assert.equal(blockList(sanitized).find(b=>b.id==="control-qa07b-invalid")?.image,"");assert.ok(!/<script/i.test(blockList(sanitized).find(b=>b.id==="control-qa07b-rich")?.text||""));
  assert.deepEqual(await recovery(a),saved);const files=await ensureMedia();assert.equal((await fetch(files.image.url)).status,200);
  return "Malformed layout/library/revision and media API rejected; unsafe URL/script removed from isolated draft, valid media succeeds; primary draft unchanged";
 });
 await runCase("X04",async()=>{const saved=await ensureIndependentDraft();assert.ok(saved.draft);const second=await loginAgain(a);try{const r=await request("/admin/design-recovery",second.token,"PUT",{revision:saved.revision-1,library:saved.library,draft:{layout:saved.draft.layout}});assert.equal(r.status,409);assert.deepEqual(await recovery(a),saved);return "Independent authenticated session stale revision rejected 409; saved draft unchanged";}finally{await request("/auth/admin/logout",second.token,"POST").catch(()=>{});await second.p.close();}});
 await runCase("C03",async()=>{
  const saved=await ensureIndependentDraft();await p.reload();
  const route=async r=>r.request().method()==="GET"?r.fulfill({status:503,json:{message:"QA controlled recovery read unavailable"}}):r.continue();
  await p.route("**/api/admin/design-recovery",route);try{await openCanvas(p);await status(p,"QA controlled recovery read unavailable");assert.equal(await p.locator(".bzVisualResumeTool").isDisabled(),true);assert.deepEqual(await recovery(a),saved);}finally{await p.unroute("**/api/admin/design-recovery",route);}
  await exitCanvas(p);await openCanvas(p);await p.locator(".bzVisualResumeTool").click();await status(p,"Saved draft loaded.");assert.deepEqual(await recovery(a),saved);
  const empty=await fixture("empty");await activate(empty,"Momentum");await openCanvas(empty.p);assert.equal((await recovery(empty)).draft,null);assert.equal(await empty.p.locator(".bzVisualResumeTool").isDisabled(),true);assert.match(await empty.p.locator(".bzVisualResumeTool").getAttribute("title"),/No saved Canvas draft/);await exitCanvas(empty.p);
  return "Actual saved draft persists reload; controlled read 503 disables resume and shows error; reopen retry recovers same draft; fresh tenant empty state verified";
 });
 await runCase("T06",async()=>{
  await tool(p,"products").click();await p.getByLabel("Lazy loading",{exact:true}).check();const batch=p.getByLabel("Products per load",{exact:true});await batch.fill("2");await batch.blur();assert.equal(await batch.inputValue(),"2");
  const cards=p.locator(".bzVisualPage .bzCanvasCardGrid .bzCanvasProduct");await p.waitForFunction(()=>document.querySelectorAll(".bzVisualPage .bzCanvasCardGrid .bzCanvasProduct").length===2);assert.equal(await cards.count(),2);
  await p.locator(".bzVisualPage .bzCanvasCardGrid").getByRole("button",{name:"Load more products",exact:true}).click();await p.waitForFunction(()=>document.querySelectorAll(".bzVisualPage .bzCanvasCardGrid .bzCanvasProduct").length===3);assert.equal(await cards.count(),3);for(const name of productNames)assert.ok(await cards.filter({hasText:name}).count()>0,"Expected catalog product "+name);
  await saveDraft(p);const saved=await recovery(a);assert.ok(blockList(saved).some(b=>b.type==="products"&&b.productsPaging?.lazy===true&&b.productsPaging?.batch===2));assert.deepEqual(await api("/admin/products",a.token),initialProducts);
  return "Real three-product catalog renders two first, Load more renders third, all names verified; lazy batch=2 persisted, stock unchanged";
 });
 await runCase("X05",async()=>{await tool(p,"text").click();const saved=await recovery(a);let fault="503";const route=async r=>{if(r.request().method()!=="PUT")return r.continue();if(fault==="offline")return r.abort("failed");if(fault==="timeout")return r.abort("timedout");return r.fulfill({status:Number(fault),json:{message:"Controlled draft save fault "+fault}});};await p.route("**/api/admin/design-recovery",route);try{for(const x of ["503","429","409","offline","timeout"]){fault=x;await p.locator(".bzVisualSaveTool").click();await p.locator(".bzVisualStatus").waitFor();await p.waitForFunction(()=>!document.querySelector(".bzVisualSaveTool")?.disabled);assert.deepEqual(await recovery(a),saved);}}finally{await p.unroute("**/api/admin/design-recovery",route);}await saveDraft(p);assert.ok((await recovery(a)).revision>saved.revision);return "Controlled save 503/429/409/offline/timeout; no persisted change; actual retry succeeds";});
 assert.deepEqual((await settings(a)).brand,initial.brand);assert.deepEqual(await api("/admin/products",a.token),initialProducts);
}catch(e){report("DEV-SETUP","Failed",String(e.message).split("\n").slice(0,4).join(" | ").slice(0,900));}
finally{
 for(const k of all)if(!results.some(r=>r.id===id+k))report(id+k,"Not Run","Next Canvas coverage batch; not marked passed");
 for(const f of fixtures)if(f.token)await request("/auth/admin/logout",f.token,"POST").catch(()=>{});
 await browser?.close();if(paid||blockedWrites)report("DEV-SAFETY","Failed","Unexpected payment or live brand mutation blocked");
 await mkdir("qa-evidence",{recursive:true});await writeFile("qa-evidence/qa07-b-live-dev.json",JSON.stringify({release:expected,fixtures:fixtures.map(f=>f.slug),results},null,2));if(results.some(r=>["Failed","Blocked"].includes(r.status)))process.exitCode=1;
}
