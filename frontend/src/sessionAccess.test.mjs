import test from "node:test";
import assert from "node:assert/strict";
import {packageDenied,shouldLoseAccess} from "./sessionAccess.mjs";
test("package restrictions do not log out the signed-in merchant",()=>{for(const e of [{status:403,code:"PACKAGE_FEATURE_DISABLED",message:"Unavailable"},{status:403,message:"Functionality disabled for your current package."},{status:403,message:"Media access disabled for your current package."}]){assert.equal(packageDenied(e),true);assert.equal(shouldLoseAccess("/admin/custom-reports/dashboard",e),false);}});
test("genuine authentication failures continue to clear access",()=>{assert.equal(shouldLoseAccess("/admin/settings",{status:401,message:"Please sign in to an active store."}),true);assert.equal(shouldLoseAccess("/admin/settings",{status:403,message:"Store access: Inactive."}),true);assert.equal(shouldLoseAccess("/auth/admin/login",{status:401}),false);assert.equal(shouldLoseAccess("/admin/products",{status:500}),false);});
