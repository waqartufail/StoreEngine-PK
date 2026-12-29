// Authenticated wholesale accounts and quote-to-order workflow. No client-supplied
// wholesale prices, tax, approval flags or credit balances are trusted.
import {checkout,availableStock} from "./engine.mjs";
import {businessCountry,requireRegionalDispatch} from "./globalMarkets.mjs";
import {rejectBlockedCheckout} from "./fraudRisk.mjs";
const fail=(m,status=409)=>{throw Object.assign(Error(m),{status});};
const str=(v,n,min=1)=>{if(typeof v!=="string"||v.trim().length<min||v.trim().length>n)fail("Check required wholesale fields.",400);return v.trim();};
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const cents=v=>{if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>100000000||Math.abs(v*100-Math.round(v*100))>1e-6)fail("Invalid PKR amount.",400);return Math.round(v*100);};
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const settings=s=>s.wholesaleSettings||{enabled:false,revision:0,quoteHours:72,groups:[]};
const accounts=s=>s.wholesaleAccounts||[],quotes=s=>s.wholesaleQuotes||[];
const methods=s=>(s.config?.payments||[]).filter(p=>p.enabled&&!p.marketGateway&&["cod","online"].includes(p.kind)).map(({name,kind})=>({name,kind}));
const enabled=s=>settings(s).enabled&&businessCountry(s)==="PK"&&s.brand?.homepage?.customerAuth?.enabled!==false;
function requireEnabled(s){if(!enabled(s))fail("Wholesale ordering is unavailable.",409);}
function requireAccount(s,uid){const a=accounts(s).find(x=>x.uid===uid&&x.status==="Approved"),g=settings(s).groups.find(x=>x.id===a?.groupId);if(!a||!g||!g.enabled)fail("An approved wholesale account and price list are required.",403);return {a,g};}
const visible=p=>p.published!==false&&(!p.publishAt||Date.parse(p.publishAt)<=Date.now())&&p.productType!=="digital";
export function configureWholesale(s,b){
 const old=settings(s);if(b.confirm!==true||b.revision!==old.revision)fail("Confirm the current wholesale configuration.");
 if(typeof b.enabled!=="boolean"||!integer(b.quoteHours,1,720)||!Array.isArray(b.groups)||b.groups.length>20)fail("Invalid wholesale configuration.",400);
 const ids=new Set(),names=new Set();let totalRules=0;
 const groups=b.groups.map(g=>{const id=g.id||crypto.randomUUID(),name=str(g.name,80);if(!uuid(id)||ids.has(id)||names.has(name.toLowerCase())||typeof g.enabled!=="boolean"||!Array.isArray(g.products)||g.products.length>500)fail("Invalid wholesale price list.",400);ids.add(id);names.add(name.toLowerCase());
  const seen=new Set(),products=g.products.map(r=>{const p=s.products.find(x=>x.id===r.productId);if(!p||p.productType==="digital"||seen.has(r.productId)||!integer(r.minimum,1,10000)||!integer(r.pack,1,10000)||!Array.isArray(r.tiers)||!r.tiers.length||r.tiers.length>10)fail("Invalid wholesale product rule.",400);seen.add(r.productId);totalRules++;let last=0,lastPrice=Infinity;
   const tiers=r.tiers.map(t=>{const price=cents(t.price);if(!integer(t.quantity,r.minimum,10000)||t.quantity<=last||price>lastPrice||t.quantity%r.pack!==0)fail("Tier quantities must increase in pack multiples and prices must not increase.",400);last=t.quantity;lastPrice=price;return {quantity:t.quantity,price:price/100};});
   if(tiers[0].quantity!==r.minimum)fail("First price tier must start at the minimum quantity.",400);return {productId:p.id,minimum:r.minimum,pack:r.pack,tiers};});
  return {id,name,enabled:g.enabled,minimumOrder:cents(g.minimumOrder)/100,products};});
 if(totalRules>2000)fail("Wholesale product rule limit reached.");
 if(accounts(s).some(a=>a.status==="Approved"&&!groups.some(g=>g.id===a.groupId)))fail("Reassign approved accounts before removing a price list.");
 s.wholesaleSettings={enabled:b.enabled,revision:old.revision+1,quoteHours:b.quoteHours,groups};s.version=(s.version||0)+1;capacity(s);return settings(s);
}
function priceFor(s,g,id,variantId,qty){
 const p=s.products.find(x=>x.id===id),r=g.products.find(x=>x.productId===id);
 if(!p||!visible(p)||!r||!integer(qty,r.minimum,10000)||qty%r.pack!==0||p.variants?.length&&!p.variants.some(v=>v.id===variantId)||!p.variants?.length&&variantId)fail("Wholesale product, minimum quantity or pack size changed.",409);
 return [...r.tiers].reverse().find(t=>qty>=t.quantity).price;
}
function calculate(s,state,a,g,input,quoteId,preview=true,expectedTotal=0,paymentReference=""){
 const payment=methods(s).find(p=>p.name===input.paymentMethod);if(!payment)fail("Choose an enabled manual payment method.");
 const b={...input,country:"PK",fulfillment:"delivery",customerUid:a.uid,customerEmail:a.email,source:"B2B",requestId:quoteId,expectedTotal,paymentReference:preview&&payment.kind!=="cod"?"Wholesale quote preview":paymentReference};
 if(!preview)rejectBlockedCheckout(s,b);
 if(s.orders.some(o=>o.requestId===quoteId))fail("Order reference already exists.");
 const shop=preview?structuredClone(s):s,world=preview?{...state,stores:state.stores.map(x=>x.id===s.id?shop:x)}:state;
 const context={preview,price:(id,v,q)=>priceFor(s,g,id,v,q),metadata:{quoteId,company:a.company,groupId:g.id,groupName:g.name,policyRevision:settings(s).revision}};
 const o=requireRegionalDispatch(world,shop,checkout(shop,world,b,context));
 if(cents(o.subtotal)<cents(g.minimumOrder))fail("Wholesale minimum order amount not reached.");
 return o;
}
const summary=o=>({items:o.items.map(({productId,variantId,productName,quantity,unitPrice,listPrice})=>({productId,variantId:variantId||null,productName,quantity,unitPrice,listPrice})),subtotal:o.subtotal,shipping:o.shipping,tax:o.tax,total:o.total});
const signature=o=>JSON.stringify(summary(o));
const capacity=s=>{if(new TextEncoder().encode(JSON.stringify([accounts(s),quotes(s),settings(s)])).length>4*1024*1024)fail("Wholesale storage capacity reached. Contact platform support.",413);};
function cleanInput(b){if(!Array.isArray(b.items)||!b.items.length||b.items.length>100)fail("Choose 1–100 wholesale lines.",400);const items=b.items.map(i=>{if(!integer(i.productId,1,Number.MAX_SAFE_INTEGER)||!integer(i.quantity,1,10000)||i.variantId!=null&&typeof i.variantId!=="string")fail("Invalid wholesale line.",400);return {productId:i.productId,variantId:i.variantId||null,quantity:i.quantity};});return {items,customerName:str(b.customerName,160),phone:str(b.phone,32),city:str(b.city,160),address:str(b.address,600),paymentMethod:str(b.paymentMethod,120),purchaseOrder:str(b.purchaseOrder||"",120,0)};}
const accountView=a=>a?(({uid,email,...rest})=>rest)(a):null;
const quoteView=q=>({id:q.id,status:q.status,revision:q.revision,createdAt:q.createdAt,expiresAt:q.expiresAt,company:q.company,summary:q.summary,input:q.input,note:q.note||"",orderId:q.orderId||null,reviewedAt:q.reviewedAt||null});
export function wholesaleAdminView(s,q){
 const page=Number(q.get("page")||1);if(!integer(page,1,100000))fail("Invalid page.",400);
 return {settings:settings(s),products:s.products.filter(x=>x.productType!=="digital").map(({id,name,salePrice})=>({id,name,salePrice})),accounts:accounts(s).map(a=>({...accountView(a),uid:a.uid,email:a.email})),quotes:quotes(s).slice((page-1)*30,page*30).map(x=>({...quoteView(x),uid:x.uid})),total:quotes(s).length,page};
}
export function wholesaleAdminAction(s,state,b,now=Date.now()){
 const at=new Date(now).toISOString();if(b.confirm!==true)fail("Confirm wholesale change.");
 if(b.operation==="account"){const a=accounts(s).find(x=>x.uid===b.uid);if(!a||a.revision!==b.revision||!["Approved","Rejected","Suspended"].includes(b.status))fail("Account changed. Refresh.");const g=settings(s).groups.find(x=>x.id===b.groupId&&x.enabled);if(b.status==="Approved"&&!g)fail("Choose an enabled price list.");a.status=b.status;if(g)a.groupId=g.id;a.note=str(b.note||"",500,0);a.revision++;a.reviewedAt=at;return accountView(a);}
 if(b.operation==="quote"){const q=quotes(s).find(x=>x.id===b.id);if(!q||q.revision!==b.revision||!["Requested","Approved"].includes(q.status)||!["Approved","Rejected"].includes(b.status)||q.status==="Approved"&&b.status!=="Rejected")fail("Quotation changed. Refresh.");
  if(b.status==="Approved"){requireEnabled(s);const {a,g}=requireAccount(s,q.uid);const order=calculate(s,state,a,g,q.input,q.id);if(signature(order)!==q.signature||q.groupId!==g.id||q.accountRevision!==a.revision||q.policyRevision!==settings(s).revision)fail("Pricing or delivery changed. Ask customer to submit a fresh quotation.");q.expiresAt=new Date(now+settings(s).quoteHours*3600000).toISOString();}
  q.status=b.status;q.note=str(b.note||"",500,0);q.reviewedAt=at;q.revision++;return quoteView(q);}
 fail("Unknown wholesale action.",400);
}
export function wholesaleCustomer(s,state,user,b,now=Date.now()){
 const uid=user.uid,op=b.operation,own=accounts(s).find(x=>x.uid===uid),at=new Date(now).toISOString();
 if(op==="account")return {enabled:enabled(s),account:accountView(own),quotes:quotes(s).filter(q=>q.uid===uid).slice(0,100).map(quoteView)};
 if(op==="apply"){requireEnabled(s);if(own&&["Pending","Approved","Suspended"].includes(own.status))fail("Application already exists or is suspended.");const entry={uid,email:user.email,company:str(b.company,160),contact:str(b.contact,160),phone:str(b.phone,32),registration:str(b.registration||"",80,0),status:"Pending",revision:(own?.revision||0)+1,createdAt:at};if(own){delete own.groupId;delete own.note;Object.assign(own,entry);}else{if(accounts(s).length>=1000)fail("Wholesale account limit reached.");(s.wholesaleAccounts??=[]).push(entry);}capacity(s);return accountView(entry);}
 if(op==="cancel"){const q=quotes(s).find(q=>q.id===b.id&&q.uid===uid);if(!q||q.revision!==b.revision||!["Requested","Approved"].includes(q.status))fail("Quotation unavailable.");q.status="Cancelled";q.revision++;return quoteView(q);}
 if(op==="order"){const prior=quotes(s).find(q=>q.id===b.id&&q.uid===uid&&q.status==="Ordered");if(prior)return {orderId:prior.orderId,quote:quoteView(prior)};}
 requireEnabled(s);const {a,g}=requireAccount(s,uid);
 if(op==="catalog"){const search=String(b.search||"").toLowerCase().slice(0,120),page=b.page??1;if(!integer(page,1,10000))fail("Invalid page.",400);const rows=g.products.flatMap(r=>{const p=s.products.find(x=>x.id===r.productId);if(!p||!visible(p))return [];return (p.variants?.length?p.variants:[null]).map(v=>({productId:p.id,variantId:v?.id||null,name:p.name+(v?" / "+v.label:""),sku:v?.sku||p.sku||"",stock:availableStock(s,p,v),minimum:r.minimum,pack:r.pack,tiers:r.tiers}));}).filter(x=>!search||[x.name,x.sku].some(v=>v.toLowerCase().includes(search)));return {group:g.name,minimumOrder:g.minimumOrder,methods:methods(s),total:rows.length,rows:rows.slice((page-1)*50,page*50)};}
 if(op==="request"){if(!uuid(b.id))fail("Invalid quotation request.",400);const prior=quotes(s).find(x=>x.id===b.id);if(prior){if(prior.uid!==uid)fail("Quotation unavailable.",404);return quoteView(prior);}if(quotes(s).length>=2000||quotes(s).filter(q=>q.uid===uid&&["Requested","Approved"].includes(q.status)&&(!q.expiresAt||Date.parse(q.expiresAt)>now)).length>=20)fail("Quotation capacity reached.");const input=cleanInput(b),o=calculate(s,state,a,g,input,b.id),q={id:b.id,uid,company:a.company,groupId:g.id,accountRevision:a.revision,policyRevision:settings(s).revision,status:"Requested",revision:1,createdAt:at,expiresAt:null,input,summary:summary(o),signature:signature(o)};(s.wholesaleQuotes??=[]).unshift(q);capacity(s);return quoteView(q);}
 if(op==="order"){const q=quotes(s).find(x=>x.id===b.id&&x.uid===uid);if(!q||q.status!=="Approved"||q.revision!==b.revision||Date.parse(q.expiresAt)<=now||q.groupId!==g.id||q.accountRevision!==a.revision||q.policyRevision!==settings(s).revision||b.confirm!==true)fail("Approved quotation expired or changed. Request a new quotation.");const preview=calculate(s,state,a,g,q.input,q.id);if(signature(preview)!==q.signature)fail("Price, tax, stock or shipping changed. Request a new quotation.");const payment=methods(s).find(p=>p.name===q.input.paymentMethod),reference=payment.kind==="cod"?"":str(b.paymentReference,120);const o=calculate(s,state,a,g,q.input,q.id,false,q.summary.total,reference);q.status="Ordered";q.orderId=o.id;q.revision++;return {orderId:o.id,quote:quoteView(q)};}
 fail("Unknown wholesale operation.",400);
}
