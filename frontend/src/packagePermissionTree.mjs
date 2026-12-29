import {adminMenuGroups,adminTabLabels,corePages,channelNames,paymentNames,channelPage,paymentPage,navigationKey,pageRoutes} from "../../checkout-service/packageNavigation.mjs";
const node=(id,label,keys=[],children=[],extra={})=>({id,label,keys,children,...extra});
export const allKeys=n=>[...new Set([...n.keys,...n.children.flatMap(allKeys)])];
// Individual menu entries change navigation only; shared API switches remain separate.
export const checkboxKeys=n=>n.core?[]:n.navigation?n.keys:allKeys(n);
const pageLabel=p=>p==="launchStudio"?"Buildzy Canvas":adminTabLabels[p]||p;
export function permissionTree(features){
 const byKey=new Map(features.map(f=>[f.key,f])),claimed=new Set();
 const leaves=(root,keys)=>keys.filter(k=>byKey.has(k)&&!claimed.has(k)).map(k=>{claimed.add(k);return node(k,byKey.get(k).label,[k],[],{api:true});});
 const under=root=>features.filter(f=>f.parent===root).map(f=>f.key);
 const roots=adminMenuGroups.map(m=>{
  const group=m.id;
  const pages=m.items.map(p=>{
   const children=[];
   if(p==="commerceChannels")for(const [id,label] of Object.entries(channelNames)){
    const prefix=id==="google"?["google-"]:id==="meta"?["meta-"]:[id+"-"];
    const keys=under("channels").filter(k=>prefix.some(x=>k.split(".")[1].startsWith(x)));
    children.push(node("channel-"+id,label,[navigationKey(channelPage(id))],leaves("channels",keys),{navigation:true}));
   }
   if(p==="payments")for(const [id,label] of Object.entries(paymentNames))children.push(node("payment-"+id,label,[navigationKey(paymentPage(id))],[],{navigation:true}));
   const route=pageRoutes[p];
   // Shared API entitlements appear only once, not as independent copies.
   if(route&&group!=="launch")children.push(...leaves(route.split(".")[0],[route]));
   if(p==="staffAccess")children.push(...leaves("staff",under("staff")));
   if(p==="mobileApp")children.push(...leaves("mobile",under("mobile")));
   if(p==="profile")children.push(node("certificates","Certificates",["certificates"],leaves("certificates",under("certificates"))));
   return node("page-"+p,pageLabel(p),corePages.has(p)?[]:[navigationKey(p)],children,{core:corePages.has(p),navigation:!corePages.has(p),shared:route||null});
  });
  if(group==="launch")pages.push(node("launch-api","Shared Launch Studio API",[],leaves("design",["design.launch-studio"])));
  const rootKeys=byKey.has(group)&&!byKey.get(group).parent?[group]:[];
  if(rootKeys.length){const remaining=leaves(group,under(group));if(remaining.length)pages.push(node(group+"-api","Additional / shared API permissions",[],remaining));}
  if(group==="settings")for(const root of ["staff","mobile"])if(byKey.has(root))pages.push(node(root+"-root",byKey.get(root).label,[root]));
  return node("group-"+group,m.name,rootKeys,pages,{group:true});
 });
 return roots;
}
export function permissionChanges(saved,draft){
 return draft.plans.flatMap(p=>Object.entries(p.features).filter(([key,v])=>v!==saved.plans.find(x=>x.name===p.name)?.features[key]).map(([feature,enabled])=>({plan:p.name,feature,enabled})));
}
