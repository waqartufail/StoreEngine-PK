// Daily reference FX rates for estimates only. Never use these to authorize a charge.
export const fxCurrencies=["USD","GBP","EUR","AED","SAR","INR","CAD","AUD","JPY"];
export async function fetchReferenceRates(fetcher=fetch,now=Date.now()){
 const u=new URL("https://api.frankfurter.dev/v2/rates");u.searchParams.set("base","PKR");u.searchParams.set("quotes",fxCurrencies.join(","));
 const response=await fetcher(u.href,{redirect:"manual",signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error("Reference rate service unavailable.");
 const data=await response.json();if(!Array.isArray(data)||data.length>100)throw Error("Invalid rate response.");
 const rows={};for(const x of data){const date=typeof x.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)?Date.parse(x.date):NaN;if(x.base!=="PKR"||!fxCurrencies.includes(x.quote)||typeof x.rate!=="number"||!Number.isFinite(x.rate)||x.rate<=0||x.rate>100000||!Number.isFinite(date)||date>now||now-date>7*86400000)continue;if(!rows[x.quote]||x.date>rows[x.quote].date)rows[x.quote]={rate:x.rate,date:x.date};}
 if(!Object.keys(rows).length)throw Error("No valid current PKR rates.");return rows;
}
export function applyReferenceRates(shop,rates,now=Date.now()){
 let changed=false;
 for(const row of shop.marketRules||[]){if(row.rateMode!=="automatic"||row.displayCurrency==="PKR")continue;const rate=rates[row.displayCurrency];if(!rate||row.rateDate&&rate.date<row.rateDate)continue;row.exchangeRate=rate.rate;row.rateDate=rate.date;row.rateCheckedAt=new Date(now).toISOString();changed=true;}
 if(changed)shop.version=(shop.version||0)+1;return changed;
}
