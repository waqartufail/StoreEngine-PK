const ttl=6*60*60*1000;
export async function referenceRate(currency,fetcher=fetch){
 if(currency==="PKR")return {currency,rate:1,date:null};
 if(!/^[A-Z]{3}$/.test(currency))throw Error("Unsupported currency.");
 const key="buildzy.fx.PKR."+currency;
 try{
  const cached=JSON.parse(localStorage.getItem(key)||"null");
  if(cached&&cached.currency===currency&&Number.isFinite(cached.rate)&&cached.rate>0&&/^\d{4}-\d{2}-\d{2}$/.test(cached.date)&&Date.now()-cached.fetchedAt>=0&&Date.now()-cached.fetchedAt<ttl)return cached;
 }catch{}
 const response=await fetcher("https://api.frankfurter.dev/v2/rate/pkr/"+currency.toLowerCase(),{signal:AbortSignal.timeout(8000),credentials:"omit"});
 if(!response.ok)throw Error("Reference exchange rate unavailable.");
 const d=await response.json();
 if(String(d.base).toUpperCase()!=="PKR"||String(d.quote).toUpperCase()!==currency||!Number.isFinite(d.rate)||d.rate<=0||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!Number.isFinite(Date.parse(d.date))||Date.now()-Date.parse(d.date)>7*86400000||Date.parse(d.date)>Date.now()+86400000)throw Error("Reference exchange rate unavailable or stale.");
 const result={currency,rate:d.rate,date:d.date,fetchedAt:Date.now()};
 try{localStorage.setItem(key,JSON.stringify(result));}catch{}
 return result;
}
