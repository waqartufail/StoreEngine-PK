export const journeySteps=["customer","shipping","discounts","payment","review"];
export const stepNames={customer:"Customer information",shipping:"Shipping",discounts:"Promotions & gift cards",payment:"Payment",review:"Review order"};
export const receiptParts=["icon","date","items","summary","address","status","tracking","continue","account"];
const choice=(v,options,fallback)=>options.includes(v)?v:fallback;
function flow(v={}){
 const steps=Array.isArray(v.steps)?[...new Set(v.steps.filter(x=>journeySteps.includes(x)&&x!=="review"))]:[];
 return {entry:choice(v.entry,["drawer","bag","checkout"],"drawer"),mode:choice(v.mode,["one","sequential","custom"],"one"),steps:[...steps,...journeySteps.filter(x=>x!=="review"&&!steps.includes(x)),"review"],coupon:v.coupon!==false,gift:v.gift!==false,savedAddress:v.savedAddress!==false,savedPayment:v.savedPayment!==false,signIn:v.signIn!==false};
}
export function readJourney(raw){
 let j=raw;try{if(typeof j==="string")j=JSON.parse(j);}catch{j={};}
 if(!j||typeof j!=="object")j={};
 const n=j.number||{},c=j.confirmation||{};
 return {guest:flow(j.guest||{}),signed:flow(j.signed||{}),number:{prefix:typeof n.prefix==="string"?n.prefix.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12):"",separator:choice(n.separator,["-","/","_",""],"-"),date:choice(n.date,["none","year","month","day"],"none"),digits:Math.max(1,Math.min(12,Number.isInteger(Number(n.digits))?Number(n.digits):1))},confirmation:{mode:choice(c.mode,["page","popup","inline"],"page"),heading:typeof c.heading==="string"?c.heading.slice(0,120):"",message:typeof c.message==="string"?c.message.slice(0,1000):"",parts:Object.fromEntries(receiptParts.map(k=>[k,typeof c.parts?.[k]==="boolean"?c.parts[k]:["summary","tracking","continue"].includes(k)]))}};
}
export function formatOrderNumber(id,date,number){
 const n=readJourney({number}).number;
 const d=String(date||"").slice(0,10).replace(/-/g,"");
 const part=n.date==="year"?d.slice(0,4):n.date==="month"?d.slice(0,6):n.date==="day"?d:"";
 return [n.prefix,part,String(id).padStart(n.digits,"0")].filter(Boolean).join(n.separator);
}
export function flowSteps(flow){return (flow.mode==="custom"?flow.steps:journeySteps).filter(k=>k!=="discounts"||flow.coupon||flow.gift);}
