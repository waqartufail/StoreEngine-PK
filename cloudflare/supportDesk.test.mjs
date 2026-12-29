import test from "node:test";import assert from "node:assert/strict";
import {supportPublic,supportPolicy,configureSupport,customerSupport,supportAdminView,supportAdminAction} from "../checkout-service/supportDesk.mjs";
const id=()=>crypto.randomUUID(),key="a".repeat(64),now=Date.parse("2026-12-10T12:00:00Z");
const fixture=()=>({id:1,orders:[{id:42,customerUid:"buyer",trackingCode:"private-tracking-123456"}]});
const enable=s=>configureSupport(s,{...supportPolicy(s),enabled:true,faqs:[{question:"Delivery?",answer:"Ask support"}],templates:[{name:"Private",text:"Internal template"}]});
const input=()=>({operation:"create",id:id(),key,messageId:id(),name:"Buyer",email:"buyer@example.test",subject:"Delivery",category:"Delivery",text:"Please help",orderId:42,trackingCode:"private-tracking-123456"});
test("ticket guest token, idempotence, private notes and tenant isolation",async()=>{const s=fixture(),other=fixture(),b=input();await assert.rejects(()=>customerSupport(s,b));enable(s);const t=await customerSupport(s,b,null,now);assert.equal(t.status,"Open");assert.equal(t.orderId,42);assert.equal(t.accessHash,undefined);assert.equal((await customerSupport(s,b)).id,t.id);assert.equal(s.supportTickets.length,1);await assert.rejects(()=>customerSupport(s,{operation:"read",id:t.id,key:"b".repeat(64)}));await assert.rejects(()=>customerSupport(other,{operation:"read",id:t.id,key}));assert.equal(supportPublic(s).templates,undefined);supportAdminAction(s,{id:t.id,revision:1,operation:"note",messageId:id(),text:"Private note"},null,now+1);let result=await customerSupport(s,{operation:"read",id:t.id,key});assert.equal(result.messages.length,1);assert.equal(result.history,undefined);supportAdminAction(s,{id:t.id,revision:2,operation:"reply",messageId:id(),text:"Answer"},null,now+2);result=await customerSupport(s,{operation:"read",id:t.id,key});assert.equal(result.messages.length,2);assert.equal(result.status,"Waiting customer");await assert.rejects(()=>customerSupport(s,{operation:"reply",id:t.id,key,revision:1,messageId:id(),text:"Reply"}));result=await customerSupport(s,{operation:"reply",id:t.id,key,revision:3,messageId:id(),text:"Reply"},null,now+3);assert.equal(result.status,"Waiting staff");supportAdminAction(s,{id:t.id,revision:4,operation:"status",status:"Resolved"},null,now+4);result=await customerSupport(s,{operation:"close",id:t.id,key,revision:5});assert.equal(result.status,"Closed");assert.equal((await customerSupport(s,{operation:"reopen",id:t.id,key,revision:6})).status,"Waiting staff");});
test("verified order binding, account list, permissions, assignment and SLA",async()=>{const s=fixture();enable(s);await assert.rejects(()=>customerSupport(s,{...input(),trackingCode:"wrong"}));const b={...input(),trackingCode:""},user={uid:"buyer",email:"buyer@example.test"},t=await customerSupport(s,b,user,now);assert.equal((await customerSupport(s,{operation:"list"},user)).length,1);assert.equal((await customerSupport(s,{operation:"list"},{uid:"other"})).length,0);await assert.rejects(()=>customerSupport(s,{operation:"read",id:t.id},{uid:"other"}));const p={id:"staff",name:"Staff",permissions:["support.read"]};assert.throws(()=>supportAdminAction(s,{id:t.id,revision:1,operation:"reply",messageId:id(),text:"test"},p));assert.equal(supportAdminView(s,new URLSearchParams(),p,now+25*3600000).overdue,1);assert.equal(supportAdminView(s,new URLSearchParams(),p).policy.faqs,undefined);assert.throws(()=>supportAdminAction(s,{id:t.id,revision:1,operation:"assign",assignee:"staff"},{...p,permissions:["support.read","support.reply"]}));s.staffAccess={roles:[{id:"role",permissions:["support.read","support.reply"]}],staff:[{id:"staff",roleId:"role",status:"Active",name:"Staff"}]};supportAdminAction(s,{id:t.id,revision:1,operation:"assign",assignee:"staff"});assert.equal(supportAdminView(s,new URLSearchParams("assigned=Mine"),p).total,1);assert.throws(()=>configureSupport(s,{...supportPolicy(s),revision:0}));});

import {platformSupportModel,commitPlatformSupport,platformMerchantIdentity} from "../checkout-service/supportDesk.mjs";
test("merchant platform tickets use a separate namespace and identity",async()=>{const s={...fixture(),email:"merchant@example.test"};enable(s);const customer=await customerSupport(s,input());const model=platformSupportModel(s),b={...input(),orderId:"",trackingCode:""};const merchant=await customerSupport(model,b,platformMerchantIdentity(s));commitPlatformSupport(s,model);assert.equal(s.supportTickets.length,1);assert.equal(s.platformSupportTickets.length,1);assert.notEqual(customer.id,merchant.id);assert.equal((await customerSupport(platformSupportModel(s),{operation:"list"},platformMerchantIdentity(s)))[0].id,merchant.id);await assert.rejects(()=>customerSupport(s,{operation:"read",id:merchant.id,key}));assert.equal(supportAdminView(platformSupportModel(s),new URLSearchParams()).total,1);});

test("platform rich messages, references, ticket types and public activity remain tenant scoped",async()=>{const s={...fixture(),email:"merchant@example.test"},m=platformSupportModel(s),user=platformMerchantIdentity(s);const first=await customerSupport(m,{...input(),orderId:"",ticketType:"Bug"},user,now);const b={...input(),orderId:"",ticketType:"Enhancement",richText:"<!--buildzy-rich-v1--><h2>Example</h2>",references:[first.id],screenshots:["data:image/jpeg;base64,/9j/AAAA"]};const t=await customerSupport(m,b,user,now+1);assert.equal(t.ticketType,"Enhancement");assert.equal(t.messages[0].richText,b.richText);assert.deepEqual(t.messages[0].references,[first.id]);assert.equal(t.history[0].action,"Created");await assert.rejects(()=>customerSupport(m,{...input(),orderId:"",references:[id()]},user));await assert.rejects(()=>customerSupport(m,{...input(),orderId:"",screenshots:["data:image/svg+xml;base64,AAAA"]},user));supportAdminAction(m,{id:t.id,revision:1,operation:"note",messageId:id(),text:"private"},null,now+2);supportAdminAction(m,{id:t.id,revision:2,operation:"ticketType",ticketType:"New"},null,now+3);const read=await customerSupport(m,{operation:"read",id:t.id},user);assert.equal(read.ticketType,"New");assert.equal(read.messages.length,1);assert.equal(read.history.some(h=>h.action==="note"),false);assert.equal(read.history.at(-1).from,"Enhancement");assert.equal(read.history.at(-1).to,"New");assert.equal(supportAdminView(m,new URLSearchParams("ticketType=Bug")).total,1);const summaries=await customerSupport(m,{operation:"list"},user);assert.equal(summaries[0].messages,undefined);});

test("Platform assignments are primary-only and private across replies and account changes",async()=>{
 const shop={id:71,email:"store@example.com"},owner="owner@example.com",agent="support@example.com";
 const state={executive:{email:owner},executives:[
  {email:agent,status:"Active",permissions:["support.manage"]},
  {email:"other@example.com",status:"Active",permissions:[]},
  {email:"inactive@example.com",status:"Suspended",permissions:["support.manage"]}
 ]};
 const merchant=platformMerchantIdentity(shop),support=who=>platformSupportModel(shop,state,who);
 const first=support(owner);
 const ticket=await customerSupport(first,{...input(),orderId:"",trackingCode:""},merchant,now);
 commitPlatformSupport(shop,first);
 const q=new URLSearchParams({id:ticket.id});
 const view=who=>supportAdminView(support(who),q);
 assert.deepEqual(view(owner).agents.map(a=>a.id),[owner,agent]);
 assert.equal(view(agent).canAssign,false);
 const set={operation:"assign",id:ticket.id,revision:ticket.revision,assignee:agent};
 assert.throws(()=>supportAdminAction(support(agent),set),{status:403});
 assert.throws(()=>supportAdminAction(support(owner),{...set,assignee:"inactive@example.com"}),{status:400});
 const model=support(owner);supportAdminAction(model,set);commitPlatformSupport(shop,model);
 assert.equal(view(owner).detail.assignee,agent);
 assert.throws(()=>supportAdminAction(support(owner),set),{status:409});
 const limited=support(agent),reply=supportAdminAction(limited,{id:ticket.id,operation:"reply",messageId:id(),text:"Checking",revision:view(agent).detail.revision});
 commitPlatformSupport(shop,limited);
 for(const record of [view(agent),reply,await customerSupport(support(),{operation:"read",id:ticket.id},merchant)]){
  assert.ok(!JSON.stringify(record).includes(agent));
 }
 assert.equal(view(owner).detail.assignee,agent);
 assert.equal(shop.platformAgents,undefined);
 state.executives[0].status="Suspended";
 assert.throws(()=>supportAdminAction(support(owner),{...set,revision:view(owner).detail.revision}),{status:400});
});
