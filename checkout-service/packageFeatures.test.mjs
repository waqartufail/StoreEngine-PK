import test from "node:test";
import assert from "node:assert/strict";
import {packageFeatures,packageGrants,featureAllowed,routeFeature,routeAllowed,staffModuleFeature,mediaAllowed} from "./packageFeatures.mjs";
test("plan grants remain isolated and revocation is reversible",()=>{
 const rows=[{plan:"Trial",feature:"products",enabled:0}];
 assert.equal(packageFeatures.filter(f=>!f.parent).length,15);
 assert.equal(featureAllowed(packageGrants(rows,"Trial"),"products"),false);
 assert.equal(featureAllowed(packageGrants(rows,"Monthly"),"products"),true);
 rows[0].enabled=1;
 assert.equal(featureAllowed(packageGrants(rows,"Trial"),"products"),true);
});
test("admin route mappings cover draft orders, marketing and analytics",()=>{
 for(const [route,key] of [["/admin/draft-orders","sales"],["/admin/marketing","marketing"],["/admin/newsletter-rule","marketing"],["/admin/subscribers","marketing"],["/admin/campaign-report","marketing"],["/api/admin/traffic","analytics"],["/admin/import-public","design"],["/admin/market-commerce","shipping"]])assert.equal(routeFeature(route),key);
 for(const route of ["/admin/access","/admin/profile","/admin/plans","/admin/package-access"])assert.equal(routeFeature(route),null);
});
test("delegated staff access requires underlying module",()=>{
 const grants=packageGrants([{plan:"Trial",feature:"products",enabled:0}],"Trial");
 assert.equal(featureAllowed(grants,staffModuleFeature("GET","inventory")),false);
 assert.equal(featureAllowed(grants,staffModuleFeature("POST",null,"createProduct")),false);
 assert.equal(featureAllowed(grants,staffModuleFeature("GET","orders")),true);
 assert.equal(mediaAllowed({design:false,products:false,marketing:false}),false);
 assert.equal(mediaAllowed({design:false,products:true,marketing:false}),true);
});

test("child grants are isolated, inherited and retained after parent revocation",()=>{const rows=[{plan:"Trial",feature:"products.warehouses",enabled:0},{plan:"Trial",feature:"products",enabled:0}];let g=packageGrants(rows,"Trial");assert.equal(routeAllowed(g,"/admin/products"),false);assert.equal(routeAllowed(g,"/admin/warehouses"),false);assert.equal(routeAllowed(packageGrants(rows,"Monthly"),"/admin/warehouses"),true);rows[1].enabled=1;g=packageGrants(rows,"Trial");assert.equal(routeAllowed(g,"/admin/products"),true);assert.equal(routeAllowed(g,"/admin/warehouses"),false);assert.equal(routeAllowed(g,"/api/admin/warehouses"),false);});

import {navigationAllowed,navigationKey,adminMenuGroups} from "./packageNavigation.mjs";
test("menu permissions retain core account access and follow saved navigation and API grants",()=>{const g=packageGrants([{plan:"Trial",feature:navigationKey("productSeo"),enabled:0},{plan:"Trial",feature:"products.warehouses",enabled:0}],"Trial");assert.equal(navigationAllowed(g,"productSeo"),false);assert.equal(navigationAllowed(g,"storeSeo"),true);assert.equal(navigationAllowed(g,"warehouses"),false);assert.equal(navigationAllowed(g,"dashboard"),true);assert.equal(navigationAllowed(g,"plan"),false);assert.equal(adminMenuGroups.length,15);});

import {permissionTree,allKeys,checkboxKeys,permissionChanges} from "../frontend/src/packagePermissionTree.mjs";
test("permission tree covers all registered keys with individual navigation and group grants",()=>{const tree=permissionTree(packageFeatures),keys=tree.flatMap(allKeys);assert.deepEqual([...new Set(keys)].sort(),packageFeatures.map(f=>f.key).sort());assert.equal(keys.length,new Set(keys).size);const seo=tree.find(n=>n.id==="group-seo"),page=seo.children.find(n=>n.id==="page-storeSeo");assert.deepEqual(checkboxKeys(page),["navigation.storeSeo"]);assert.ok(checkboxKeys(seo).includes("seo.seo"));assert.ok(checkboxKeys(seo).includes("navigation.productSeo"));const saved={plans:[{name:"Trial",features:{products:true}}]},draft={plans:[{name:"Trial",features:{products:false}}]};assert.deepEqual(permissionChanges(saved,draft),[{plan:"Trial",feature:"products",enabled:false}]);});

 test("four tier defaults are cumulative and Executive overrides take precedence",()=>{const launch=packageGrants([],"Launch"),momentum=packageGrants([],"Momentum"),scale=packageGrants([],"Scale"),apex=packageGrants([],"Apex");assert.equal(launch["products.products"],true);assert.equal(launch["staff.staff-access"],false);assert.equal(momentum["staff.staff-access"],true);assert.equal(momentum["shipping.market-rules"],false);assert.equal(scale["shipping.market-rules"],true);assert.equal(scale["developers.public-api"],false);assert.equal(apex["developers.public-api"],true);for(const key of Object.keys(launch)){assert.ok(!launch[key]||momentum[key]);assert.ok(!momentum[key]||scale[key]);assert.ok(!scale[key]||apex[key]);}assert.equal(packageGrants([{plan:"Launch",feature:"staff.staff-access",enabled:1}],"Launch")["staff.staff-access"],true);});

import {planLimits,assertGatewayCapacity,channelAllowedByGrants} from "./tierLimits.mjs";
test("tier differentiation includes canvas, AI, fixed channel quotas and payment configuration limits",()=>{for(const [name,n,canvas,ai] of [["Launch",1,false,false],["Momentum",3,true,false],["Scale",6,true,true],["Apex",6,true,true]]){const grants=packageGrants([],name);assert.equal(["daraz","meta","google","amazon","tiktok","ebay"].filter(c=>channelAllowedByGrants(grants,c)).length,n);assert.equal(grants["design.launch-studio"],canvas);assert.equal(grants["developers.ai-center"],ai);assert.equal(grants["channels.channel-requests"],name==="Apex");const limit=planLimits(name).gateways;if(limit!==null){const rows=Array.from({length:limit},()=>({}));assert.throws(()=>assertGatewayCapacity({plan:name},rows,null),/upgrade/);assert.doesNotThrow(()=>assertGatewayCapacity({plan:name},rows,rows[0]));assert.doesNotThrow(()=>assertGatewayCapacity({plan:name},rows.slice(1),null));}else assert.doesNotThrow(()=>assertGatewayCapacity({plan:name},Array.from({length:50},()=>({})),null));}assert.equal(packageGrants([{plan:"Launch",feature:"navigation.channel-amazon",enabled:1}],"Launch")["navigation.channel-amazon"],true);assert.equal(packageGrants([{plan:"Launch",feature:"navigation.channel-amazon",enabled:1}],"Launch")["navigation.channel-daraz"],false);});

import {includedTierHighlights} from "./planPresentation.mjs";
test("Launch and Momentum display permission-aware native advantages without changing higher tier grants",()=>{const launch=packageGrants([],"Launch"),momentum=packageGrants([],"Momentum");assert.equal(includedTierHighlights({name:"Launch",permissions:launch}).length,3);assert.equal(includedTierHighlights({name:"Momentum",permissions:momentum}).length,5);assert.equal(launch["analytics.custom-reports"],true);assert.equal(launch["products.supplier-api"],false);assert.equal(momentum["products.supplier-api"],true);assert.equal(momentum["channels.marketplace-replenishment"],true);assert.equal(momentum["developers.ai-center"],false);assert.equal(includedTierHighlights({name:"Launch",permissions:{...launch,"marketing.affiliates":false}}).length,2);});

import {domainIncluded,domainEntitled,staffSeats,staffSeatEntitled} from "./tierLimits.mjs";
test("tier changes recalculate domain and staff entitlements without deleting purchased licenses",()=>{const shop={plan:"Apex"};assert.equal(domainIncluded(shop),true);shop.plan="Scale";assert.equal(domainEntitled(shop),true);shop.plan="Momentum";assert.equal(domainEntitled(shop,true),false);shop.domainAddon={license:{status:"Approved"}};assert.equal(domainEntitled(shop),true);shop.plan="Launch";assert.equal(domainIncluded(shop),false);assert.equal(domainEntitled(shop),true);const rows=Array.from({length:11},(_,i)=>({id:i,status:"Active"}));shop.plan="Scale";assert.equal(staffSeats(shop,rows).limit,10);assert.equal(staffSeatEntitled(shop,rows[10],rows),false);shop.plan="Momentum";assert.equal(staffSeats(shop,rows).limit,3);assert.equal(staffSeatEntitled(shop,rows[3],rows),false);shop.plan="Apex";assert.equal(staffSeatEntitled(shop,rows[10],rows),true);});
