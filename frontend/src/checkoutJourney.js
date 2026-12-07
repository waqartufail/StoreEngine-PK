export const journeySteps=["customer","shipping","discounts","payment","review"];
export const stepNames={customer:"Customer information",shipping:"Shipping",discounts:"Promotions & gift cards",payment:"Payment",review:"Review order"};
export const receiptParts=["icon","date","items","summary","address","status","tracking","continue","account"];
const choice=(v,options,fallback)=>options.includes(v)?v:fallback;
function flow(v={}){
 const steps=Array.isArray(v.steps)?[...new Set(v.steps.filter(x=>journeySteps.includes(x)&&x!=="review"))]:[];
 return {entry:choice(v.entry,["drawer","bag","checkout"],"drawer"),mode:choice(v.mode,["one","sequential","custom"],"one"),steps:[...steps,...journeySteps.filter(x=>x!=="review"&&!steps.includes(x)),"review"],layout:choice(v.layout,["split","full","centered"],"split"),summaryPosition:choice(v.summaryPosition,["right","left","bottom"],"right"),summarySticky:v.summarySticky!==false,itemsStyle:choice(v.itemsStyle,["table","cards","compact"],"table"),thumbnail:choice(v.thumbnail,["none","small","medium","large"],"none"),summaryExtras:{savings:v.summaryExtras?.savings===true,zeroShipping:v.summaryExtras?.zeroShipping!==false},breadcrumb:choice(v.breadcrumb,["arrow","text","numbered","progress","none"],"arrow"),breadcrumbAlign:choice(v.breadcrumbAlign,["left","center","right"],"left"),paymentStyle:choice(v.paymentStyle,["radio","checkbox","cards","dropdown"],"radio"),review:typeof v.review==="boolean"?v.review:v.mode==="custom",header:v.header!==false,footer:v.footer===true,buttonAlign:choice(v.buttonAlign,["left","center","right","stretch"],"stretch"),shippingLabel:typeof v.shippingLabel==="string"?v.shippingLabel.slice(0,60):"",paymentLabel:typeof v.paymentLabel==="string"?v.paymentLabel.slice(0,60):"",placeLabel:typeof v.placeLabel==="string"?v.placeLabel.slice(0,60):"",coupon:v.coupon!==false,gift:v.gift!==false,savedAddress:v.savedAddress!==false,savedPayment:v.savedPayment!==false,signIn:v.signIn!==false};
}
export function readJourney(raw){
 let j=raw;try{if(typeof j==="string")j=JSON.parse(j);}catch{j={};}
 if(!j||typeof j!=="object")j={};
 const n=j.number||{},c=j.confirmation||{};
 return {guest:flow(j.guest||{}),signed:flow(j.signed||{}),number:{prefix:typeof n.prefix==="string"?n.prefix.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12):"",separator:choice(n.separator,["-","/","_",""],"-"),date:choice(n.date,["none","year","month","day"],"none"),digits:Math.max(1,Math.min(12,Number.isInteger(Number(n.digits))?Number(n.digits):1))},confirmation:{mode:choice(c.mode,["page","popup","inline"],"page"),layout:choice(c.layout,["full","centered"],"full"),header:c.header!==false,footer:c.footer===true,heading:typeof c.heading==="string"?c.heading.slice(0,120):"",message:typeof c.message==="string"?c.message.slice(0,1000):"",parts:Object.fromEntries(receiptParts.map(k=>[k,typeof c.parts?.[k]==="boolean"?c.parts[k]:["summary","tracking","continue"].includes(k)]))}};
}
export function formatOrderNumber(id,date,number){
 const n=readJourney({number}).number;
 const d=String(date||"").slice(0,10).replace(/-/g,"");
 const part=n.date==="year"?d.slice(0,4):n.date==="month"?d.slice(0,6):n.date==="day"?d:"";
 return [n.prefix,part,String(id).padStart(n.digits,"0")].filter(Boolean).join(n.separator);
}
export function flowSteps(flow){
 if(flow.mode==="sequential")return ["shipping","payment",...(flow.review?["review"]:[])];
 const steps=(flow.mode==="custom"?flow.steps:journeySteps).filter(k=>k!=="discounts"||flow.coupon||flow.gift);
 if(flow.mode==="custom"&&!flow.review)return [...steps.filter(k=>k!=="review"&&k!=="payment"),"payment"];
 return steps;
}
export function journeySectionVisible(flow,step,section){
 return flow.mode==="one"||step===section||(flow.mode==="sequential"&&step==="shipping"&&["customer","discounts"].includes(section));
}
