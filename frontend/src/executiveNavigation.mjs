// Tab-local navigation only; this is not an authorization or session credential.
export const executiveNavigationKey="buildzy.executive.navigation.v1";
const sections=new Set(["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Payment methods","Custom domains","Business Templates","Application Marketplace","AI Provider","Email Management","Executive accounts","User presence","Google settings","System Health","Database Backups","My profile","Themes & Appearance"]);
export function normalizeExecutiveNavigation(value,allowEmail){
 const page=sections.has(value?.page)&&(allowEmail||value.page!=="Email Management")?value.page:"Approvals";
 const storeId=page==="Approvals"&&Number.isSafeInteger(value?.storeId)&&value.storeId>0?value.storeId:null;
 return {page,storeId};
}
export function readExecutiveNavigation(storage,allowEmail){
 try{return normalizeExecutiveNavigation(JSON.parse(storage.getItem(executiveNavigationKey)||"null"),allowEmail);}catch{return {page:"Approvals",storeId:null};}
}
export function saveExecutiveNavigation(storage,value,allowEmail){
 try{storage.setItem(executiveNavigationKey,JSON.stringify(normalizeExecutiveNavigation(value,allowEmail)));}catch{/* Browser storage can be unavailable. */}
}
export function clearExecutiveNavigation(storage){
 try{storage.removeItem(executiveNavigationKey);}catch{/* Browser storage can be unavailable. */}
}
