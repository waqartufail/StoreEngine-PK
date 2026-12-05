const ttl=30*60*1000;
export const catalogFallbackAllowed=e=>e?.network===true||e instanceof TypeError||[500,502,503,504].includes(e?.status);
export function publicCatalogCache(storage,scope,slug,now=Date.now){
 const key="buildzy.public-catalog.v1."+scope+"."+slug;
 return {
  save(data){if(data?.brand?.slug!==slug||!Array.isArray(data.products))return;try{storage.setItem(key,JSON.stringify({at:now(),data}));}catch{}},
  read(){try{const row=JSON.parse(storage.getItem(key)||"null");return row&&now()-row.at>=0&&now()-row.at<ttl&&row.data?.brand?.slug===slug&&Array.isArray(row.data.products)?row.data:null;}catch{return null;}},
  clear(){try{storage.removeItem(key);}catch{}}
 };
}
