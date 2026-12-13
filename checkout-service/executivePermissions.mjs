// Delegated Executive grants. Only the primary owner may administer grants.
// Existing accounts are denied by default; no implicit wildcard or role escalation.
export const executivePermissions=Object.freeze([
 ["stores.lifecycle","Store lifecycle (activate, suspend, resume, set plan)"],
 ["plans.manage","Subscription plans, fees and package features"],
 ["payments.manage","Platform gateway configuration and sandbox connectivity"],
 ["support.manage","Merchant support"],
 ["marketplace.review","Application marketplace review"],
 ["ai.manage","AI provider configuration"],
 ["activity.read","User presence and activity history"]
]);
const keys=new Set(executivePermissions.map(([key])=>key));
export function normalizeExecutiveGrants(value){
 if(!Array.isArray(value)||value.length>keys.size||new Set(value).size!==value.length||value.some(key=>!keys.has(key)))throw Object.assign(Error("Select valid Executive permissions."),{status:400});
 return [...value].sort();
}
export function executiveAccess(state,email){
 const primary=!!email&&email===state.executive?.email;
 const account=(state.executives||[]).find(x=>x.email===email&&!["Suspended","Deleted"].includes(x.status));
 return {primary,permissions:primary?[...keys]:account&&Array.isArray(account.permissions)?account.permissions.filter(k=>keys.has(k)):[]};
}
export function executiveAllowed(state,email,key){const access=executiveAccess(state,email);return access.primary||keys.has(key)&&access.permissions.includes(key);}
export function setExecutiveGrants(state,actor,email,permissions){
 if(!actor||actor!==state.executive?.email)throw Object.assign(Error("Primary Executive required."),{status:403});
 if(email===state.executive.email)throw Object.assign(Error("Primary Executive permissions cannot be changed."),{status:400});
 const target=(state.executives||[]).find(x=>x.email===email&&x.status!=="Deleted");
 if(!target)throw Object.assign(Error("Executive unavailable."),{status:404});
 target.permissions=normalizeExecutiveGrants(permissions);
 return executiveAccess(state,email);
}
