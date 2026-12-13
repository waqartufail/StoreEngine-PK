// Package denial is an authorization result, not an expired login.
// Match the legacy message during rolling Worker/frontend deployments.
export function packageDenied(error){return error?.status===403&&(error.code==="PACKAGE_FEATURE_DISABLED"||/^(?:Functionality|Media access) disabled for your current package\.?$/i.test(String(error.message||"").trim()));}
export function shouldLoseAccess(path,error){return !path.startsWith("/auth/")&&(error?.status===401||error?.status===403&&!path.startsWith("/owner/")&&!packageDenied(error));}
