import test from "node:test";import assert from "node:assert/strict";import {DatabaseSync} from "node:sqlite";import {aiCenter,commerceInsights,shopRecommendations,shopperEnabled,supportAIReply,supportAIEnabled,workspaceHelpAI,aiProviderStatus} from "./aiCenter.mjs";
class DB{constructor(){this.sql=new DatabaseSync(":memory:");}prepare(s){const self=this;const wrap=a=>({read:/^SELECT /i.test(s),bind(...b){return wrap(b);},async run(){return {meta:self.sql.prepare(s).run(...a)};},async first(){return self.sql.prepare(s).get(...a)||null;}});return wrap([]);}async batch(rows){this.sql.exec("BEGIN");try{const out=[];for(const r of rows)out.push(r.read?{results:[await r.first()]}:await r.run());this.sql.exec("COMMIT");return out;}catch(e){this.sql.exec("ROLLBACK");throw e;}}}
test("draft provider is opt-in, tenant scoped, bounded and never receives workspace data",async()=>{const db=new DB(),now=Date.UTC(2026,11,10),shop={id:1,products:[],orders:[{customerName:"PRIVATE"}]},other={id:2,products:[],orders:[]};let calls=0;const env={DB:db,AI_CENTER_ENABLED:"true",AI_CENTER_MODEL:"@cf/test/model",AI_CENTER_DAILY_LIMIT:"1",AI_CENTER_PLATFORM_DAILY_LIMIT:"2",AI:{run:async(model,input)=>{calls++;assert.equal(model,"@cf/test/model");assert.ok(!JSON.stringify(input).includes("PRIVATE"));assert.equal(input.messages[1].content,"Tea, 100 g");return {response:"Draft tea description"};}}};const gen={operation:"generate",task:"product",language:"English",facts:"Tea, 100 g",confirm:true};try{assert.equal((await aiCenter(env,shop,"GET",{},now)).enabled,false);await assert.rejects(()=>aiCenter(env,shop,"POST",gen,now));await aiCenter(env,shop,"POST",{operation:"policy",enabled:true,revision:0,confirm:true},now);assert.equal((await aiCenter(env,shop,"POST",gen,now)).draft,"Draft tea description");await assert.rejects(()=>aiCenter(env,shop,"POST",gen,now),e=>e.status===429);await assert.rejects(()=>aiCenter(env,other,"POST",gen,now),e=>e.status===403);assert.equal(calls,1);await aiCenter(env,other,"POST",{operation:"policy",enabled:true,revision:0,confirm:true},now);await aiCenter(env,other,"POST",gen,now);assert.equal(calls,2);assert.equal((await aiCenter(env,shop,"GET",{},now)).used,1);await aiCenter(env,shop,"POST",{operation:"policy",enabled:false,revision:1,confirm:true},now);await assert.rejects(()=>aiCenter(env,shop,"POST",gen,now));}finally{db.sql.close();}});
test("historical insights exclude pending, cancelled, unpaid and current partial day",()=>{const now=Date.UTC(2026,11,10),o={createdAt:new Date(now-86400000).toISOString(),status:"Delivered",isCod:true,total:250,items:[]};const v=commerceInsights({products:[],orders:[o,{...o,status:"Cancelled"},{...o,isCod:false},{...o,createdAt:new Date(now).toISOString()}]},now);assert.equal(v.orders,1);assert.equal(v.orderValue,250);assert.equal(v.estimated14DayOrderValue,125);assert.equal(v.sufficientHistory,false);});

test("shopping assistant consent and bounded catalog output",async()=>{const db=new DB(),shop={id:1,products:[],orders:[]},now=Date.now();let calls=0;const env={DB:db,AI_CENTER_ENABLED:"true",AI_CENTER_MODEL:"@cf/test/model",AI:{run:async(model,input)=>{calls++;assert.ok(!JSON.stringify(input).includes("PRIVATE"));return {response:"[1]"};}}},catalog={marketRules:[{country:"PK",enabled:true}],products:[{id:1,name:"Tea",price:100,salePrice:100,marketStock:{PK:{stock:1}},costPrice:"PRIVATE"},{id:2,name:"Out of stock",price:10,salePrice:10,marketStock:{PK:{stock:0}}}]};try{assert.equal(await shopperEnabled(env,1),false);await aiCenter(env,shop,"POST",{operation:"shoppingPolicy",enabled:true,revision:0,confirm:true},now);const b={query:"tea",budget:200,country:"PK",confirm:true};assert.deepEqual((await shopRecommendations(env,shop,catalog,b,null,now)).ids,[1]);assert.equal(calls,1);await assert.rejects(()=>shopRecommendations(env,shop,catalog,{...b,country:"US"},"PK",now));await aiCenter(env,shop,"POST",{operation:"shoppingPolicy",enabled:false,revision:1,confirm:true},now);await assert.rejects(()=>shopRecommendations(env,shop,catalog,b,null,now));}finally{db.sql.close();}});

test("AI support only returns approved public FAQs, isolates tenants and routes private requests without provider",async()=>{const db=new DB(),now=Date.now(),shop={id:1,products:[],orders:[{name:"PRIVATE"}],supportPolicy:{enabled:true,faqs:[{question:"Delivery time?",answer:"Delivery takes 3 working days."}],templates:[{text:"PRIVATE"}]}},other={...shop,id:2};let calls=0,output='{"id":1}';const env={DB:db,AI_CENTER_ENABLED:"true",AI_CENTER_MODEL:"@cf/test/model",AI:{run:async(model,input)=>{calls++;assert.ok(!JSON.stringify(input).includes("PRIVATE"));assert.ok(!JSON.stringify(input).includes("Delivery takes 3 working days."));return {response:output};}}},b={question:"What is the delivery time?",confirm:true};try{assert.equal(await supportAIEnabled(env,shop),false);await aiCenter(env,shop,"POST",{operation:"supportPolicy",enabled:true,revision:0,confirm:true},now);assert.equal(await supportAIEnabled(env,shop),true);assert.equal((await supportAIReply(env,shop,b,now)).answer,"Delivery takes 3 working days.");assert.equal((await supportAIReply(env,shop,{...b,question:"Where is my order?"},now)).kind,"handoff");assert.equal(calls,1);await assert.rejects(()=>supportAIReply(env,other,b,now));await assert.rejects(()=>supportAIReply(env,shop,{...b,confirm:false},now));output='{"id":99}';assert.equal((await supportAIReply(env,shop,b,now)).kind,"handoff");output='arbitrary model text';assert.equal((await supportAIReply(env,shop,b,now)).kind,"handoff");await aiCenter(env,shop,"POST",{operation:"supportPolicy",enabled:false,revision:1,confirm:true},now);assert.equal(await supportAIEnabled(env,shop),false);}finally{db.sql.close();}});

test("workspace AI writes contextual steps with approved sources and shares no store records",async()=>{
 const db=new DB(),shop={id:5},now=Date.UTC(2026,11,11);
 const generated={title:"Build a beauty storefront",intro:"Start from your Home canvas.",steps:["Open Buildzy Canvas and select Home.","Put Search beside your logo.","Add Shopping tiles and a Product Shelf.","Set Quick Look and check Mobile preview."],guideIds:["header","canvas","card"]};
 let output=JSON.stringify(generated),calls=0;
 const linked=String.raw`I want to make my store like this https\://www\.sephora.com/somepage?foo=do-not-share#secret`;
 const env={DB:db,AI_CENTER_ENABLED:"true",AI_CENTER_MODEL:"@cf/test/model",AI_CENTER_DAILY_LIMIT:"3",AI_CENTER_PLATFORM_DAILY_LIMIT:"3",AI:{run:async(model,input)=>{
  calls++;assert.equal(model,"@cf/test/model");
  const {question,screen,page,reference,knowledge,previous}=JSON.parse(input.messages[1].content);
  assert.equal(question,"I want to make my store like this [reference: www.sephora.com]");
  assert.equal(screen,"canvas");assert.equal(page,"home");
  assert.match(reference.name,/Sephora/);assert.ok(reference.patterns.length>=5);
  assert.equal(previous,null,"Private prior questions must not be sent");
  assert.ok(knowledge.find(x=>x.id==="csv").steps.some(x=>x.includes("Upload CSV")));
  assert.equal(JSON.stringify(input).includes("DO-NOT-SEND"),false);
  assert.equal(JSON.stringify(input).includes("do-not-share"),false);
  return {response:output};
 }}};
 assert.deepEqual(await workspaceHelpAI(env,shop.id,"GET"),{aiAvailable:false});
 await aiCenter(env,shop,"POST",{operation:"policy",confirm:true,enabled:true,revision:0},now);
 assert.deepEqual(await workspaceHelpAI(env,shop.id,"GET"),{aiAvailable:true});
 const payload={question:linked,screen:"canvas",page:"home",confirm:true,previous:"token: DO-NOT-SEND",orders:["DO-NOT-SEND"]};
 assert.equal((await workspaceHelpAI(env,6,"POST",payload,now)).status,"unavailable");
 assert.equal((await workspaceHelpAI(env,5,"POST",{...payload,question:"token: DO-NOT-SEND"},now)).status,"restricted");
 await assert.rejects(workspaceHelpAI(env,5,"POST",{...payload,confirm:false},now),{status:400});
 assert.equal(calls,0);
 const v=await workspaceHelpAI(env,5,"POST",payload,now);
 assert.equal(v.status,"answered");assert.deepEqual(v.answer.steps,generated.steps);
 assert.equal(v.answer.links[0].url,"https://www.sephora.com/");
 output=JSON.stringify({...generated,guideIds:["https://unknown.test/"]});
 assert.deepEqual(await workspaceHelpAI(env,5,"POST",payload,now),{answer:null,status:"unavailable"});
 output=JSON.stringify({...generated,steps:["<img src=x>"]});
 assert.deepEqual(await workspaceHelpAI(env,5,"POST",payload,now),{answer:null,status:"unavailable"});
 await assert.rejects(workspaceHelpAI(env,5,"POST",payload,now),{status:429});
 assert.equal(calls,3);
});
test("dedicated Help AI is isolated from AI Center enablement and can handle a follow-up on a new screen",async()=>{
 const env={DB:new DB(),AI_CENTER_DAILY_LIMIT:"1",AI_CENTER_PLATFORM_DAILY_LIMIT:"10",WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_HELP_AI_MODEL:"@cf/test/help",AI:{
  run:async(model,input)=>{
   assert.equal(model,"@cf/test/help");
   const {screen,page,previous,reference}=JSON.parse(input.messages[1].content);
   assert.equal(screen,"designer");assert.equal(page,null);
   assert.equal(previous,"I want my store like [reference: www.sephora.com]");
   assert.match(reference.name,/Sephora/);
   return {response:{title:"Start with the header",intro:"The Canvas header is the right first step.",steps:["Open Buildzy Canvas and select Header."],guideIds:["header"]}};
  }
 }};
 const now=Date.UTC(2026,11,11);
 assert.deepEqual(await workspaceHelpAI(env,7,"GET"),{aiAvailable:true});
 assert.equal((await aiCenter(env,{id:7},"GET",{},now)).enabled,false);
 const b={question:"Which part comes first?",previous:"I want my store like https://www.sephora.com/",screen:"designer",page:"home",confirm:true};
 assert.equal((await workspaceHelpAI(env,7,"POST",b,now)).status,"answered");
 await assert.rejects(workspaceHelpAI(env,7,"POST",b,now),{status:429});
 assert.deepEqual(await workspaceHelpAI({...env,WORKSPACE_HELP_AI_ENABLED:"false"},7,"GET"),{aiAvailable:false});
});
test("Executive can diagnose the independent Help provider without any merchant data",async()=>{
 const db=new DB(),now=Date.UTC(2026,11,11);let calls=0;
 const env={DB:db,WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_HELP_AI_MODEL:"@cf/test/help",AI:{run:async(model,input)=>{
  calls++;assert.equal(model,"@cf/test/help");
  assert.deepEqual(input.messages.map(x=>x.role),["system","user"]);
  assert.equal(input.messages[1].content,"Synthetic Buildzy provider connection test. Return OK.");
  return {response:"OK"};
 }}};
 const status=await aiProviderStatus(env,"GET",{},now);
 assert.equal(status.configured,false);assert.equal(status.helpConfigured,true);
 await assert.rejects(aiProviderStatus(env,"POST",{operation:"probe-help",confirm:false},now),{status:400});
 assert.equal(calls,0);
 const result=await aiProviderStatus(env,"POST",{operation:"probe-help",confirm:true},now);
 assert.equal(result.probe,"Passed");assert.equal(result.used,1);assert.equal(calls,1);
});

test("linked storefront requests never return a clarification-only or generic AI reply",async()=>{
 const prompt=String.raw`Mujhe is jesa Store bnana he https\://www\.ulta.com/ kse bnao`;
 let response={title:"Create a store like the link",intro:"Which elements would you like to match?",steps:[],guideIds:[]};
 const env={DB:new DB(),WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_HELP_AI_MODEL:"@cf/test/help",AI:{run:async(_,input)=>{
  const context=JSON.parse(input.messages[1].content);
  if(context.question.includes("ulta.com"))assert.match(context.reference.name,/Ulta/);
  else assert.match(context.reference.scope,/not inspected/);
  return {response};
 }}};
 const payload={question:prompt,screen:"canvas",language:"roman",confirm:true};
 const now=Date.UTC(2026,11,11);
 assert.deepEqual(await workspaceHelpAI(env,4,"POST",payload,now),{status:"reference-fallback",answer:null});
 assert.deepEqual(await workspaceHelpAI(env,4,"POST",{...payload,question:prompt.replace("ulta","unknown-store")},now),{status:"reference-fallback",answer:null});
 response={...response,steps:["Choose a store layout.","Review the products.","Check the design.","Refine the store."],guideIds:["canvas"]};
 assert.deepEqual(await workspaceHelpAI(env,4,"POST",payload,now),{status:"reference-fallback",answer:null});
 response={...response,steps:["Launch Buildzy Canvas and choose Home.","Put Search and Bag in Header.","Add Hero banner and Shopping tiles.","Preview on Mobile and use Save draft."],guideIds:["canvas","header"]};
 const solved=await workspaceHelpAI(env,4,"POST",payload,now);
 assert.equal(solved.status,"answered");
 assert.equal(solved.answer.links[0].url,"https://www.ulta.com/");
});

test("workspace design mode returns a constrained editable Home proposal without writing store records",async()=>{
 const db=new DB(),now=Date.UTC(2026,11,11);
 let calls=0,answer={title:"Evening tea",palette:"natural",sections:[
   {type:"hero",label:"Slow down over tea",image:"https://untrusted.example/banner",href:"https://untrusted.example"},
   {type:"shelf",label:"Tea on sale",source:"offers",desktop:3,mobile:1},
   {type:"section",label:"Our tea ritual",text:"Pick a blend for evenings."}
 ],checkout:{payment:"changed"}};
 const env={DB:db,WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_HELP_AI_MODEL:"@cf/test/help",AI:{run:async(_,input)=>{
   calls++;
   const prompt=JSON.parse(input.messages[1].content);
   assert.match(prompt.question,/ulta\.com/);assert.match(prompt.reference.name,/Ulta/);
   assert.doesNotMatch(JSON.stringify(prompt),/do-not-share|private-records/);
   return {response:'```json\n'+JSON.stringify(answer)+'\n```'};
 }}};
 const request={mode:"design",question:"Beauty store like https://www.ulta.com/?do-not-share=1",confirm:true,customers:["private-records"]};
 try{
   await assert.rejects(workspaceHelpAI(env,1,"POST",{...request,confirm:false},now),{status:400});
   assert.equal(calls,0);
   const v=await workspaceHelpAI(env,1,"POST",request,now);
   assert.equal(v.status,"design-proposed");
   assert.equal(v.proposal.sections[0].label,"Slow down over tea");
   assert.equal(v.proposal.sections[1].source,"offers");
   assert.equal(v.proposal.sections[0].image,undefined);
   assert.equal(v.proposal.checkout,undefined);
   answer={...answer,sections:[{...answer.sections[0],text:"<script>run()</script>"},...answer.sections.slice(1)]};
   assert.equal((await workspaceHelpAI(env,1,"POST",request,now)).status,"design-unusable");
   assert.equal(calls,2);
 }finally{db.sql.close();}
});

test("design revision uses only the validated current draft and accepts longer design briefs",async()=>{
 const db=new DB();let calls=0;
 const context={title:"Tea shop",palette:"minimal",sections:[
   {type:"hero",label:"Morning tea",image:"https://not-allowed.example/image.jpg"},
   {type:"shelf",label:"New teas"},{type:"footer",label:"Your tea shop"}
 ]};
 const env={DB:db,WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_HELP_AI_MODEL:"@cf/test/help",AI:{run:async(_,input)=>{
   calls++;
   assert.match(input.messages[0].content,/Change only what the merchant requested/);
   const p=JSON.parse(input.messages[1].content);
   assert.ok(p.question.length>500);
   assert.equal(p.currentDesign.sections[0].image,undefined);
   assert.equal(p.currentDesign.sections[0].label,"Morning tea");
   assert.equal(p.currentDesign.palette,"minimal");
   assert.equal(p.storeId,undefined);
   return {response:JSON.stringify({...p.currentDesign,palette:"warm"})};
 }}};
 const brief={mode:"revise-design",confirm:true,designContext:context,question:"Make the colors warm. Keep these tea sections. ".repeat(15)};
 try{
   assert.equal((await workspaceHelpAI(env,2,"POST",{...brief,designContext:{title:"invalid"}})).status,"design-unusable");
   await assert.rejects(workspaceHelpAI(env,2,"POST",{...brief,mode:undefined}),{status:400});
   const result=await workspaceHelpAI(env,2,"POST",brief);
   assert.equal(result.status,"design-revised");
   assert.equal(result.proposal.palette,"warm");
   assert.equal(result.proposal.sections[0].label,"Morning tea");
   await assert.rejects(workspaceHelpAI(env,2,"POST",{...brief,question:"x".repeat(3001)}),{status:400});
   assert.equal(calls,1);
 }finally{db.sql.close();}
});

test("a complete 3000-character fashion brief reaches the provider and keeps its labeled layout requirements",async()=>{
 const db=new DB();let calls=0;
 const lead="Design a premium fashion store like https://www.junaidjamshed.com/. ";
 const tail="\nDESIGN: White background and black typography.\nCATEGORIES: Portrait tiles for Women, Men and Kids.\nPRODUCTS: Trending, New Arrivals, Best Sellers and Sale sections. Four columns on desktop, two on mobile.";
 const question=lead+"x".repeat(3000-lead.length-tail.length)+tail;
 const response={title:"Generic",palette:"warm",sections:[{type:"hero",label:"Hello"},{type:"shelf",label:"Generic products"},{type:"section",label:"About us"}]};
 const env={DB:db,WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_HELP_AI_MODEL:"@cf/test/help",AI:{run:async(_,input)=>{
   calls++;const {question,referenceStarter}=JSON.parse(input.messages[1].content);
   assert.ok(question.includes(tail));assert.equal(referenceStarter.palette,"editorial");
   return {response:JSON.stringify(response)};
 }}};
 const b={mode:"design",question,confirm:true};
 try{
   const res=await workspaceHelpAI(env,7,"POST",b);
   assert.equal(res.status,"design-proposed");
   assert.equal(res.proposal.palette,"editorial");
   assert.deepEqual(res.proposal.sections.find(s=>s.type==="tiles").tiles,["Women","Men","Kids"]);
   assert.equal(res.proposal.sections.filter(x=>x.type==="shelf").length,4);
   await assert.rejects(workspaceHelpAI(env,7,"POST",{...b,question:question+"!"}),{status:400});
   assert.equal(calls,1);
 }finally{db.sql.close();}
});

test("a screenshot from an unlisted reference goes only to the opted-in vision route",async()=>{
 const db=new DB();let visionCalls=0;
 const image="data:image/jpeg;base64,/9j/AA==";
 const env={DB:db,WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_HELP_AI_MODEL:"@cf/test/help",
   WORKSPACE_HELP_VISION_MODEL:"@cf/qwen/qwen3.8-27b",AI:{run:async(model,payload)=>{
     visionCalls++;
     assert.equal(model,"@cf/qwen/qwen3.8-27b");
     assert.equal(payload.messages[1].content[1].image_url.url,image);
     assert.doesNotMatch(payload.messages[1].content[0].text,/omit-me|private-catalog/);
     return {choices:[{message:{content:JSON.stringify({title:"Tea design",palette:"editorial",sections:[
       {type:"hero",label:"Winter teas"},{type:"shelf",label:"New arrivals"},{type:"section",label:"Our story"}
     ],header:{sticky:true,departments:[{label:"Seasonal",categories:["Black Tea"]}]} })}}]};
   }}};
 const b={mode:"design",question:"Design like https://unnamed-reference.example/?secret=omit-me",confirm:true,referenceImage:image,products:["private-catalog"]};
 try{
  await assert.rejects(workspaceHelpAI(env,9,"POST",{...b,referenceImage:"https://unnamed-reference.example/photo"}),{status:400});
  await assert.rejects(workspaceHelpAI(env,9,"POST",{...b,confirm:false}),{status:400});
  assert.equal((await workspaceHelpAI({...env,WORKSPACE_HELP_VISION_MODEL:undefined},9,"POST",b)).status,"reference-image-unavailable");
  assert.equal(visionCalls,0);
  const result=await workspaceHelpAI(env,9,"POST",b);
  assert.equal(result.status,"design-proposed");
  assert.equal(result.referenceImageUsed,true);
  assert.equal(result.proposal.header.departments[0].categories[0],"Black Tea");
  assert.doesNotMatch(JSON.stringify(result),/data:image|unnamed-reference/);
  assert.equal(visionCalls,1);
 }finally{db.sql.close();}
});

test("OpenAI Design never falls back to Meta and distinguishes missing config, provider failures and usable designs",async t=>{
 const db=new DB(),calls=[];
 const proposal={title:"Fashion sample",palette:"editorial",sections:[
   {type:"hero",label:"Winter collection"},{type:"tiles",label:"Categories",tiles:["Women","Men"]},{type:"shelf",label:"New arrivals"}
 ]};
 const env={DB:db,WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_HELP_AI_MODEL:"@cf/test/help",
   WORKSPACE_DESIGN_AI_PROVIDER:"openai",WORKSPACE_DESIGN_OPENAI_WEB_SEARCH:"true",
   AI:{run:async()=>assert.fail("A Design request must not call Meta")}};
 let status=200,invalid=false,errorCode=null,transport=null;
 const wrap=(content,extra=[])=>({status:"completed",output:[...extra,{type:"message",role:"assistant",content}]});
 t.mock.method(globalThis,"fetch",async(url,opts)=>{
   assert.equal(url,"https://api.openai.com/v1/responses");
   // Match DEV Workers compatibility: redirect:error throws before any HTTP request.
   if(opts.redirect==="error")throw new TypeError("Unsupported redirect mode");
   assert.equal(opts.redirect,"manual");assert.equal(opts.headers.Authorization,"Bearer "+env.BUILDZY_OPENAI_API_KEY);
   const request=JSON.parse(opts.body);
   assert.equal(request.store,false);assert.equal(request.model,"gpt-5.4-mini");
   calls.push(request);
   assert.match(opts.headers["X-Client-Request-Id"],/^[0-9a-f-]{36}$/);
   if(transport)throw transport;
   const headers={"x-request-id":"req_786abcde1234"};
   if(status===307)return new Response(null,{status,headers:{...headers,Location:"https://unexpected.example/path?private=must-not-leak"}});
   if(status!==200)return Response.json({error:{code:errorCode,message:"provider detail that must not leak"}},{status,headers});
   if(request.tools){
     assert.deepEqual(request.tools[0].filters.allowed_domains,["merchantfashion.com"]);
     assert.doesNotMatch(request.input,/not-for-model|private-catalog/);
     return Response.json(wrap([{type:"output_text",text:"Navigation and seasonal categories.",annotations:[
       {type:"url_citation",url:"https://merchantfashion.com/collections?secret=not-for-ui"},
       {type:"url_citation",url:"https://unrelated.example/"}
     ]}],[{type:"web_search_call",status:"completed"}]));
   }
   if(request.input==="Synthetic Buildzy OpenAI connection test."){
     assert.equal(request.reasoning.effort,"none");
     return Response.json(wrap([{type:"output_text",text:"OK."}]));
   }
   assert.equal(request.text.format.type,"json_object");
   assert.doesNotMatch(request.input[0].content[0].text,/not-for-model|private-catalog/);
   return Response.json(wrap([{type:"output_text",text:JSON.stringify(invalid?{sections:[]}:proposal)}]));
 });
 const request={mode:"design",confirm:true,question:"Design a store like https://www.merchantfashion.com/shop?token=not-for-model",products:["private-catalog"]};
 try{
   const statusView=await workspaceHelpAI(env,16,"GET");
   assert.equal(statusView.aiAvailable,true);
   assert.equal(statusView.designAvailable,false);
   assert.equal((await workspaceHelpAI(env,16,"POST",request)).status,"design-openai-not-configured");
   assert.equal(calls.length,0);
   env.BUILDZY_OPENAI_API_KEY="sk-proj-stub-test-only-134566789-abcdef";
   assert.equal((await workspaceHelpAI(env,16,"GET")).designAvailable,true);
   await assert.rejects(workspaceHelpAI(env,16,"POST",{...request,confirm:false}),{status:400});
   assert.equal(calls.length,0);
   const result=await workspaceHelpAI(env,16,"POST",request);
   assert.equal(result.designProvider,"OpenAI");
   assert.deepEqual(result.referenceSources,["https://merchantfashion.com/"]);
   assert.equal(calls.length,2);
   assert.match(calls[1].input[0].content[0].text,/Navigation and seasonal categories/);
   assert.doesNotMatch(JSON.stringify(result),/not-for-ui|sk-proj/);
   const image="data:image/jpeg;base64,/9j/AA==";
   const revised=await workspaceHelpAI(env,16,"POST",{mode:"revise-design",question:"Match this screenshot",confirm:true,designContext:proposal,referenceImage:image});
   assert.equal(revised.status,"design-revised");assert.equal(revised.referenceImageUsed,true);
   assert.deepEqual(calls.at(-1).input[0].content[1],{type:"input_image",image_url:image,detail:"high"});
   status=401;
   assert.deepEqual(await workspaceHelpAI(env,16,"POST",{...request,question:"A fashion store"}),{status:"design-provider-auth",answer:null});
   status=429;
   assert.deepEqual(await workspaceHelpAI(env,16,"POST",{...request,question:"A fashion store"}),{status:"design-provider-quota",answer:null});
   status=200;invalid=true;
   assert.equal((await workspaceHelpAI(env,16,"POST",{...request,question:"A fashion store"})).status,"design-unusable");
   const test=await aiProviderStatus(env,"POST",{operation:"probe-design",confirm:true});
   assert.equal(test.probe,"Passed");assert.equal(test.designConfigured,true);
   assert.equal(test.enabled,false);
   for(const [http,code,message] of [
     [401,null,/API key or permissions/],
     [404,"model_not_found",/did not find the design model/],
     [429,"insufficient_quota",/insufficient API quota/],
     [429,"rate_limit_exceeded",/rate or quota limit/],
     [400,"invalid_request_error",/invalid API request/],
     [500,null,/unexpected HTTP error/],
     [504,null,/endpoint returned a timeout/]
   ]){
     status=http;errorCode=code;
     await assert.rejects(aiProviderStatus(env,"POST",{operation:"probe-design",confirm:true}),e=>
       e.status===503&&message.test(e.message)&&e.message.includes("HTTP "+http)&&
       e.message.includes("OpenAI reference: req_786abcde1234")&&!e.message.includes("must not leak"));
   }
   status=307;
   const beforeRedirect=calls.length;
   await assert.rejects(aiProviderStatus(env,"POST",{operation:"probe-design",confirm:true}),e=>
     /did not follow it or forward the key.*HTTP 307/.test(e.message)&&!e.message.includes("unexpected.example"));
   assert.equal(calls.length,beforeRedirect+1,"Do not follow the redirect");
   for(const [failure,message] of [
     [new DOMException("private provider text","TimeoutError"),/Worker timed out/],
     [new TypeError("private provider text"),/No HTTP response/]
   ]){
     transport=failure;
     await assert.rejects(aiProviderStatus(env,"POST",{operation:"probe-design",confirm:true}),e=>
       e.status===503&&message.test(e.message)&&/Diagnostic reference: [a-f0-9-]{36}/.test(e.message)&&
       !e.message.includes("private provider text"));
   }
 }finally{db.sql.close();}
});

test("Design pool retries four free routes, keeps tenant quota at one, counts every provider attempt, and never sends private records",async t=>{
 const db=new DB(),now=0,attempts=[];
 const env={DB:db,WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_DESIGN_AI_PROVIDER:"pool",
  AI_CENTER_DAILY_LIMIT:"1",AI_CENTER_PLATFORM_DAILY_LIMIT:"5",
  BUILDZY_GEMINI_API_KEY:"fake-google-key-1234",BUILDZY_GROQ_API_KEY:"fake-groq-key-1234",BUILDZY_OPENROUTER_API_KEY:"fake-router-key-1234",
  BUILDZY_OPENAI_API_KEY:"sk-cannot-default-to-paid-000000",
  AI:{run:async(model)=>{
   attempts.push("qwen");assert.equal(model,"@cf/qwen/qwen3.8-27b");
   throw Object.assign(Error("Free quota reached."),{status:429});
  }}
 };
 const draft={title:"Cosmetics for every day",palette:"editorial",sections:[{type:"hero",label:"Modern cosmetics",headline:"Beautiful in your own way"},{type:"shelf",label:"New arrivals"},{type:"text",label:"Our brand"}]};
 t.mock.method(globalThis,"fetch",async(url,req)=>{
  const body=JSON.parse(req.body);
  assert.equal(req.redirect,"manual");assert.doesNotMatch(req.body,/do-not-copy|private-order|sk-cannot/);
  if(url.startsWith("https://generativelanguage.googleapis.com/")){
   attempts.push("gemini");assert.equal(req.headers["x-goog-api-key"],env.BUILDZY_GEMINI_API_KEY);
   assert.equal(body.generationConfig.responseMimeType,"application/json");
   return Response.json({candidates:[{content:{parts:[{text:"incorrect format"}]}}]});
  }
  if(url==="https://api.groq.com/openai/v1/chat/completions"){attempts.push("groq");return new Response(null,{status:503});}
  assert.equal(url,"https://openrouter.ai/api/v1/chat/completions");attempts.push("openrouter");assert.equal(body.model,"openrouter/free");
  return Response.json({choices:[{message:{content:JSON.stringify(draft)}}]});
 });
 const b={mode:"design",confirm:true,question:"I have cosmetic store i want to design the store unique style https://merchant.example/secret?token=do-not-copy",orders:["private-order"]};
 try{
  const status=await workspaceHelpAI(env,4,"GET");assert.deepEqual(status.designProviders.map(p=>p.id),["qwen","gemini","groq","openrouter"]);
  assert.equal(status.designAvailable,true);assert.equal(status.referenceImageAvailable,true);
  assert.equal((await workspaceHelpAI(env,4,"POST",b,now)).status,"design-pool-consent");assert.equal(attempts.length,0);
  db.sql.prepare("INSERT INTO ai_center_usage(store_id,day,count) VALUES(4,'1970-01-01',1)").run();
  const approved={...b,approvedDesignProviders:["qwen","gemini","groq","openrouter","openai"]};
  const result=await workspaceHelpAI(env,4,"POST",approved,now);
  assert.equal(result.status,"design-proposed");assert.equal(result.designProvider,"OpenRouter");assert.deepEqual(attempts,["qwen","gemini","groq","openrouter"]);
  assert.equal(db.sql.prepare("SELECT count FROM ai_design_usage WHERE store_id=4").get().count,1);
  assert.equal((await aiProviderStatus(env,"GET",{},now)).used,4);
  assert.equal((await workspaceHelpAI(env,4,"POST",approved,now)).status,"design-store-limit");
  assert.equal(attempts.length,4);
  const limited=await workspaceHelpAI(env,8,"POST",{...approved,approvedDesignProviders:["gemini","openrouter"]},now);
  // Rotation starts on Gemini; it fails validation and no extra call can exceed the platform cap.
  assert.equal(limited.status,"design-platform-limit");
  assert.equal(attempts.length,5);
  assert.equal((await aiProviderStatus(env,"GET",{},now)).used,5);
  const prompt="Mera Organic Products ka store he Nature Wala k naam se us k liye mujhe unique design bnana he store ka";
  const nature={...approved,question:prompt,approvedDesignProviders:["openrouter"]};
  assert.equal((await workspaceHelpAI(env,9,"POST",nature,now)).status,"design-platform-limit");
  assert.equal(db.sql.prepare("SELECT count FROM ai_design_usage WHERE store_id=9").get(),undefined);
  assert.equal(attempts.length,5);
  const reset=await workspaceHelpAI(env,9,"POST",nature,86400000);
  assert.equal(reset.status,"design-proposed");
  assert.equal(reset.designProvider,"OpenRouter");
  assert.equal((await aiProviderStatus(env,"GET",{},86400000)).used,1);

 }finally{db.sql.close();}
});

test("Design pool sends a screenshot only to an approved vision provider and stops on refusal",async t=>{
 const db=new DB(),calls=[];
 const env={DB:db,WORKSPACE_HELP_AI_ENABLED:"true",WORKSPACE_DESIGN_AI_PROVIDER:"pool",
  BUILDZY_GEMINI_API_KEY:"fake-google-key-1234",BUILDZY_GROQ_API_KEY:"fake-groq-key-1234",
  BUILDZY_OPENROUTER_API_KEY:"fake-router-key-1234",
  AI:{run:async()=>{calls.push("qwen");return {choices:[{finish_reason:"content_filter",message:{refusal:"Denied"}}]};}}
 };
 let mode="design";
 t.mock.method(globalThis,"fetch",async(url,opts)=>{
  assert.ok(url.startsWith("https://generativelanguage.googleapis.com/"));calls.push("gemini");
  const b=JSON.parse(opts.body);
  if(mode==="probe")return Response.json({candidates:[{content:{parts:[{text:'{"ready":true}'}]}}]});
  assert.deepEqual(b.contents[0].parts[1].inlineData,{mimeType:"image/jpeg",data:"/9j/AA=="});
  return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({title:"Screenshot shop",palette:"editorial",sections:[{type:"hero",label:"Skincare campaign"},{type:"shelf",label:"Products"},{type:"text",label:"Our brand"}]})}]}}]});
 });
 const b={mode:"design",confirm:true,question:"Match this cosmetic shop screenshot",referenceImage:"data:image/jpeg;base64,/9j/AA=="};
 try{
  assert.equal((await workspaceHelpAI(env,2,"POST",{...b,approvedDesignProviders:["openrouter","groq"]},0)).status,"reference-image-unavailable");
  assert.deepEqual(calls,[]);
  const result=await workspaceHelpAI(env,2,"POST",{...b,approvedDesignProviders:["gemini","groq","openrouter"]},0);
  assert.equal(result.designProvider,"Google Gemini");assert.equal(result.referenceImageUsed,true);
  assert.deepEqual(calls,["gemini"]);
  const refused=await workspaceHelpAI(env,2,"POST",{...b,approvedDesignProviders:["qwen","gemini"]},0);
  assert.equal(refused.status,"design-refused");assert.deepEqual(calls,["gemini","qwen"]);
  mode="probe";
  assert.equal((await aiProviderStatus(env,"POST",{operation:"probe-design-pool",provider:"gemini",confirm:true},0)).probe,"Passed");
 }finally{db.sql.close();}
});
