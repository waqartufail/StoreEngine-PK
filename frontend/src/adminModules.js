// Navigation metadata only. Backend authorization remains mandatory for future staff roles.
import {adminModules} from "../../checkout-service/packageNavigation.mjs";
export {adminModules};
export const pagePermissions=Object.freeze(Object.fromEntries(adminModules.flatMap(m=>m.items.map(page=>[page,"admin."+m.id+"."+page]))));
export const modulePermission=id=>"admin."+id;