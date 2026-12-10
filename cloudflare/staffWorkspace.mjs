import {fraudHeld} from "../checkout-service/fraudRisk.mjs";
import {requireStaffPermission,staffPrincipal} from "../checkout-service/staffAccess.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const query=new URLSearchParams();
const page=(rows,q)=>{const p=Number(q.get("page")||1);if(!Number.isSafeInteger(p)||p<1)fail("Invalid page.");return {rows:rows.slice((p-1)*50,p*50),total:rows.length,page:p};};
const productFields=p=>({id:p.id,name:p.name,category:p.category,price:p.price,salePrice:p.salePrice,published:p.published!==false,version:p.version,productType:p.productType||"physical"});
const inventoryFields=p=>({id:p.id,name:p.name,version:p.version,productType:p.productType||"physical",rows:p.variants?.length?p.variants.map(v=>({variantId:v.id,label:v.label,stock:v.stock,allocations:v.warehouseStock||{main:v.stock}})):[{variantId:null,label:"Default",stock:p.stock,allocations:p.warehouseStock||{main:p.stock}}]});
const orderFields=o=>({id:o.id,orderNumber:o.orderNumber,createdAt:o.createdAt,revision:o.updatedAt||o.createdAt,status:o.status,fulfillmentHeld:fraudHeld(o),canCancel:!!o.isCod&&!o.paymentVerified&&!o.gatewayPayment&&!o.giftCardAmount&&["Pending","Confirmed","Processing"].includes(o.status)&&["Unbooked","Not required"].includes(o.booking),customerName:o.customerName,phone:o.phone,address:o.address,city:o.city,country:o.country,tracking:o.tracking,courier:o.courier,booking:o.booking,items:(o.items||[]).map(i=>({productName:i.productName,variant:i.variantLabel,quantity:i.quantity})),total:o.total});
export function staffWorkspace(state,s,session,method,b,q,route){
 const permit=id=>requireStaffPermission(s,session,id);
 if(method==="GET"){
  const view=q.get("view")||"catalog";
  if(view==="catalog"){permit("catalog.read");return page(s.products.map(productFields),q);}
  if(view==="inventory"){permit("inventory.read");return {...page(s.products.filter(p=>p.productType!=="bundle").map(inventoryFields),q),locations:[{id:"main",name:"Main warehouse"},...(s.warehouses||[])]};}
  if(view==="orders"){permit("orders.read");return page([...s.orders].reverse().map(orderFields),q);}
  if(view==="customers"){permit("customers.read");return page(route(state,["admin","customers"],query,"GET",{},s).map(({id,name,phone,city,tags,orderCount})=>({id,name,phone,city,tags,orderCount})),q);}
  if(view==="reports"){permit("reports.read");const counts={};for(const o of s.orders)counts[o.status]=(counts[o.status]||0)+1;return {orders:s.orders.length,products:s.products.length,stock:s.products.filter(p=>p.productType!=="bundle").reduce((n,p)=>n+(p.stock||0),0),statuses:counts};}
  if(view==="finance"){permit("finance.read");const orders=s.orders.filter(o=>o.status!=="Cancelled"),sum=k=>orders.reduce((n,o)=>n+Math.round(Number(o[k]||0)*100),0)/100;return {orders:orders.length,gross:sum("total"),shipping:sum("shipping"),tax:sum("tax"),recordedRefunds:s.orders.reduce((n,o)=>n+(o.refunds||[]).reduce((v,r)=>v+Math.round(Number(r.amount||0)*100),0),0)/100};}
  if(view==="marketing"){permit("marketing.read");return page((s.config.coupons||[]).map(c=>({code:c.code,enabled:c.enabled,kind:c.kind,value:c.value,minimum:c.minimum,starts:c.starts,expires:c.expires})),q);}
  fail("Unknown staff view.",404);
 }
 if(method!=="POST")fail("Unavailable.",404);
 if(b.action==="editProduct"||b.action==="stock"){
  permit(b.action==="stock"?"inventory.adjust":"catalog.edit");const p=s.products.find(x=>x.id===b.id);if(!p||p.version!==b.version)fail("Product changed. Refresh.",409);
  let update={...p};
  if(b.action==="editProduct"){
   if(!b.changes||!Object.keys(b.changes).length||Object.keys(b.changes).some(k=>!["name","category","price","published"].includes(k)))fail("Invalid catalog change.");
   update={...p,...b.changes};
  }else{
   if(p.productType==="bundle"||!Number.isSafeInteger(b.stock)||b.stock<0||b.stock>10000000)fail("Invalid stock.");
   if(p.variants?.length){if(!p.variants.some(v=>v.id===b.variantId))fail("Variant unavailable.");update.variants=p.variants.map(v=>v.id===b.variantId?{...v,stock:b.stock}:v);update.stock=update.variants.reduce((n,v)=>n+v.stock,0);}
   else{if(b.variantId!=null)fail("Variant unavailable.");update.stock=b.stock;}
  }
  route(state,["admin","products",String(p.id)],query,"PUT",update,s);return {ok:true};
 }
 if(b.action==="createProduct"){permit("catalog.create");const {name,category,price,weightKg}=b;route(state,["admin","products"],query,"POST",{name,category,price,weightKg,stock:0,costPrice:0,shippingCharge:0,description:"",sku:"",promoKind:"None",promoValue:0,promoLabel:"",imageUrl:"",published:false},s);return {ok:true};}
 if(b.action==="transfer"){permit("inventory.transfer");route(state,["admin","warehouses"],query,"PUT",{action:"transfer",productId:b.id,variantId:b.variantId,version:b.version,from:b.from,to:b.to,quantity:b.quantity},s);return {ok:true};}
 if(b.action==="status"){permit(b.status==="Cancelled"?"orders.cancel":"orders.fulfill");const o=s.orders.find(x=>x.id===b.id);if(!o||(o.updatedAt||o.createdAt)!==b.revision)fail("Order changed. Refresh.",409);if(b.status==="Cancelled"){if(!o.isCod||o.paymentVerified||o.gatewayPayment||o.giftCardAmount||!["Pending","Confirmed","Processing"].includes(o.status)||!["Unbooked","Not required"].includes(o.booking))fail("Only unpaid, unshipped COD orders can be cancelled by staff. Owner review required.",409);route(state,["admin","orders",String(o.id),"status"],query,"PATCH",{status:"Cancelled"},s);}else route(state,["admin","orders","bulk"],query,"POST",{ids:[o.id],status:b.status},s);return {ok:true};}
 if(b.action==="tracking"){permit("orders.fulfill");const o=s.orders.find(x=>x.id===b.id);if(!o||o.status==="Cancelled"||(o.updatedAt||o.createdAt)!==b.revision)fail("Order changed. Refresh.",409);route(state,["admin","orders",String(o.id),"tracking"],query,"PATCH",{tracking:b.tracking},s);return {ok:true};}
 if(b.action==="tags"){permit("customers.tags");route(state,["admin","customers","tags"],query,"PUT",{id:b.id,tags:b.tags},s);return {ok:true};}
 fail("Unknown delegated operation.",404);
}
