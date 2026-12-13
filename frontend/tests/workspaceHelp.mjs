import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const b=await build({
 stdin:{contents:`
  import React from "react";
  import {createRoot} from "react-dom/client";
  import {Admin} from "./src/Management.jsx";
  import {Owner} from "./src/Accounts.jsx";
  import StaffWorkspace from "./src/StaffWorkspace.jsx";
  import "./src/style.css";
  const brand={slug:"help-test",name:"Help Test",theme:"royal",banner:"https://cdn.invalid/old-banner.jpg",logo:"https://cdn.invalid/old-logo.jpg",homepage:{}};
  const options={settings:{brand,config:{couriers:[],payments:[]},version:1},refresh:async()=>{},logout:()=>{}};
  const role=location.pathname;
  createRoot(document.getElementById("root")).render(role==="/executive"?<Owner {...options}/>:role==="/staff"?<StaffWorkspace session={{brand,principal:{id:1,name:"Employee",roleName:"Stock",permissions:["inventory.read"]}}} logout={()=>{}}/>:<Admin {...options}/>);
 `,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"help.js",
 loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},
 define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}
});
const js=b.outputFiles.find(x=>x.path.endsWith(".js")).text,css=b.outputFiles.find(x=>x.path.endsWith(".css")).text;
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/help.css"><script src="/help.js"></script>';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try{
 for(const width of [1360,390]){
  const ctx=await browser.newContext({viewport:{width,height:880},hasTouch:width<600,isMobile:width<600});
  const page=await ctx.newPage(),errors=[],requests=[];page.setDefaultTimeout(10000);page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack);});
  let providerUp=width>600,openAIKeyReady=true,poolMode=false;
  let executiveProbes=0,executiveStatusReads=0,designLimit="";
  await ctx.route("https://help.test/**",async route=>{
   const path=new URL(route.request().url()).pathname,method=route.request().method();
   if(["/admin","/executive","/staff"].includes(path))return route.fulfill({contentType:"text/html",body:html});
   if(path==="/help.js")return route.fulfill({contentType:"application/javascript",body:js});
   if(path==="/help.css")return route.fulfill({contentType:"text/css",body:css});
   if(path==="/api/admin/workspace-help"){
    if(method==="GET"&&poolMode)return route.fulfill({json:{aiAvailable:true,designAvailable:true,designProvider:"Provider pool",designProviders:[
     {id:"qwen",label:"Cloudflare Qwen",vision:true},{id:"gemini",label:"Google Gemini",vision:true},{id:"groq",label:"Groq",vision:false},{id:"openrouter",label:"OpenRouter",vision:false}
    ],referenceImageAvailable:true}});
    if(method==="GET")return route.fulfill({json:{aiAvailable:providerUp,designAvailable:providerUp&&openAIKeyReady,designProvider:"OpenAI",referenceWebAvailable:openAIKeyReady,referenceImageAvailable:providerUp&&openAIKeyReady}});
    if(method==="POST"){
     const body=route.request().postDataJSON();requests.push(body);
     if(poolMode&&body.mode==="design"){
      if(designLimit)return route.fulfill({json:{status:designLimit,answer:null}});
      assert.deepEqual(body.approvedDesignProviders,["qwen","gemini","groq","openrouter"]);
      if(body.question.includes("Nature Wala"))return route.fulfill({json:{status:"design-proposed",designProvider:"Google Gemini",proposal:{title:"Nature Wala Organic Store",palette:"natural",sections:[
       {type:"hero",label:"Organic living starts here"},{type:"shelf",label:"Shop the range"},{type:"text",label:"The Nature Wala story"}
      ]}}});
      return route.fulfill({json:{status:"design-proposed",designProvider:"Google Gemini",proposal:{title:"Cosmetic design from provider pool",palette:"warm",sections:[
       {type:"hero",label:"Everyday Glow"},{type:"shelf",label:"New Beauty"},{type:"text",label:"About our cosmetics"}
      ]}}});
     }
     if(body.mode==="design"&&body.question.includes("fail-demo"))return route.fulfill({json:{status:"design-provider-unavailable",answer:null}});
     if(body.referenceImage){
       assert.match(body.referenceImage,/^data:image\/jpeg;base64,/);
       return route.fulfill({json:{status:"design-proposed",designProvider:"OpenAI",referenceImageUsed:true,proposal:{title:"Reference-led tea design",palette:"editorial",
         header:{sticky:true,mega:true,departments:[{label:"Tea",categories:["Black Tea"]},{label:"Unmatched",categories:["Tea gifts"]}]},
         sections:[{type:"hero",label:"Tea for Winter"},{type:"tiles",label:"Shop tea",tiles:["Black Tea","Tea gifts"],portrait:true},{type:"shelf",label:"Latest tea"}]}}});
     }
     if(body.mode==="revise-design"){
       if(body.question==="Simulate unavailable revision")return route.fulfill({status:503,json:{message:"Offline"}});
       assert.equal(body.designContext.sections[0].label,"Tea for Quiet Mornings");
       return route.fulfill({json:{status:"design-revised",designProvider:"OpenAI",proposal:{...body.designContext,palette:"warm",sections:[
         {...body.designContext.sections[0],label:"Tea for Slow Evenings"},...body.designContext.sections.slice(1)
       ]}}});
     }
     if(body.mode==="design")return route.fulfill({json:{status:"design-proposed",designProvider:"OpenAI",proposal:{title:"Warm botanical tea store",palette:"natural",sections:[
       {type:"hero",label:"Tea for Quiet Mornings",text:"Make the first sip count."},
       {type:"shelf",label:"Loose Leaf Favourites",source:"tag",tag:"Loose Leaf",desktop:3,mobile:1,quickView:true},
       {type:"section",label:"Our Tea Ritual",text:"Brew one pot at a time."}
     ]}}});
     if(body.question==="Can I load an assortment sheet?")return route.fulfill({json:{status:"answered",answer:{title:"Import your assortment sheet",intro:"Use Product Addition to import your catalog.",steps:["Open Inventory tools and choose Upload CSV."],guideIds:["csv"],links:[]}}});
     if(body.question==="Which setting gets desktop hover?")return route.fulfill({json:{status:"answered",answer:{title:"Turn on hover for Quick Look",intro:"Use the selected card’s own settings.",steps:["Under Quick Look design, choose On hover on desktop."],guideIds:["card"],links:[]}}});
     if(body.question.includes("ulta.com")||body.question.includes("unknown-reference.com"))return route.fulfill({json:{status:"answered",answer:{title:"Please clarify only",intro:"Which part do you want to match?",steps:[],guideIds:[],links:[]}}});
     return route.fulfill({json:{answer:null,status:"unavailable"}});
    }
   }
   // The Executive fixture exercises primary-owner help and provider workflows.
   if(path==="/api/owner/access"&&method==="GET")return route.fulfill({json:{primary:true,permissions:[]}});
   if(path==="/api/owner/ai-provider"){
    if(method==="POST"){
     assert.deepEqual(route.request().postDataJSON(),{operation:"probe-design-pool",confirm:true,provider:"gemini"});
     executiveProbes+=1;
    }else executiveStatusReads+=1;
    return route.fulfill({json:{...(method==="POST"?{probe:"Passed"}:{}),tenantLimit:10,platformLimit:100,used:executiveProbes,designProvider:"Provider pool",designProviders:[
     {id:"qwen",label:"Cloudflare Qwen",vision:true,configured:true},
     {id:"gemini",label:"Google Gemini",vision:true,configured:true,last:{outcome:"Passed"}},
     {id:"groq",label:"Groq",vision:false,secret:"BUILDZY_GROQ_API_KEY"},
     {id:"openrouter",label:"OpenRouter",vision:false,secret:"BUILDZY_OPENROUTER_API_KEY"},
     {id:"openai",label:"OpenAI",vision:true,paid:true}
    ]}});
   }
   if(method!=="GET"){requests.push({unexpected:path});return route.fulfill({status:405,json:{}});}
   if(path==="/api/stores/help-test")return route.fulfill({json:{products:[{id:1,name:"Morning Blend",price:650,salePrice:650,category:"Black Tea",tags:["Loose Leaf"]}]}});
   if(path==="/api/admin/payment-gateway-catalog")return route.fulfill({json:{country:"PK",gateways:[]}});
   if(path==="/api/admin/google-merchant")return route.fulfill({json:{configured:false}});
   if(path==="/api/admin/google-catalog-sync")return route.fulfill({json:{connected:false,enabled:false,entries:[],eligible:[],revision:0}});
   if(path==="/api/admin/design-recovery")return route.fulfill({json:{revision:0,draft:null,library:[],versions:[]}});
   if(path==="/api/admin/launch-studio")return route.fulfill({json:{revision:0,status:"draft",products:[],existingCount:1,
     draft:{step:"business",identity:{name:"Help Test",title:"Help Test",industry:"Retail",intro:"",logo:""},flow:{},confirmation:{},auth:{},template:"current"}}});
   if(path==="/api/admin/templates")return route.fulfill({json:{rows:[]}});
   return route.fulfill({json:[]});
  });
  const button=(name,within=page)=>within.getByRole("button",{name,exact:true});
  const bubble=button("Buildzy Help"),dialog=page.getByRole("dialog",{name:"Buildzy Help Assistant"}),thread=dialog.getByRole("log");
  const question=()=>dialog.getByRole("textbox");
  const logo=async container=>{
    const mark=container.locator("svg.buildzyMark.bzHelpBrandLogo");
    await mark.waitFor();
    assert.equal(await mark.getAttribute("aria-hidden"),"true");
    const measured=await mark.boundingBox();
    assert.ok(measured.width>=24&&Math.abs(measured.width-measured.height)<1,"Logo must remain visible and square");
  };
  const ask=async text=>{await question().fill(text);await question().press("Enter");};
  async function guideAligned(title,screen,role="admin"){
   const heading=page.getByRole("heading",{level:1,name:title,exact:true});
   await heading.waitFor();
   const row=heading.locator(".."),menuButton=row.getByRole("button",{name:/Manual Guide/});
   await menuButton.waitFor();
   assert.equal(await page.getByRole("button",{name:/Manual Guide/}).count(),1);
   const left=await heading.boundingBox(),right=await menuButton.boundingBox();
   assert.ok(left.x+left.width<=right.x,"Guide belongs right of the heading");
   assert.ok(Math.abs(left.y+left.height/2-(right.y+right.height/2))<3,"Guide shares the heading row");
   await page.evaluate(()=>{window.open=url=>{window.__openedManual=url;return {};};});
   await menuButton.click();await row.getByRole("button",{name:"Open ↗",exact:true}).click();
   const opened=new URL(await page.evaluate(()=>window.__openedManual));
   assert.equal(opened.searchParams.get("manual"),screen);
   assert.equal(opened.searchParams.get("role"),role);
   if(await menuButton.getAttribute("aria-expanded")==="true")await menuButton.click();
  }
  await page.goto("https://help.test/admin?manual-test=1#announcement");
  await guideAligned("Announcement Bar","announcement");
  await page.getByRole("tab",{name:"Header Designer",exact:true}).click();
  await guideAligned("Header Designer","headerDesigner");
  await page.goto("https://help.test/executive?manual-test=1");
  await guideAligned("Store approvals","Approvals","owner");
  await page.goto("https://help.test/admin#dashboard");
  await guideAligned("Admin dashboard","dashboard");
  await logo(bubble);await bubble.click();await dialog.waitFor();await logo(dialog);
  assert.equal(await question().evaluate(el=>el.ownerDocument.activeElement===el),true);
  const dims=await dialog.boundingBox();assert.ok(dims.x>=0&&dims.y>=0&&dims.x+dims.width<=width+1);
  await button("Guide me on this screen",dialog).click();await thread.getByRole("heading",{name:"Read your dashboard"}).waitFor();
  await dialog.getByLabel("Language").selectOption("roman");
  await ask("CSV se bulk upload kaise karun?");
  await thread.getByText(/Choose product CSV ke baad Upload CSV/).waitFor();
  assert.equal(requests.length,0,"Matching without consent stays local");
  await ask("password: customer-secret");
  await thread.getByText(/Private details hata kar/).waitFor();
  assert.equal(await thread.getByText(/customer-secret/).count(),0);
  await ask("How do I knit socks?");
  await thread.getByText(/verified guide nahi mili/).waitFor();
  await dialog.getByLabel("Language").selectOption("en");
  const referenceQuestion=String.raw`I want to make my store like this https\://www\.sephora.com/`;
  await ask(referenceQuestion);
  await thread.getByRole("heading",{name:"Sephora-inspired beauty storefront"}).waitFor();
  await thread.getByText(/In Product-card badges, add a label/).waitFor();
  assert.equal(await thread.getByRole("heading",{name:"Store",exact:true}).count(),0);
  assert.equal(await thread.getByRole("link",{name:"Sephora storefront"}).getAttribute("href"),"https://www.sephora.com/");
  assert.equal(requests.length,0,"Reference guides are available without AI consent");
  await ask("I want to make my store like https://example.org/");
  await thread.getByText(/I haven’t inspected this URL/).waitFor();
  if(providerUp){
   await dialog.getByText(/AI is off/).waitFor();
   await question().fill("Can I load an assortment sheet?");
   await dialog.getByLabel("Use AI for this chat").check();
   await dialog.getByText("Buildzy AI is on.").waitFor();
   await question().press("Enter");
   await thread.getByText("AI answer · Based on Buildzy guides").waitFor();
   await thread.getByText("Open Inventory tools and choose Upload CSV.").waitFor();
   assert.deepEqual(requests,[{question:"Can I load an assortment sheet?",previous:"I want to make my store like https://example.org/",screen:"dashboard",language:"en",confirm:true}]);
   await question().fill("How do I set up payments?");
   assert.equal(await dialog.getByLabel("Use AI for this chat").isChecked(),true);await question().press("Enter");
   await thread.getByText(/AI wasn’t available/).waitFor();
   await thread.getByRole("heading",{name:"Set up a payment method"}).waitFor();
  }else {
   await dialog.getByText(/Buildzy AI is unavailable here/).waitFor();
   assert.equal(await dialog.getByLabel("Use AI for this chat").count(),0);
  }
  const ultaQuestion=String.raw`Mujhe is jesa Store bnana he https\://www\.ulta.com/ kse bnao`;
  const unknownRoman=ultaQuestion.replace("ulta","unknown-reference");
  await button("Clear chat",dialog).click();
  await dialog.getByLabel("Language").selectOption("roman");
  if(providerUp)await dialog.getByLabel("Is chat ke liye AI use karein").check();
  await ask(ultaQuestion);
  const ultaAnswer=thread.locator("article").filter({has:page.getByRole("heading",{name:"Ulta jaisi beauty homepage Buildzy mein"})});
  await ultaAnswer.waitFor();
  assert.equal(await ultaAnswer.locator("li").count(),6);
  if(providerUp)await ultaAnswer.getByText(/AI ne kaam ke design steps nahi diye/).waitFor();
  await ultaAnswer.getByText(/Usi row ki doosri taraf Button/).waitFor();
  assert.equal(await ultaAnswer.getByRole("link",{name:"Ulta Beauty homepage"}).getAttribute("href"),"https://www.ulta.com/");
  await ask(unknownRoman);
  const generic=thread.locator("article").filter({has:page.getByRole("heading",{name:"Reference design Canvas mein banayein"})});
  await generic.waitFor();
  assert.equal(await generic.locator("li").count(),6);
  await generic.getByText(/Is URL ko inspect nahi kiya/).waitFor();
  assert.equal(await thread.getByText("Please clarify only").count(),0);
  await dialog.getByLabel("Language").selectOption("en");
  await button("Clear chat",dialog).click();await ask("How do I drag controls onto a blank page in Canvas?");
  await thread.getByRole("heading",{name:"Build and publish a page in Canvas"}).waitFor();
  await button("Open this screen",dialog).click();
  await page.getByRole("main",{name:"Buildzy Canvas"}).waitFor();assert.equal(await bubble.count(),1);await logo(bubble);
  await bubble.click();await dialog.getByText("Buildzy Canvas",{exact:true}).waitFor();
  if(providerUp){
   await page.getByRole("main",{name:"Buildzy Canvas"}).getByLabel("Page",{exact:true}).selectOption("product");
   await question().fill("Which setting gets desktop hover?");
   await dialog.getByLabel("Use AI for this chat").check();
   await question().press("Enter");
   await thread.getByRole("heading",{name:"Turn on hover for Quick Look"}).waitFor();
   assert.equal(requests.at(-1).page,"product");assert.equal(requests.at(-1).screen,"canvas");
   await dialog.getByLabel("Use AI for this chat").uncheck();
  }
  await ask("How do I add alternative text?");
  await thread.getByText(/use Exit Studio before switching/).waitFor();
  await question().press("Escape");await dialog.waitFor({state:"hidden"});
  assert.equal(await bubble.evaluate(el=>el===document.activeElement),true);
  // From signed-in Admin, request a plan, preview its manual steps, then load real editable controls.
  await page.goto("https://help.test/admin#dashboard");
  await bubble.click();
  if(providerUp)await dialog.getByLabel("Use AI for this chat").check();
  const designPrompt=providerUp?"Build a warm tea store with a hero and Loose Leaf shelf":ultaQuestion;
  const expectedHero=providerUp?"Tea for Quiet Mornings":"Discover your next beauty favourite";
  await question().fill(designPrompt);await button("Generate Home draft",dialog).click();
  await thread.getByText(providerUp?"AI-generated Home proposal":"Reviewed Home starter · Not AI-generated",{exact:true}).waitFor();
  await thread.getByText("Build it yourself · Steps",{exact:true}).click();
  await thread.getByText(/Check Desktop and Mobile preview/).waitFor();
  if(providerUp)assert.equal(requests.at(-1).mode,"design");
  await button("Open editable draft in Canvas",dialog).click();
  const canvas=page.getByRole("main",{name:"Buildzy Canvas"});
  await canvas.getByText(/Editable Home draft loaded/).first().waitFor();
  await canvas.getByText(expectedHero,{exact:true}).first().waitFor();
  await button("Undo",canvas).click();
  await canvas.getByText(expectedHero,{exact:true}).first().waitFor({state:"hidden"});
  await button("Redo",canvas).click();
  await canvas.getByText(expectedHero,{exact:true}).first().waitFor();
  assert.equal(await button("Save draft",canvas).isEnabled(),true);
  providerUp=true;
  await page.goto("https://help.test/admin?designer=1#dashboard");
  const rail=page.getByRole("complementary",{name:"Administration"}),mainNav=rail.locator("#merchant-navigation");
  const studioGroup=mainNav.locator('.merchantNavGroup[data-module="launch"]');
  const toggle=button("Launch Studio",studioGroup),menu=studioGroup.locator("#merchant-launch-tools");
  async function showAdminMenu(){
    const mobileToggle=button("Toggle admin menu",rail);
    if(await mobileToggle.isVisible()&&await mobileToggle.getAttribute("aria-expanded")!=="true")await mobileToggle.click();
  }
  async function chooseStudio(name){await showAdminMenu();await button(name,menu).click();}
  await showAdminMenu();
  assert.equal(await toggle.getAttribute("aria-expanded"),"false");
  assert.equal(await menu.count(),0);
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-expanded"),"true");
  assert.deepEqual(await menu.getByRole("button").allTextContents(),["Buildzy AI","Buildzy Canvas","Buildzy Design Journey"]);
  assert.equal(await page.getByRole("navigation",{name:"Launch Studio tools"}).count(),0);
  await toggle.click();
  assert.equal(await menu.count(),0);
  await toggle.click();
  await chooseStudio("Buildzy Canvas");
  assert.equal(await menu.locator("button").filter({hasText:"Buildzy Canvas"}).getAttribute("aria-pressed"),"true");
  const launchCanvas=page.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true});
  await launchCanvas.click();
  await canvas.waitFor();
  assert.equal(await rail.isVisible(),false);
  await button("Exit Studio",canvas).click();
  await rail.waitFor();
  await chooseStudio("Buildzy Design Journey");
  await page.getByRole("heading",{name:"Tell us about your business"}).waitFor();
  assert.equal(await menu.locator("button").filter({hasText:"Buildzy Design Journey"}).getAttribute("aria-pressed"),"true");
  assert.equal(await launchCanvas.isVisible(),false);
  await chooseStudio("Buildzy AI");
  const studio=page.getByRole("region",{name:"Design Store with AI",exact:true});
  const prompt=studio.getByRole("textbox",{name:"Describe your store"});
  assert.equal(await prompt.evaluate(el=>el.rows),3);
  assert.equal(await studio.getByRole("button",{name:"Back to Launch Studio"}).count(),0);
  const promptField=studio.locator(".bzAIPromptField");
  assert.equal(await promptField.getByRole("textbox",{name:"Describe your store"}).count(),1);
  const referenceSettings=promptField.getByText("Reference & language",{exact:true});
  assert.equal(await referenceSettings.count(),1);
  const fieldBox=await promptField.boundingBox(),referenceBox=await referenceSettings.boundingBox();
  assert.ok(referenceBox.x>=fieldBox.x&&referenceBox.x+referenceBox.width<=fieldBox.x+fieldBox.width
    &&referenceBox.y>=fieldBox.y&&referenceBox.y+referenceBox.height<=fieldBox.y+fieldBox.height,
    "Reference & language is visible inside the prompt frame");
  const firstPreview=studio.getByRole("region",{name:"Scrollable storefront canvas"});
  const firstBox=await firstPreview.boundingBox(),promptBox=await prompt.boundingBox();
  assert.ok(promptBox.y>firstBox.y+firstBox.height-1,"Prompt is docked beneath the full-width preview");
  assert.ok(firstBox.width>promptBox.width,"Preview receives at least as much width as the prompt");
  assert.ok(firstBox.height>=350,"Preview retains a large viewport on desktop and mobile");
  assert.equal(await menu.locator("button").filter({hasText:"Buildzy AI"}).getAttribute("aria-pressed"),"true");
  await prompt.fill("A draft to keep while switching tools.");
  await chooseStudio("Buildzy Canvas");
  await launchCanvas.waitFor();
  assert.equal(await studio.isVisible(),false);
  await chooseStudio("Buildzy AI");
  assert.equal(await prompt.inputValue(),"A draft to keep while switching tools.");
  const failedBrief="Build my store like https://www.junaidjamshed.com/; fail-demo";
  await prompt.fill(failedBrief);
  await button("Generate design",studio).click();
  await studio.getByText(/No starter was substituted/).waitFor();
  assert.equal(await prompt.inputValue(),failedBrief);
  assert.equal(await studio.getByTestId("last-design-prompt").textContent(),failedBrief);
  assert.equal(await studio.getByText("Reviewed starter · Not AI-generated",{exact:true}).count(),0);
  await button("Use reviewed starter instead (not AI)",studio).click();
  await studio.getByText("Reviewed starter · Not AI-generated",{exact:true}).waitFor();
  page.once("dialog",dialog=>dialog.accept());await button("Start over",studio).click();
  const fullBrief="Create a tea shop with a welcoming hero and shelves. ".repeat(60).slice(0,2988)+"Ending note.";
  assert.equal(fullBrief.length,3000);await prompt.fill(fullBrief);
  assert.equal(await prompt.evaluate(el=>el.maxLength),3000);
  await studio.getByText("3000/3000",{exact:true}).waitFor();
  const form=studio.getByRole("button",{name:"Generate design",exact:true});
  await form.click();
  const designPreview=studio.getByRole("region",{name:"Design preview",exact:true});
  await designPreview.getByRole("heading",{name:"Tea for Quiet Mornings",exact:true}).waitFor();
  await designPreview.getByText("Morning Blend",{exact:true}).waitFor();
  await designPreview.getByText("AI-generated · OpenAI",{exact:true}).waitFor();
  assert.equal(requests.at(-1).question,fullBrief);
  assert.equal(await studio.getByTestId("last-design-prompt").textContent(),fullBrief);
  const dock=studio.locator(".bzAIChatDock");
  const beforeDock=await dock.boundingBox();
  await firstPreview.evaluate(el=>el.scrollTop=el.scrollHeight);
  assert.equal((await dock.boundingBox()).y,beforeDock.y,"Preview scroll leaves the prompt in place");
  await button("Mobile",designPreview).click();
  const mobileFrame=designPreview.getByLabel("Mobile storefront preview", {exact:true});
  assert.ok((await mobileFrame.boundingBox()).width<=392);
  await button("Desktop",designPreview).click();
  const revision=studio.getByRole("textbox",{name:"What would you like to change?"});
  await revision.fill("Simulate unavailable revision");
  await button("Update design",studio).click();
  await studio.getByText(/Your current preview is unchanged/).waitFor();
  await designPreview.getByRole("heading",{name:"Tea for Quiet Mornings",exact:true}).waitFor();
  assert.equal(await studio.getByTestId("last-design-prompt").textContent(),"Simulate unavailable revision");
  await revision.fill("Warm palette and hero title Tea for Slow Evenings.");
  await button("Update design",studio).click();
  await designPreview.getByRole("heading",{name:"Tea for Slow Evenings",exact:true}).waitFor();
  await designPreview.getByRole("heading",{name:"Loose Leaf Favourites",exact:true}).waitFor();
  assert.equal(await studio.getByTestId("last-design-prompt").textContent(),"Warm palette and hero title Tea for Slow Evenings.");
  const history=studio.locator(".bzAIHistory");
  await history.locator("summary").click();
  assert.equal(await history.getByRole("list",{name:"Prompt history"}).getByRole("listitem").count(),3);
  await button("Use this prompt",history.getByRole("listitem").last()).click();
  assert.equal(await revision.inputValue(),fullBrief);
  await history.locator("summary").click();
  await button("Undo last change",studio).click();
  await designPreview.getByRole("heading",{name:"Tea for Quiet Mornings",exact:true}).waitFor();
  await button("Open in Canvas",studio).click();
  await canvas.getByText(/Editable Home draft loaded/).first().waitFor();
  await canvas.getByText("Tea for Quiet Mornings",{exact:true}).first().waitFor();
  await page.goto("https://help.test/admin?reference=1#launchStudioAI");
  await studio.waitFor();
  assert.equal(await menu.locator("button").filter({hasText:"Buildzy AI"}).getAttribute("aria-pressed"),"true");
  await studio.getByText("Reference & language",{exact:true}).click();
  const upload=studio.getByLabel("Upload a reference screenshot",{exact:true});
  await upload.setInputFiles({name:"example.png",mimeType:"image/png",buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEUlEQVR4nGP49e0NHDEQxwEAptAtwW60ukoAAAAASUVORK5CYII=","base64")});
  await studio.getByAltText("Attached reference screenshot").waitFor();
  await studio.getByRole("textbox",{name:"Describe your store"}).fill("Build a tea shop like https://any-shop.example/. Use my screenshot.");
  await form.click();
  await designPreview.getByRole("heading",{name:"Reference-led tea design"}).waitFor();
  await designPreview.getByText(/Needs catalog mapping: Tea gifts/).waitFor();
  const draftNav=designPreview.getByRole("navigation",{name:"Draft navigation"});
  await draftNav.getByText("Tea ▾",{exact:true}).waitFor();
  assert.equal(await draftNav.getByText("Unmatched",{exact:false}).count(),0);
  assert.equal(await designPreview.locator('img[src*="cdn.invalid"]').count(),0);
  assert.match(requests.at(-1).referenceImage,/^data:image\/jpeg;base64,/);
  page.once("dialog",dialog=>dialog.accept());
  await button("Open in Canvas",studio).click();
  await canvas.getByText(/Header and navigation updated in this draft/).first().waitFor();
  await canvas.getByText("Tea for Winter",{exact:true}).first().waitFor();

  openAIKeyReady=false;
  await page.goto("https://help.test/admin?openai=unconfigured#launchStudioAI");
  await studio.getByText(/OpenAI isn’t connected for Buildzy Design/).waitFor();
  await studio.getByRole("textbox",{name:"Describe your store"}).fill("Build a shop guided by https://www.junaidjamshed.com/");
  assert.equal(await button("Generate design",studio).isDisabled(),true);
  assert.equal(await button("Use reviewed starter instead (not AI)",studio).isEnabled(),true);
  poolMode=true;
  await page.goto("https://help.test/admin?pool=1#launchStudioAI");
  await studio.getByText("Generate sends your prompt to third-party AI providers as needed, not your store records. Ctrl/⌘ + Enter to send.",{exact:true}).waitFor();
  const cosmeticBrief="I have cosmetic store i want to design the store unique style";
  await studio.getByRole("textbox",{name:"Describe your store"}).fill(cosmeticBrief);
  await button("Generate design",studio).click();
  await designPreview.getByRole("heading",{name:"Cosmetic design from provider pool",exact:true}).waitFor();
  assert.equal(await studio.getByTestId("last-design-prompt").textContent(),cosmeticBrief);
  assert.equal(await studio.getByText("AI-generated design",{exact:true}).count(),1,"No provider-switch popup");
  const naturePrompt="Mera Organic Products ka store he Nature Wala k naam se us k liye mujhe unique design bnana he store ka";
  await page.goto("https://help.test/admin?pool=quota#launchStudioAI");
  await studio.getByText("Generate sends your prompt to third-party AI providers as needed, not your store records. Ctrl/⌘ + Enter to send.",{exact:true}).waitFor();
  const natureInput=studio.getByRole("textbox",{name:"Describe your store"});
  for(const [code,copy] of [["design-store-limit",/This store reached its daily AI design request limit/],
      ["design-platform-limit",/Buildzy reached its shared daily AI provider limit/],["design-minute-limit",/Wait up to 60 seconds/]]){
    designLimit=code;
    await natureInput.fill(naturePrompt);
    await button("Generate design",studio).click();
    await studio.getByText(copy).waitFor();
    assert.equal(await natureInput.inputValue(),naturePrompt);
    assert.equal(await studio.getByTestId("last-design-prompt").textContent(),naturePrompt);
  }
  designLimit="";
  await button("Generate design",studio).click();
  await designPreview.getByRole("heading",{name:"Nature Wala Organic Store",exact:true}).waitFor();
  poolMode=false;
  await page.goto("https://help.test/executive");await logo(bubble);await bubble.click();await button("Guide me on this screen",dialog).click();
  await thread.getByRole("heading",{name:"Stores & approvals"}).waitFor();
  await ask("Where are global markets?");await button("Open this screen",dialog).click();
  await page.getByRole("heading",{name:"Global Markets",exact:true}).first().waitFor();
  const executiveToggle=button("Toggle Executive menu");
  if(await executiveToggle.isVisible()&&await executiveToggle.getAttribute("aria-expanded")!=="true")await executiveToggle.click();
  await page.getByRole("button",{name:"AI provider",exact:true}).click();
  const providers=page.getByRole("list",{name:"Buildzy Design providers"});
  await providers.waitFor();
  const providerRows=providers.getByRole("listitem");
  assert.equal(await providerRows.count(),5);
  const qwen=providers.getByRole("button",{name:"Test Cloudflare Qwen"});
  const gemini=providers.getByRole("button",{name:"Test Google Gemini"});
  const qBox=await qwen.boundingBox(),gBox=await gemini.boundingBox();
  assert.ok(Math.abs(qBox.x-gBox.x)<1&&Math.abs(qBox.width-gBox.width)<1,"Test actions share a column");
  assert.equal(await providers.getByRole("button").count(),2);
  await providerRows.nth(3).getByText("BUILDZY_OPENROUTER_API_KEY").waitFor();
  const listFits=await providers.evaluate(el=>el.scrollWidth<=el.clientWidth+1);
  assert.ok(listFits,"Provider rows and secret names fit the viewport");
  page.once("dialog",dialog=>dialog.accept());
  await gemini.click();
  await providerRows.nth(1).getByRole("status").getByText("Connection: Passed").waitFor();
  assert.equal(await providerRows.nth(0).getByRole("status").count(),0);
  await page.getByText("Daily tenant quota: 10 · Platform usage: 1/100",{exact:true}).waitFor();
  assert.equal(executiveProbes,1);
  assert.equal(executiveStatusReads,1,"A successful probe does not make a separate status request");
  await page.goto("https://help.test/staff");await logo(bubble);await bubble.click();await button("Guide me on this screen",dialog).click();
  await thread.getByRole("heading",{name:"Inventory",exact:true}).waitFor();
  await ask("How do I configure a payment gateway?");await thread.getByText(/couldn’t find a verified guide/).waitFor();
  assert.equal(await dialog.getByLabel("Use AI for this chat").count(),0);
  providerUp=true;
  await page.goto("https://help.test/admin?merchant-help=1#dashboard");
  await bubble.click();
  await dialog.getByLabel("Language").selectOption("roman");
  await ask("Step by step btao me apni application se Google Merchent kese connect karu");
  const verifiedFeed=thread.getByRole("heading",{name:"Google Merchant Center: upload your product feed",exact:true}).locator("..");
  await verifiedFeed.waitFor();
  assert.equal(await verifiedFeed.getByRole("listitem").count(),5);
  await verifiedFeed.getByText(/Download product feed dabayein/).waitFor();
  await verifiedFeed.getByText(/Add products from a file/).waitFor();
  assert.equal(await verifiedFeed.getByRole("link",{name:"Open Google Merchant Center"}).getAttribute("href"),"https://merchants.google.com/");
  const requestsBeforeGuide=requests.length;
  await dialog.getByLabel("Language").selectOption("en");
  await dialog.getByLabel("Use AI for this chat").check();
  await ask("API se connect karun?");
  const verifiedApi=thread.getByRole("heading",{name:"Google Merchant Center: connect for automatic updates",exact:true}).locator("..");
  await verifiedApi.getByText(/Save connection/).waitFor();
  await verifiedApi.getByText(/Sync selected products/).waitFor();
  await verifiedApi.getByText(/Enable scheduled updates/).waitFor();
  assert.equal(requests.length,requestsBeforeGuide,"Verified setup steps are not replaced with model guesses");
  await verifiedApi.getByRole("button",{name:"Open this screen"}).click();
  await page.getByRole("heading",{name:"Google Merchant Center direct API",exact:true}).waitFor();
  await page.getByRole("button",{name:"Save connection",exact:true}).waitFor();
  await page.getByRole("heading",{name:"Automatic Google catalog updates",exact:true}).waitFor();
  await bubble.click();
  const aiConsentAtPresent=dialog.getByLabel("Use AI for this chat");
  await aiConsentAtPresent.waitFor();
  const beforeOtherIntegrations=requests.length;
  for(const [prompt,title,step] of [
   ["Safepay connect kaise karun?","Set up Safepay",/Test saved connection/],
   ["Stripe connect kaise karun?","Set up Stripe",/does not enable automatic checkout/],
   ["DHL connect kaise karun?","Set up DHL Express",/tracking; it cannot book a shipment/],
   ["Meta Ads connect karna hai","Connect Google Ads or Meta Ads for spend reporting",/Sync Now/],
   ["Facebook catalog connect karna hai","Connect Facebook & Instagram",/Meta catalog ID/],
   ["Connect Vonage SMS","Connect Vonage for store SMS",/Enable merchant provider/],
   ["How to connect a bank API?","Connect a bank API for payout matching",/Approved API base URL/],
   ["Configure a webhook","Connect a webhook endpoint",/Send test/],
  ]){
   await ask(prompt);
   const help=thread.getByRole("heading",{name:title,exact:true}).locator("..");
   await help.getByText(step).waitFor();
   await help.getByRole("button",{name:"Open this screen"}).waitFor();
  }
  assert.equal(requests.length,beforeOtherIntegrations,"Verified connectivity guides also work with provider AI enabled");
  const safeGuide=thread.getByRole("heading",{name:"Set up Safepay",exact:true}).locator("..");
  await safeGuide.getByRole("button",{name:"Open this screen"}).click();
  await page.getByRole("heading",{name:"Payment Gateways",level:1,exact:true}).waitFor();
  await page.getByRole("heading",{name:"Custom API providers",exact:true}).waitFor();

  assert.deepEqual(errors,[]);assert.ok(!requests.some(r=>r.unexpected));
  console.log(`Buildzy Help Admin, Canvas, Executive and Staff at ${width}px passed`);
  await ctx.close();
 }
}finally{await browser.close();}
