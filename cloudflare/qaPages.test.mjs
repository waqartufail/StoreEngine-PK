import {onRequest} from "../functions/_middleware.js";
import assert from "node:assert/strict";import test from "node:test";
const origin="https://shop.example",brand={name:"Tea",seo:{title:"Tea title",description:"Good",redirects:[{from:"/old",to:"/index.html?product=1"}],robotsRules:"Disallow: /bag"},languages:{default:"en",packs:{en:{},ur:{}}}};
const product={id:1,name:"Tea product",stock:10,salePrice:100,seo:{title:"Tea product"}};
const d={brand,products:[product],content:{category:{tea:{title:"Tea category",seo:{title:"Tea category"}}},collection:{best:{title:"Best collection",seo:{title:"Best collection",canonical:origin+"/?collection=best"}}},blog:{story:{title:"Our story",seo:{title:"Our story"}}}}};
const env={API:{fetch:async req=>Response.json(req.url.includes("domain-route")?{slug:"tea",primary:"shop.example"}:d)},ASSETS:{fetch:async req=>new Response('<html><head><title>Original</title></head><body>{"apiOrigin":"","slug":""}</body></html>',{headers:{"Content-Type":"text/html"}})}};
const get=path=>onRequest({env,request:new Request(origin+path),next:()=>env.ASSETS.fetch()});
for(const [path,txt] of [['/robots.txt','Disallow: /bag'],['/sitemap.xml','product=1'],['/','hreflang="ur"'],['/?product=1','Tea product'],['/?category=tea','Tea category'],['/?collection=best','Best collection'],['/?blog=story','Our story']])test('served '+path,async()=>{let r=await get(path);assert.equal(r.status,200);const s=await r.text();assert.ok(s.includes(txt),s.slice(0,130))});
test('served redirect and remove',async()=>{const r=await get('/old');assert.equal(r.status,301);assert.equal(r.headers.get('location'),origin+'/index.html?product=1');brand.seo.redirects=[];assert.equal((await get('/old')).status,404)});
test('invalid product unpublished blog',async()=>{delete d.content.blog.story;for(const path of ['/?product=987','/?blog=story','/?category=missing','/?collection=missing']){const r=await get(path);assert.equal(r.status,404,path);assert.match(await r.text(),/noindex/)}});


import {sandboxCheckoutOrigin,sandboxMethods,beginSandboxPayment,finishSandboxPayment,findSandboxPayment,findSandboxReturn,sandboxStatus,canResumeEmbedded} from "./sandboxPayments.mjs";
const provider={id:"sp",name:"Safepay",environment:"sandbox",requestedEnabled:true,credentialVault:{}};
const input={requestId:"order-ref",expectedTotal:50,country:"PK"},access="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const sandboxEnv={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:"a".repeat(32)};
const setup=()=>{const shop={id:1,config:{payments:[]},paymentProviders:[provider],orders:[],stock:1};return {shop,state:{stores:[shop],nextOrder:1}};};
function checkout(s,d,b){s.stock--;if(s.stock<0)throw Error("Stock unavailable");const order={id:d.nextOrder++,requestId:b.requestId,total:b.expectedTotal,paymentMethod:b.paymentMethod};s.orders.push(order);return order;}
const data={token:"track_123",environment:"sandbox",state:"TRACKER_ENDED",metadata:{order_id:{value:"order-ref"}},purchase_totals:{quote_amount:{amount:5000,currency:"PKR"}},charge:{capture:{token:"cap_123",tracker:"track_123",kind:"CAPTURE",totals:{amount:5000,currency:"PKR"}}}};


for(const status of ["TRACKER_CANCELLED","TRACKER_EXPIRED","TRACKER_FAILED"])test('no evidence '+status,()=>{
const {shop,state}=setup();const {session}=beginSandboxPayment(shop,state,input,provider,access,checkout);session.status="pending";session.transactionId="track_123";finishSandboxPayment(shop,state,session,provider,{...data,state:status,charge:null},checkout);assert.equal(shop.stock,1);assert.equal(shop.orders.length,0);assert.equal(beginSandboxPayment(shop,state,input,provider,access,checkout).created,false)
});