import {setup} from "./qa1113Fixture.mjs";import assert from "node:assert/strict";
import {navigationAllowed,channelPage} from "../checkout-service/packageNavigation.mjs";
import {marketplaceFinanceAllowed} from "../checkout-service/globalMarkets.mjs";
const all=["daraz","meta","google","amazon","tiktok","ebay"],notes=[],fail=[];
for(const [plan,limit] of [["Launch",1],["Momentum",3],["Scale",6],["Apex",6]])for(const businessCountry of ["PK","AE","US"]){
try{
const x=await setup({plan,businessCountry}),a=(await x.login("a")).data.token;
const read=async p=>{const r=await x.api("/admin/"+p,"GET",undefined,a);assert.equal(r.code,200);return r.data};
const grants=await read("package-access"),settings=await read("settings");
assert.equal(settings.region.businessCountry,businessCountry);
const visible=all.filter(k=>navigationAllowed(grants,channelPage(k)));
assert.deepEqual(visible,all.slice(0,limit));
for(const key of ["amazon","daraz","tiktok","ebay"]){
 const allowed=businessCountry==="PK";assert.equal(settings.region.allowedMarketplaces.includes(key),allowed);
 assert.equal(marketplaceFinanceAllowed({},x.a,key),allowed)
}
assert.deepEqual((await read("settings")).region.allowedMarketplaces,settings.region.allowedMarketplaces);
assert.deepEqual(await read("package-access"),grants);notes.push(plan+"/"+businessCountry+" "+visible.length)
}catch(e){fail.push(plan+"/"+businessCountry+" "+e.message.slice(0,80))}}
console.log("WB "+JSON.stringify({id:"ADM-R009-T02",status:fail.length?"Failed":"Passed",detail:"Synthetic countries on isolated QA only. Navigation filter and regional finance permissions verified across "+notes.join(", ")+" "+fail.join(", ")}));if(fail.length)process.exitCode=1