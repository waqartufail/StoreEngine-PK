import assert from "node:assert/strict";
import {test} from "node:test";
import {setup} from "./qa1113Fixture.mjs";
import {cleanAdvancedStore,safeStoreUrl} from "../checkout-service/advancedStore.mjs";
import {seoHead,catalogSitemap,robotsText} from "../checkout-service/seoPublic.mjs";
const product={name:"Variant test",category:"General",price:500,stock:0,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",netQuantity:null,netUnit:"",sku:"VAR-PARENT",variantOptionName:"Flavor",variantPlaceholder:"Choose your flavor",variants:[{id:"black",label:"Black / M",sku:"VAR-B-M",stock:2},{id:"white",label:"White / M",sku:"VAR-W-M",stock:3}]};
const init=async()=>{const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token,b=(await x.login("b")).data.token;
const api=(url,p,m="POST",t=a)=>x.api("/admin/"+url,m,p,t);
const create=await api("products",product);assert.ok(create.code<300,JSON.stringify(create.data).slice(0,94));return {x,a,b,api,id:create.data.id}};
for(const [v,q,total,allowed] of [["black",1,700,true],["black",2,1200,true],["black",3,1700,false],["black",0,200,false],["black",-1,200,false],["black",0.5,450,false],["unknown",1,700,false],[null,1,700,false],["white",1,700,true]])test("LIVE24 "+v+" x"+q,async()=>{
 const {x,id}=await init();
 const p={requestId:crypto.randomUUID(),items:[{productId:id,variantId:v,quantity:q}],customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:total};
 const call=()=>x.api("/stores/qa02-alpha/orders","POST",p);
 const r=await call();if(allowed){assert.equal(r.code,200,JSON.stringify(r.data).slice(0,110));assert.equal(r.data.total,total);assert.equal((await call()).data.id,r.data.id)}else assert.ok([400,409].includes(r.code))
});
test("E2E18 media and invalid input, URL and SEO output",async()=>{
 const {api}=await init();
 for(const image of ["data:image/png;base64,AAAA","data:image/svg+xml;base64,PHN2Zy8+","data:image/png;base64,"+"A".repeat(3500000)]){const r=await api("media",{image});assert.ok([400,413,415].includes(r.code),"media "+r.code)}
 for(const price of [-1,"not-a-number",null])assert.ok((await api("products",{...product,price,sku:"INVALID"})).code>=400);
 for(const url of ["javascript:void(0)","http://example.test","data:text/html,test","https://user:pass@example.com"])assert.equal(safeStoreUrl(url),"");
 const advanced=cleanAdvancedStore({announcement:{messages:[{text:"hello",url:"javascript:void(0)"}]},footer:{links:[{label:"No",url:"javascript:void(0)"}]}});assert.equal(advanced.announcement.messages[0].url,"");assert.equal(advanced.footer.links.length,0);
 const origin="https://example.com",slug="qa02-alpha",brand={name:"Test",seo:{title:"<script>inert</script>",noindex:true}};
 const head=seoHead({origin,slug,brand});assert.ok(!head.includes("<script>inert"));assert.match(head,/canonical/);assert.match(head,/noindex/);assert.deepEqual(catalogSitemap(origin,slug,{brand,products:[]}),[]);assert.match(robotsText(origin),/Disallow: .admin/)
});
test("E2E05 reject cross-store update and owner-only recovery",async()=>{
 const {x,a,b,api,id}=await init();
 for(const url of ["products/"+id,"orders/8888/status","orders/8888/tracking"]){const r=await api(url,{...product,version:1},url.startsWith("products")?"PUT":"PATCH",b);assert.ok(r.code>=400);assert.ok(!JSON.stringify(r.data).includes("VAR-PARENT"))}
 for(const t of [a,b])assert.ok([401,403].includes((await x.api("/owner/backups","GET",undefined,t)).code));
});