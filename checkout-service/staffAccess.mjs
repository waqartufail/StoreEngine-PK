// Tenant-local staff identities. All authorization is evaluated on the current
// workspace revision; random epochs prevent deleted/recreated roles reusing sessions.
import {staffSeats,assertStaffSeat,staffSeatEntitled} from "./tierLimits.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
export const permissions=[
 ["catalog.read","Catalog","View products and prices"],["catalog.edit","Catalog","Edit product name, category, price, publication"],["catalog.create","Catalog","Create physical products"],
 ["inventory.read","Inventory","View stock and warehouse allocations"],["inventory.adjust","Inventory","Adjust physical / variant stock"],["inventory.transfer","Inventory","Transfer warehouse stock"],
 ["orders.read","Orders","View order and delivery information"],["orders.fulfill","Orders","Advance fulfillment status and record tracking"],["orders.cancel","Orders","Cancel eligible orders"],
 ["customers.read","Customers","View CRM customer contacts"],["customers.tags","Customers","Update customer tags"],
 ["reports.read","Reports","View operational order and stock counts"],["finance.read","Reports","View gross order totals and recorded refunds"],
 ["marketing.read","Marketing","View coupon and campaign summaries"],["support.read","Support","View customer support tickets"],["support.reply","Support","Reply, add notes and update ticket status"],["pos.sell","Point of Sale","Operate retail register"],["pos.discount","Point of Sale","Apply permitted retail discounts"],["pos.return","Point of Sale","Record retail returns and refunds"]
].map(([id,group,label])=>({id,group,label}));
const requires={"pos.discount":"pos.sell","pos.return":"pos.sell","support.reply":"support.read","catalog.edit":"catalog.read","catalog.create":"catalog.read","inventory.adjust":"inventory.read","inventory.transfer":"inventory.read","orders.fulfill":"orders.read","orders.cancel":"orders.read","customers.tags":"customers.read"};
export const staffPresets=[{name:"Retail cashier",permissions:["pos.sell"]},{name:"Retail supervisor",permissions:["pos.sell","pos.discount","pos.return"]},{name:"Catalog manager",permissions:["catalog.read","catalog.edit","catalog.create","inventory.read","inventory.adjust","inventory.transfer"]},{name:"Fulfillment",permissions:["orders.read","orders.fulfill","inventory.read","inventory.transfer"]},{name:"Customer support",permissions:["orders.read","customers.read","customers.tags","support.read","support.reply"]},{name:"Analyst",permissions:["reports.read","finance.read","marketing.read"]}];
const validIds=new Set(permissions.map(p=>p.id)),uuid=()=>crypto.randomUUID(),emailOf=v=>typeof v==="string"?v.trim().toLowerCase():"",nameOf=v=>typeof v==="string"?v.trim():"";
const model=s=>s.staffAccess||{revision:0,roles:[],staff:[]};
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
const hash=async v=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))));
export function staffIdFromVersion(version){return /^staff:([a-f0-9-]{36}):[a-f0-9-]{36}:[a-f0-9-]{36}:\d+$/.exec(String(version))?.[1]||null;}
export function isStaffSession(session){return session?.role==="admin"&&!!staffIdFromVersion(session.session_version);}
export function staffVersion(s,row,role){return "staff:"+row.id+":"+row.epoch+":"+role.epoch+":"+s.sessionVersion;}
export function staffPrincipal(s,session){
 if(!isStaffSession(session)||session.store_id!==s.id)return null;const m=model(s),row=m.staff.find(x=>x.id===staffIdFromVersion(session.session_version)),role=m.roles.find(r=>r.id===row?.roleId);
 if(!row||row.status!=="Active"||!row.uid||!role||!staffSeatEntitled(s,row,m.staff)||staffVersion(s,row,role)!==session.session_version)return null;
 return {id:row.id,name:row.name,email:row.email,roleId:role.id,roleName:role.name,permissions:role.permissions};
}
export function staffEmailReserved(state,email,except=null){return (state.stores||[]).some(s=>s.email===email||model(s).staff.some(r=>r.email===email&&r.id!==except));}
export function staffCandidate(state,email){const hits=(state.stores||[]).flatMap(s=>model(s).staff.filter(r=>r.email===emailOf(email)).map(row=>({shop:s,row})));return hits.length===1?hits[0]:null;}
export async function validStaffInvite(state,email,code,now=Date.now()){
 const found=staffCandidate(state,email);if(!found||!staffSeatEntitled(found.shop,found.row)||found.row.status!=="Invited"||found.row.expiresAt<=now||typeof code!=="string"||!/^[a-f0-9]{64}$/.test(code)||found.row.inviteHash!==await hash(code)||!model(found.shop).roles.some(r=>r.id===found.row.roleId))fail("Invitation unavailable or expired.",401);return found;
}
export async function acceptStaffLogin(state,user,code,now=Date.now()){
 const found=staffCandidate(state,user.email);if(!found||!user.verified||typeof user.uid!=="string"||!user.uid)fail("Check your email and password.",401);
 const {shop,row}=found,m=model(shop),role=m.roles.find(r=>r.id===row.roleId);if(shop.status!=="Active"||!role)fail("Staff access unavailable.",403);
 if(!["Invited","Active"].includes(row.status))fail("Staff access unavailable.",401);
 if(!staffSeatEntitled(shop,row,m.staff))fail("Staff access unavailable for this plan.",403);
 if(row.status==="Invited"){await validStaffInvite(state,user.email,code,now);row.status="Active";row.uid=user.uid;row.acceptedAt=new Date(now).toISOString();delete row.inviteHash;delete row.expiresAt;row.epoch=uuid();m.revision++;}
 else if(row.status!=="Active"||row.uid!==user.uid)fail("Staff access unavailable.",401);
 return {shopId:shop.id,version:staffVersion(shop,row,role)};
}
export function staffView(s){const m=model(s);return {revision:m.revision,quota:staffSeats(s,m.staff),permissions,presets:staffPresets,roles:m.roles.map(({epoch,...r})=>r),staff:m.staff.map(({inviteHash,uid,epoch,...r})=>({...r,identityBound:!!uid}))};}
export async function changeStaffAccess(state,s,b,now=Date.now()){
 const m=structuredClone(model(s));if(!Number.isSafeInteger(b.revision)||b.revision!==m.revision)fail("Team configuration changed. Refresh.",409);if(b.confirm!==true)fail("Confirm staff access change.");
 const role=m.roles.find(r=>r.id===b.roleId),row=m.staff.find(r=>r.id===b.staffId);let invitation=null;
 if(b.action==="SaveRole"){
  const name=nameOf(b.name),grants=b.permissions;
  if(!name||name.length>60||!Array.isArray(grants)||!grants.length||new Set(grants).size!==grants.length||grants.some(p=>!validIds.has(p)||requires[p]&&!grants.includes(requires[p]))||m.roles.some(r=>r!==role&&r.name.toLowerCase()===name.toLowerCase()))fail("Choose a unique role and valid permissions, including required read permissions.");
  if(b.roleId&&!role)fail("Role unavailable.",404);if(!role&&m.roles.length>=30)fail("Maximum 30 custom roles.");
  if(role)Object.assign(role,{name,permissions:[...grants],epoch:uuid()});else m.roles.push({id:uuid(),name,permissions:[...grants],epoch:uuid()});
 }else if(b.action==="DeleteRole"){
  if(!role||m.staff.some(r=>r.roleId===role.id&&r.status!=="Revoked"))fail("Reassign or revoke staff before deleting this role.",409);m.roles=m.roles.filter(r=>r!==role);
 }else if(b.action==="Invite"){
  const email=emailOf(b.email),name=nameOf(b.name);
  if(!role||!name||name.length>100||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||staffEmailReserved(state,email)||m.staff.length>=60)fail("Choose a unique staff email, name and role (maximum 60 records).");
  assertStaffSeat(s,m.staff,null);
  const code=hex(crypto.getRandomValues(new Uint8Array(32))),entry={id:uuid(),email,name,roleId:role.id,status:"Invited",epoch:uuid(),inviteHash:await hash(code),expiresAt:now+7*86400000,createdAt:new Date(now).toISOString()};
  m.staff.push(entry);invitation={email,code,expiresAt:entry.expiresAt};
 }else{
  if(!row)fail("Staff account unavailable.",404);
  if(b.action==="Reissue"){
   if(!["Invited","Revoked"].includes(row.status)||!role)fail("Choose an invited or revoked account and a role.");
   assertStaffSeat(s,m.staff,row);if(row.status!=="Revoked"&&!staffSeatEntitled(s,row,m.staff))fail("Staff seat is outside your current plan allowance.",409);
   const code=hex(crypto.getRandomValues(new Uint8Array(32)));Object.assign(row,{roleId:role.id,status:"Invited",epoch:uuid(),inviteHash:await hash(code),expiresAt:now+7*86400000});delete row.uid;delete row.acceptedAt;invitation={email:row.email,code,expiresAt:row.expiresAt};
  }else if(b.action==="AssignRole"){if(!role||row.status==="Revoked")fail("Choose an available role.");row.roleId=role.id;row.epoch=uuid();}
  else if(b.action==="Suspend"){if(row.status!=="Active")fail("Only active staff can be suspended.");row.status="Suspended";row.epoch=uuid();}
  else if(b.action==="Activate"){if(!staffSeatEntitled(s,row,m.staff)||row.status!=="Suspended"||!row.uid||!m.roles.some(r=>r.id===row.roleId))fail("Staff cannot be activated.");row.status="Active";row.epoch=uuid();}
  else if(b.action==="Revoke"){if(row.status==="Revoked")fail("Already revoked.");row.status="Revoked";row.epoch=uuid();delete row.inviteHash;delete row.expiresAt;}
  else if(b.action==="Delete"){if(row.status!=="Revoked")fail("Revoke staff before permanent deletion.",409);m.staff=m.staff.filter(x=>x.id!==row.id);}
  else if(b.action==="RevokeSessions"){if(row.status!=="Active")fail("Staff not active.");row.epoch=uuid();}
  else fail("Unknown team operation.");
 }
 m.revision++;s.staffAccess=m;s.version=(s.version||0)+1;return {...staffView(s),invitation};
}
export function requireStaffPermission(s,session,id){const p=staffPrincipal(s,session);if(!p)fail("Staff session expired or access changed. Sign in again.",401);if(!p.permissions.includes(id))fail("Staff permission denied.",403);return p;}
export function staffRouteAllowed(api,method){return (["/admin/settings","/admin/access","/admin/profile","/admin/audit"].includes(api)&&method==="GET")||api==="/admin/security"&&["GET","POST"].includes(method)||["/admin/staff-workspace","/admin/support","/admin/pos"].includes(api)&&["GET","POST"].includes(method);}
