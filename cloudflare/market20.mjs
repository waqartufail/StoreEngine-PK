import {setup} from './qa1113Fixture.mjs';
import {paymentNames,navigationAllowed,paymentPage} from '../checkout-service/packageNavigation.mjs';
import {catalogEntry,gatewaySupportsMarket} from '../checkout-service/paymentCatalog.mjs';
import assert from "node:assert/strict";
for (const [i,[key,name]] of Object.entries(paymentNames).slice(0,13).entries()){
const id="ADM-R"+String(96+i).padStart(3,"0")+"-T01",notes=[];
try{
for(const plan of ['Launch','Apex']){
const x=await setup({plan}),a=(await x.login('a')).data.token;
const get=async path=>x.api('/admin/'+path,'GET',undefined,a);
const grants=await get('package-access');assert.equal(grants.code,200);
const page=paymentPage(key),allowed=navigationAllowed(grants.data,page);assert.equal(page,"payment-"+key);assert.equal(navigationAllowed({...grants.data,["navigation."+page]:false},page),false);assert.equal(navigationAllowed({...grants.data,"navigation.payments":false},page),false);
const cfg=catalogEntry(key);assert.equal(cfg.name,name);
const saved=await get('payment-providers');assert.equal(saved.code,allowed?200:403);
if(allowed)assert.ok(Array.isArray(saved.data));
for(const [country,currency] of [['PK','PKR'],['US','USD'],['AE','AED']]){
const active=gatewaySupportsMarket(key,country,currency);assert.equal(active,key==='safepay'&&country==='PK');assert.equal(active,cfg.countries.includes(country)&&cfg.currencies.includes(currency))}
assert.deepEqual((await get('package-access')).data,grants.data);
notes.push(plan+" page "+page+" allowed="+allowed+" provider read "+saved.code)}
console.log("WB "+JSON.stringify({id,status:"Passed",detail:name+" PK/PKR, US/USD, AE/AED via QA adapter catalog and navigation, explicit page and parent denial; "+notes.join(", ")}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Failed",detail:name+" "+e.message.slice(0,120)}));process.exitCode=1}}