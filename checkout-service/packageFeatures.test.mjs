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
test("menu permissions retain core account access and follow saved navigation and API grants",()=>{const g=packageGrants([{plan:"Trial",feature:navigationKey("productSeo"),enabled:0},{plan:"Trial",feature:"products.warehouses",enabled:0}],"Trial");assert.equal(navigationAllowed(g,"productSeo"),false);assert.equal(navigationAllowed(g,"storeSeo"),true);assert.equal(navigationAllowed(g,"warehouses"),false);assert.equal(navigationAllowed(g,"dashboard"),true);assert.equal(navigationAllowed(g,"plan"),true);assert.equal(adminMenuGroups.length,15);});

import {permissionTree,allKeys,checkboxKeys,permissionChanges} from "../frontend/src/packagePermissionTree.mjs";
test("permission tree covers all registered keys with individual navigation and group grants",()=>{const tree=permissionTree(packageFeatures),keys=tree.flatMap(allKeys);assert.deepEqual([...new Set(keys)].sort(),packageFeatures.map(f=>f.key).sort());assert.equal(keys.length,new Set(keys).size);const seo=tree.find(n=>n.id==="group-seo"),page=seo.children.find(n=>n.id==="page-storeSeo");assert.deepEqual(checkboxKeys(page),["navigation.storeSeo"]);assert.ok(checkboxKeys(seo).includes("seo.seo"));assert.ok(checkboxKeys(seo).includes("navigation.productSeo"));const saved={plans:[{name:"Trial",features:{products:true}}]},draft={plans:[{name:"Trial",features:{products:false}}]};assert.deepEqual(permissionChanges(saved,draft),[{plan:"Trial",feature:"products",enabled:false}]);});
