// CERT-09-F: separate learning marks by payment configuration and payment environment.
// Legacy instance-only marks are retained but cannot establish sandbox/live completion.
export const paymentGuideEnvironments=Object.freeze(["sandbox","live"]);
export function paymentGuideProgressKey(instance,environment,index){
 if(typeof instance!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(instance)||!paymentGuideEnvironments.includes(environment)||!Number.isInteger(index)||index<0||index>99)return null;
 return "cert09-pay-"+environment+":"+instance+":"+index;
}
export function parsePaymentGuideProgressKey(key){
 const m=typeof key==="string"&&key.match(/^cert09-pay-(sandbox|live):([A-Za-z0-9_-]{1,80}):(0|[1-9][0-9]?)$/);
 return m?{environment:m[1],instance:m[2],index:Number(m[3])}:null;
}
export function summarizeGuideMarks(keys,steps){
 const required=[...new Set(keys.filter(k=>typeof k==="string"&&k.length>0))];
 const completed=required.filter(k=>steps&&Object.hasOwn(steps,k)&&steps[k]===true).length;
 return {completed,total:required.length,percent:required.length?completed===required.length?100:Math.floor(completed/required.length*100):null};
}
