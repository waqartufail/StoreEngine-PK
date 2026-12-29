// Bounded, per-store daily aggregates; no customer identifiers or raw event logs.
export function searchTerm(value){
 if(typeof value!=="string")return "";
 const term=value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
 if(term.length<2||term.length>80||!/^[\p{L}\p{N}][\p{L}\p{N} ._'’-]*$/u.test(term)||/\d{7,}/.test(term))return "";
 return term;
}
async function ensure(db){await db.prepare("CREATE TABLE IF NOT EXISTS search_daily (store_id INTEGER NOT NULL, day TEXT NOT NULL, term TEXT NOT NULL, searches INTEGER NOT NULL, misses INTEGER NOT NULL, PRIMARY KEY(store_id,day,term))").run();}
const day=(offset=0)=>new Date(Date.now()-offset*86400000).toISOString().slice(0,10);
export async function recordSearch(db,shop,body){
 const term=searchTerm(body.term);
 if(!term||typeof body.noResults!=="boolean")return {recorded:false};
 await ensure(db);
 await db.batch([
 db.prepare("DELETE FROM search_daily WHERE store_id=? AND day<?").bind(shop.id,day(29)),
 db.prepare("INSERT INTO search_daily(store_id,day,term,searches,misses) SELECT ?,?,?,1,? WHERE EXISTS(SELECT 1 FROM search_daily WHERE store_id=? AND day=? AND term=?) OR (SELECT COUNT(*) FROM search_daily WHERE store_id=? AND day=?)<100 ON CONFLICT(store_id,day,term) DO UPDATE SET searches=searches+1,misses=misses+excluded.misses").bind(shop.id,day(),term,Number(body.noResults),shop.id,day(),term,shop.id,day())
 ]);
 return {recorded:true};
}
export async function searchReport(db,shop,days){
 await ensure(db);
 const since=day(days-1);
 const res=await db.batch([
 db.prepare("SELECT COALESCE(SUM(searches),0) AS total,COALESCE(SUM(misses),0) AS misses,COUNT(DISTINCT term) AS uniqueTerms FROM search_daily WHERE store_id=? AND day>=?").bind(shop.id,since),
 db.prepare("SELECT term,SUM(searches) AS searches,SUM(misses) AS misses FROM search_daily WHERE store_id=? AND day>=? GROUP BY term ORDER BY searches DESC,term LIMIT 25").bind(shop.id,since),
 db.prepare("SELECT term,SUM(misses) AS misses FROM search_daily WHERE store_id=? AND day>=? GROUP BY term HAVING SUM(misses)>0 ORDER BY misses DESC,term LIMIT 25").bind(shop.id,since)
 ]);
 return {...res[0].results[0],popular:res[1].results,noResults:res[2].results,days};
}
