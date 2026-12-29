// Explicit overlap decisions; never silently discard unrelated manual expenses.
const key=(date,category)=>JSON.stringify([date,category]);
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const cats=["Courier","Payment fees","Marketing","Marketplace fees"];
export function accountingConfig(s){const x=s.accountingPolicy||{};return {revision:x.revision||0,enabled:!!x.enabled,decisions:x.decisions||{}};}
export function configureAccounting(s,b){const p=structuredClone(accountingConfig(s));if(b.confirm!==true||b.revision!==p.revision)fail("Confirm accounting changes and refresh.",409);
 if(b.action==="accountingSettings"){if(typeof b.enabled!=="boolean")fail("Choose accounting mode.");p.enabled=b.enabled;}
 else if(b.action==="accountingOverlap"){if(!/^\d{4}-\d{2}-\d{2}$/.test(b.date||"")||!Number.isFinite(Date.parse(b.date))||new Date(b.date).toISOString().slice(0,10)!==b.date||!cats.includes(b.category)||!["manual","automatic","both","review"].includes(b.choice)||typeof b.fingerprint!=="string"||b.fingerprint.length>200000)fail("Select a valid overlap decision.");
 const k=key(b.date,b.category);if(b.choice==="review")delete p.decisions[k];else{if(Object.keys(p.decisions).length>=1000&&!p.decisions[k])fail("Overlap decision limit reached.",409);p.decisions[k]={choice:b.choice,fingerprint:b.fingerprint};}}
 else fail("Unknown accounting action.");p.revision++;s.accountingPolicy=p;return {saved:true};}
export function combineAccounting(s,report,evidence){const p=accountingConfig(s),manual=report.expenses||[],auto=evidence.entries||[],groups=new Map(),review=[],decisions=[],included=[],excluded=[];
 const add=(x,origin)=>{const k=key(x.date,x.category);if(!groups.has(k))groups.set(k,{date:x.date,category:x.category,manual:[],automatic:[]});groups.get(k)[origin].push(x);};manual.forEach(x=>add(x,"manual"));auto.forEach(x=>add(x,"automatic"));
 for(const [k,g] of groups){const m=g.manual.map(x=>({...x,origin:"Manual expense"})),a=g.automatic;const fingerprint=JSON.stringify([m.map(x=>[x.id,x.amount]).sort(),a.map(x=>[x.id,x.amount]).sort()]);const overlap=m.length&&a.length;const saved=p.decisions[k];const choice=overlap&&saved?.fingerprint===fingerprint?saved.choice:"review";
 if(!p.enabled){included.push(...m);excluded.push(...a.map(x=>({...x,reason:"Automatic P&L disabled"})));continue;}
 if(!overlap){included.push(...m,...a);continue;}
 decisions.push({date:g.date,category:g.category,manual:m.reduce((n,x)=>n+x.amount,0),automatic:a.reduce((n,x)=>n+x.amount,0),choice,fingerprint});
 if(choice==="manual"){included.push(...m);excluded.push(...a.map(x=>({...x,reason:"Merchant selected manual evidence"})));}
 else if(choice==="automatic"){included.push(...a);excluded.push(...m.map(x=>({...x,reason:"Merchant selected automatic evidence"})));}
 else if(choice==="both")included.push(...m,...a);
 else{included.push(...m);excluded.push(...a.map(x=>({...x,reason:"Unresolved overlap"})));review.push({source:"Overlap",date:g.date,reference:g.category,message:"Manual and automatic expenses overlap; confirm which evidence is distinct."});}}
 const automaticTotal=included.filter(x=>x.origin!=="Manual expense").reduce((n,x)=>n+x.amount,0),manualTotal=included.filter(x=>x.origin==="Manual expense").reduce((n,x)=>n+x.amount,0),expenseTotal=manualTotal+automaticTotal;if(!Number.isSafeInteger(expenseTotal))fail("Accounting total exceeds safe range.",413);
 const evidenceReview=p.enabled?(evidence.review||[]):[],partial=p.enabled&&(review.length>0||(evidence.reviewCount||0)>0),totals={...report.totals,manualExpenseTotal:manualTotal,automaticExpenseTotal:automaticTotal,expenseTotal,expenseGroups:Object.fromEntries([...new Set([...Object.keys(report.totals.expenseGroups||{}),...included.map(x=>x.category)])].map(c=>[c,included.filter(x=>x.category===c).reduce((n,x)=>n+x.amount,0)])),estimatedProfit:report.totals.grossProfit==null||partial?null:report.totals.grossProfit-report.totals.commission-expenseTotal};
 return {...report,totals,accounting:{enabled:p.enabled,revision:p.revision,partial,decisions,included,excluded,review:[...review,...evidenceReview].slice(0,200),reviewCount:review.length+(p.enabled?evidence.reviewCount||0:0)}};}
