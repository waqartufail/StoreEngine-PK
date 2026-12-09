import test from "node:test";import assert from "node:assert/strict";
import {regionalDomainAction,regionalHostRoute,regionalDestinationHost,regionalRequestCountry,regionalDomainView} from "../checkout-service/regionalDomains.mjs";
import {normalizeHostname,merchantDomain,domainStore} from "../checkout-service/domainAddon.mjs";
import {partitionSummary} from "./partition-storage.mjs";
import {globalMarkets,saveGlobalMarket} from "../checkout-service/globalMarkets.mjs";
const fixture=()=>{const a={id:1,slug:"a",version:0,businessCountry:"PK",marketRules:[{country:"PK",enabled:true},{country:"AE",enabled:true}],domainAddon:{license:{status:"Approved"},domain:{hostname:"www.brand.com",status:"Active"}}},b={id:2,slug:"b",version:0,businessCountry:"PK",marketRules:[{country:"PK",enabled:true}],domainAddon:{license:{status:"Approved"}}};return {a,b,state:{stores:[a,b]}};};
const configure=(state,s,country,hostname)=>regionalDomainAction(state,s,{action:"RegionalConfigure",country,hostname},false,normalizeHostname).domains.find(r=>r.hostname===hostname);
const connect=(state,s,r,ready)=>regionalDomainAction(state,s,{action:"RegionalConnect",requestId:r.requestId},false,normalizeHostname,{hostname:r.hostname,requestId:r.requestId,cloudflareId:"cf-"+r.requestId,ready});
test("regional DNS evidence, independent markets, shared namespace and replacement",()=>{
 const {a,b,state}=fixture(),pk=configure(state,a,"PK","pk.brand.com"),ae=configure(state,a,"AE","ae.brand.com");
 assert.equal(regionalHostRoute(state,pk.hostname),null);assert.throws(()=>regionalDomainAction(state,a,{action:"RegionalConnect",requestId:pk.requestId,ready:true},false,normalizeHostname));
 connect(state,a,pk,false);assert.equal(regionalHostRoute(state,pk.hostname),null);connect(state,a,pk,true);connect(state,a,ae,true);
 assert.equal(regionalRequestCountry(state,a,pk.hostname),"PK");assert.equal(regionalRequestCountry(state,a,ae.hostname),"AE");assert.throws(()=>regionalRequestCountry(state,b,pk.hostname));
 assert.equal(domainStore(state,ae.hostname),a);assert.throws(()=>configure(state,b,"PK",ae.hostname));assert.throws(()=>merchantDomain(state,b,"PUT",{action:"Configure",hostname:ae.hostname},[],true));
 const next=configure(state,a,"PK","pakistan.brand.com");assert.equal(regionalDestinationHost(state,a,"PK"),pk.hostname);connect(state,a,next,true);assert.equal(regionalHostRoute(state,pk.hostname).redirect,true);assert.equal(regionalDestinationHost(state,a,"AE"),ae.hostname);assert.equal(a.domainAddon.domain.hostname,"www.brand.com");
 const summary={...state,stores:state.stores.map(partitionSummary)};assert.equal(regionalHostRoute(summary,ae.hostname).country,"AE");
 regionalDomainAction(state,a,{action:"RegionalDisconnect",requestId:next.requestId,confirm:true},false,normalizeHostname);assert.equal(regionalHostRoute(state,pk.hostname),null);assert.equal(regionalHostRoute(state,next.hostname),null);assert.equal(regionalHostRoute(state,ae.hostname).country,"AE");
 assert.throws(()=>configure(state,b,"PK",next.hostname));assert.throws(()=>regionalDomainAction(state,a,{action:"RegionalCleanup",requestId:next.requestId,confirmCleanup:true},false,normalizeHostname));regionalDomainAction(state,a,{action:"RegionalCleanup",requestId:next.requestId,confirmCleanup:true},false,normalizeHostname,{removed:true,hostname:next.hostname,requestId:next.requestId});assert.ok(configure(state,b,"PK",next.hostname));
});
test("Executive market disable immediately blocks regional routing without deleting history",()=>{const {a,state}=fixture(),ae=configure(state,a,"AE","ae.brand.com");connect(state,a,ae,true);saveGlobalMarket(state,{...globalMarkets(state)[0],deliveryCountries:["PK"]});assert.equal(regionalHostRoute(state,ae.hostname),null);assert.equal(regionalDomainView(state,a).domains[0].routable,false);assert.throws(()=>regionalRequestCountry(state,a,ae.hostname));});

import {verifyRetiredRegionalDomain} from "./customDomains.mjs";
test("retired hostname reservation is released only after authenticated Pages absence",async()=>{
 const env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",CUSTOM_DOMAIN_ACCOUNT_ID:"test-account",CUSTOM_DOMAIN_TOKEN:"test-token"},now=Date.now(),row={hostname:"pk.brand.com",requestId:"r1",status:"Retired",retiredAt:new Date(now-180000).toISOString()};
 const mock=(domainStatus=404,project="storeengine-dev-web")=>async(url,opt)=>{assert.equal(new URL(url).hostname,"api.cloudflare.com");assert.equal(opt.headers.Authorization,"Bearer test-token");assert.equal(opt.redirect,"error");return url.endsWith("/domains/pk.brand.com")?new Response(null,{status:domainStatus}):Response.json({success:true,result:{name:project}});};
 assert.deepEqual(await verifyRetiredRegionalDomain(env,row,mock(),now),{removed:true,hostname:row.hostname,requestId:"r1"});await assert.rejects(()=>verifyRetiredRegionalDomain(env,row,mock(200),now));await assert.rejects(()=>verifyRetiredRegionalDomain(env,row,mock(404,"other-project"),now));await assert.rejects(()=>verifyRetiredRegionalDomain(env,{...row,retiredAt:new Date(now).toISOString()},mock(),now));
});
