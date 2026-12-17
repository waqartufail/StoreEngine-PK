// Tenant-local ticket inbox. All mutations run in the existing atomic workspace transaction.
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
export const ticketTypes=["New","Bug","Enhancement"];
const categories=["Order","Payment","Delivery","Return","Product","Other"];
const statuses=["Open","Waiting customer","Waiting staff","Resolved","Closed"];
const priorities=["Low","Normal","High","Urgent"];
const clean=(v,n,min=1)=>{if(typeof v!=="string"||v.trim().length<min||v.trim().length>n)fail("Check support message or field length.");return v.trim();};
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const hex=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))),x=>x.toString(16).padStart(2,"0")).join("");
const defaults={enabled:false,title:"Customer support",availability:"Messages accepted 24/7. Our team replies during its working hours.",firstReplyHours:24,resolutionHours:72,faqs:[],templates:[],revision:0};
export const supportPolicy=s=>({...defaults,...s.supportPolicy});
const rows=s=>s.supportTickets||[];
const agents=s=>s.platformSupport?(s.platformAgents||[]):(s.staffAccess?.staff||[]).filter(x=>x.status==="Active"&&(s.staffAccess?.roles||[]).some(r=>r.id===x.roleId&&r.permissions.includes("support.read")&&r.permissions.includes("support.reply"))).map(({id,name})=>({id,name}));
const limited=(v,n)=>Array.isArray(v)&&v.length<=n;
export function supportPublic(s){const p=supportPolicy(s);return {enabled:p.enabled,available:p.enabled||p.revision>0,title:p.title,availability:p.availability,firstReplyHours:p.firstReplyHours,faqs:p.faqs};}
export function configureSupport(s,b){
 const prior=supportPolicy(s);if(b.revision!==prior.revision)fail("Support settings changed. Refresh.",409);
 if(typeof b.enabled!=="boolean"||!Number.isSafeInteger(b.firstReplyHours)||b.firstReplyHours<1||b.firstReplyHours>168||!Number.isSafeInteger(b.resolutionHours)||b.resolutionHours<b.firstReplyHours||b.resolutionHours>720||!limited(b.faqs,30)||!limited(b.templates,20))fail("Check support hours and article limits.");
 s.supportPolicy={enabled:b.enabled,title:clean(b.title,80),availability:clean(b.availability,500),firstReplyHours:b.firstReplyHours,resolutionHours:b.resolutionHours,faqs:b.faqs.map(x=>({question:clean(x.question,160),answer:clean(x.answer,2000)})),templates:b.templates.map(x=>({name:clean(x.name,80),text:clean(x.text,2000)})),revision:prior.revision+1};s.version=(s.version||0)+1;return supportPolicy(s);
}
function projection(t,internal=false,now=Date.now()){
 const {accessHash,uid,history,messages,firstReplyDue,resolutionDue,...rest}=t;
 const missedFirst=!t.firstReplyAt&&now>firstReplyDue&&!["Closed","Resolved"].includes(t.status),missedResolution=!["Resolved","Closed"].includes(t.status)&&now>resolutionDue;
 const sla={firstReplyDue,resolutionDue,firstReplyOverdue:missedFirst,resolutionOverdue:missedResolution,firstReplyMissed:!!t.firstReplyAt&&Date.parse(t.firstReplyAt)>firstReplyDue};
 if(internal)return {...rest,messages,history,sla};
 return {id:t.id,subject:t.subject,category:t.category,status:t.status,orderId:t.orderId,createdAt:t.createdAt,updatedAt:t.updatedAt,revision:t.revision,...(t.platform?{ticketType:t.ticketType||"New",priority:t.priority,history:history.filter(h=>!h.internal&&h.action!=="note"&&h.action!=="assign").map(({action,actor,at,from,to})=>({action,actor,at,from,to}))}:{}),messages:messages.filter(m=>!m.internal).map(({id,side,text,at,richText,screenshots,references})=>({id,side,text,at,...(t.platform?{richText,screenshots,references}:screenshots?.length?{screenshots}:{})}))};
}
const audit=(t,action,actor,now,change={})=>{t.history.push({action,actor,at:new Date(now).toISOString(),...change});if(!t.platform&&t.history.length>200)t.history.splice(0,t.history.length-200);};
function platformMessage(s,t,b,internal){if(!s.platformSupport){
  if(b.richText||b.references?.length)fail("Ticket references and formatted text are unavailable.");
  if(b.screenshots===undefined)return {};
  if(!limited(b.screenshots,2))fail("Maximum two screenshots per message.");
  for(const src of b.screenshots){
    if(typeof src!=="string"||src.length>100000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(src))fail("Choose a compressed JPEG screenshot.");
    let bytes;
    try{bytes=atob(src.slice(23));}catch{fail("Invalid screenshot encoding.");}
    if(bytes.length<16||!bytes.endsWith("\xff\xd9"))fail("Incomplete JPEG screenshot.");
  }
  return {screenshots:b.screenshots};
 }const richText=b.richText===undefined||b.richText===""?undefined:clean(b.richText,16000);if(richText&&!richText.startsWith("<!--buildzy-rich-v1-->"))fail("Invalid formatted message.");const screenshots=b.screenshots??[],references=b.references??[];if(!limited(screenshots,2)||!limited(references,8))fail("Maximum two screenshots and eight ticket references per message.");const pics=screenshots.map(x=>{if(typeof x!=="string"||x.length>100000||!x.startsWith("data:image/jpeg;base64,/9j/")||!(/^[A-Za-z0-9+/]+={0,2}$/).test(x.slice("data:image/jpeg;base64,".length)))fail("Use compressed JPEG screenshots, maximum 100 KB each.");return x;});if(new Set(references).size!==references.length||references.some(id=>!uuid(id)||id===t.id||!rows(s).some(r=>r.id===id)))fail("Choose existing ticket references from this merchant.");return {richText,screenshots:pics,references};}
function append(t,side,text,internal,actor,id,now,extra={}){
 if(t.messages.some(m=>m.id===id))fail("Message already submitted. Refresh the ticket.",409);
 if(t.messages.length>=100)fail("Ticket conversation is full. Open a follow-up ticket.",409);
 t.messages.push({id,side,text:clean(text,2000),internal,actor,at:new Date(now).toISOString(),...extra});
}
const checkCapacity=s=>{if(new TextEncoder().encode(JSON.stringify(rows(s))).length>4*1024*1024)fail("Support storage limit reached. Contact the support administrator.",413);};
const bump=(t,now)=>{t.revision++;t.updatedAt=new Date(now).toISOString();};
async function access(s,b,user){
 const t=rows(s).find(t=>t.id===b.id);
 if(!t||!(user?.uid&&t.uid===user.uid)&&!(hex(b.key)&&t.accessHash===await hash(b.key)))fail("Ticket or access key unavailable.",404);
 return t;
}
export async function customerSupport(s,b,user=null,now=Date.now()){
 const policy=supportPolicy(s),op=b.operation;
 if(op==="info")return supportPublic(s);
 if(op==="list"){if(!user?.uid)fail("Sign in to list tickets.",401);return rows(s).filter(t=>t.uid===user.uid).slice(0,s.platformSupport?1000:100).map(t=>{const p=projection(t,false,now);if(s.platformSupport){delete p.messages;delete p.history;}return p;});}
 if(op==="create"){
  if(!policy.enabled)fail("Online support is unavailable.",409);
  if(!uuid(b.id)||!hex(b.key)||!uuid(b.messageId))fail("Invalid ticket request.");
  const accessHash=await hash(b.key),prior=rows(s).find(t=>t.id===b.id);
  if(prior){if(prior.accessHash!==accessHash)fail("Ticket unavailable.",404);return projection(prior);}
  if(rows(s).length>=1000)fail("Support inbox is full. Contact the store using another channel.",409);
  const email=clean(user?.email||b.email,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!categories.includes(b.category))fail("Enter valid email and category.");
  if(rows(s).filter(t=>!["Closed","Resolved"].includes(t.status)&&(user?.uid?t.uid===user.uid:t.email===email)).length>=10)fail("Too many open tickets. Reply to an existing ticket.",409);
  let orderId=null;if(b.orderId!==undefined&&b.orderId!==null&&b.orderId!==""){const o=s.orders.find(o=>o.id===Number(b.orderId));if(!o||!(user?.uid&&o.customerUid===user.uid)&&!(typeof b.trackingCode==="string"&&b.trackingCode.length>=16&&o.trackingCode===b.trackingCode))fail("Order or tracking code unavailable.",404);orderId=o.id;}
  if(s.platformSupport&&!ticketTypes.includes(b.ticketType??"New"))fail("Choose a valid ticket type.");
  const at=new Date(now).toISOString(),t={...(s.platformSupport?{platform:true,ticketType:b.ticketType||"New"}:{}),id:b.id,accessHash,uid:user?.uid||null,email,name:clean(b.name,100),subject:clean(b.subject,160),category:b.category,orderId,status:"Open",priority:"Normal",assignee:null,createdAt:at,updatedAt:at,revision:1,firstReplyDue:now+policy.firstReplyHours*3600000,resolutionDue:now+policy.resolutionHours*3600000,firstReplyAt:null,resolvedAt:null,messages:[],history:[]};
  append(t,"Customer",b.text,false,s.platformSupport?"Admin":"Customer",b.messageId,now,platformMessage(s,t,b,false));audit(t,"Created",s.platformSupport?"Admin":"Customer",now,{to:t.status});(s.supportTickets??=[]).unshift(t);checkCapacity(s);return projection(t);
 }
 if(!["read","reply","reopen","close"].includes(op))fail("Unknown ticket operation.");
 const t=await access(s,b,user);if(s.platformSupport){t.platform=true;t.ticketType??="New";}if(op==="read")return projection(t);const previous=t.status;
 if(t.revision!==b.revision)fail("Ticket changed. Refresh.",409);
 if(op==="reply"){if(["Resolved","Closed"].includes(t.status)||!uuid(b.messageId))fail("Reopen the ticket before replying.",409);append(t,"Customer",b.text,false,s.platformSupport?"Admin":"Customer",b.messageId,now,platformMessage(s,t,b,false));t.status="Waiting staff";}
 else if(op==="reopen"){if(!["Resolved","Closed"].includes(t.status))fail("Ticket is already open.",409);t.status="Waiting staff";t.resolvedAt=null;t.resolutionDue=now+policy.resolutionHours*3600000;}
 else{if(t.status!=="Resolved")fail("Only resolved tickets can be closed.",409);t.status="Closed";}
 audit(t,op,s.platformSupport?"Admin":"Customer",now,previous!==t.status?{from:previous,to:t.status}:{});bump(t,now);checkCapacity(s);return projection(t);
}
function ticketForAgent(s,t){
 if(!s.platformSupport)return t;
 const row={...t,platform:true,ticketType:t.ticketType??"New"};
 if(!s.platformAgents){
  row.assignee=t.assignee?"assigned":null;
  row.history=t.history.filter(h=>h.action!=="assign");
 }
 return row;
}
export function supportAdminView(s,q,principal=null,now=Date.now()){
 const type=q.get("ticketType")||"All";if(!["All",...ticketTypes].includes(type))fail("Invalid ticket type filter.");
 const page=Number(q.get("page")||1),status=q.get("status")||"All",priority=q.get("priority")||"All",search=(q.get("search")||"").trim().toLowerCase().slice(0,160),assigned=q.get("assigned")||"All";
 if(!Number.isSafeInteger(page)||page<1||!["All",...statuses].includes(status)||!["All",...priorities].includes(priority)||!["All","Mine","Unassigned"].includes(assigned))fail("Invalid support filters.");
 const all=s.platformSupport?rows(s).map(t=>ticketForAgent(s,t)):rows(s);
 const counts={};for(const t of all)counts[t.status]=(counts[t.status]||0)+1;
 const filtered=all.filter(t=>(type==="All"||(t.ticketType||"New")===type)&&(status==="All"||t.status===status)&&(priority==="All"||t.priority===priority)&&(assigned==="All"||assigned==="Mine"&&t.assignee===principal?.id||assigned==="Unassigned"&&!t.assignee)&&(!search||[t.id,t.subject,t.email,t.name,String(t.orderId||"")].some(x=>x.toLowerCase().includes(search))));
 const sort=(a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt);filtered.sort(sort);
 const id=q.get("id"),detail=id?all.find(t=>t.id===id):null;if(id&&!detail)fail("Ticket unavailable.",404);
 return {policy:principal?{templates:supportPolicy(s).templates}:supportPolicy(s),agents:agents(s),counts,overdue:all.filter(t=>{const x=projection(t,true,now).sla;return x.firstReplyOverdue||x.resolutionOverdue;}).length,total:filtered.length,page,rows:filtered.slice((page-1)*30,page*30).map(t=>{const {messages,history,...summary}=projection(t,true,now);return summary;}),detail:detail?projection(detail,true,now):null,canReply:!principal||principal.permissions.includes("support.reply"),canAssign:!principal&&(!s.platformSupport||s.platformAgents!==undefined)};
}
export function supportAdminAction(s,b,principal=null,now=Date.now()){
 const t=rows(s).find(t=>t.id===b.id);if(!t||t.revision!==b.revision)fail("Ticket unavailable or changed. Refresh.",409);
 if(s.platformSupport){t.platform=true;t.ticketType??="New";}const before={status:t.status,priority:t.priority,ticketType:t.ticketType,assignee:t.assignee};
 const actor=principal?principal.name+" ("+principal.id+")":s.platformSupport?"Executive":"Primary Admin",op=b.operation;
 if(principal&&!principal.permissions.includes("support.reply"))fail("Support reply permission required.",403);
 if(op==="assign"){if(s.platformSupport&&!s.platformAgents)fail("Primary Executive required.",403);if(principal)fail("Primary Admin required.",403);if(b.assignee!==null&&!agents(s).some(a=>a.id===b.assignee))fail("Choose an active support agent.");t.assignee=b.assignee;}
 else if(op==="ticketType"&&s.platformSupport){if(!ticketTypes.includes(b.ticketType))fail("Invalid ticket type.");t.ticketType=b.ticketType;}
 else if(op==="priority"){if(!priorities.includes(b.priority))fail("Invalid priority.");t.priority=b.priority;}
 else if(op==="reply"||op==="note"){
  if(!uuid(b.messageId)||op==="reply"&&["Resolved","Closed"].includes(t.status))fail("Reopen the ticket before replying.",409);
  append(t,"Support",b.text,op==="note",actor,b.messageId,now,platformMessage(s,t,b,op==="note"));
  if(op==="reply"){t.firstReplyAt??=new Date(now).toISOString();t.status="Waiting customer";}
 }else if(op==="status"){
  const allowed={Open:["Waiting staff","Resolved"],"Waiting staff":["Waiting customer","Resolved"],"Waiting customer":["Waiting staff","Resolved"],Resolved:["Closed","Waiting staff"],Closed:["Waiting staff"]};
  if(!allowed[t.status]?.includes(b.status))fail("Invalid ticket status transition.",409);
  t.status=b.status;if(b.status==="Resolved")t.resolvedAt=new Date(now).toISOString();else if(b.status==="Waiting staff"&&t.resolvedAt){t.resolvedAt=null;t.resolutionDue=now+supportPolicy(s).resolutionHours*3600000;}
 }else fail("Unknown support action.");
 const field=op==="assign"?"assignee":op==="priority"?"priority":op==="ticketType"?"ticketType":"status";audit(t,op==="status"?"Status: "+b.status:op,actor,now,{...(op==="note"||(s.platformSupport&&op==="assign")?{internal:true}:{}),...(before[field]!==t[field]?{from:before[field],to:t[field]}:{})});bump(t,now);checkCapacity(s);return projection(ticketForAgent(s,t),true,now);
}

// A separate ticket namespace for merchant-to-platform requests. No access to
// merchant customer tickets or orders is transferred to the Executive inbox.
export function platformSupportModel(s,state,actor){
 // Only the primary Executive may see the assignment directory. Never commit it into a tenant.
 const primary=state?.executive?.email;
 const platformAgents=primary&&actor===primary
   ? [state.executive,...(state.executives||[]).filter(a=>a.status==="Active"&&Array.isArray(a.permissions)&&a.permissions.includes("support.manage"))]
       .map(a=>({id:a.email,name:state.executiveProfiles?.[a.email]?.name||a.email}))
   : undefined;
 return {platformAgents,id:s.id,platformSupport:true,orders:[],supportTickets:(s.platformSupportTickets||[]).map(t=>({...t,platform:true,ticketType:t.ticketType||"New"})),supportPolicy:{...defaults,enabled:true,title:"Buildzy platform support",availability:"Technical and account requests are accepted 24/7. A team member replies as available.",...(s.platformSupportPolicy||{})},version:0};}
export function commitPlatformSupport(s,model){s.platformSupportTickets=model.supportTickets;s.platformSupportPolicy=model.supportPolicy;}
export function platformMerchantIdentity(s){return {uid:"merchant:"+s.id,email:s.email};}
