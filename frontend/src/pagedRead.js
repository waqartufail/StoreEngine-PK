export async function readAllPages(api,path){
 if(!globalThis.NW_LOCAL?.checkoutOrigin||!/(^|\.)storeengine-(dev|qa)-web\.pages\.dev$/.test(globalThis.location?.hostname||""))return api(path);
 const rows=[];
 let total=null;
 for(let page=1;page<=10000;page++){
  const data=await api(path+"?page="+page+"&limit=50");
  if(Array.isArray(data)&&page===1)return data;
  if(!Array.isArray(data?.items)||!Number.isSafeInteger(data.total)||data.total<0||data.page!==page||data.limit!==50)throw Error("Invalid collection page.");
  if(total!==null&&total!==data.total)throw Error("Collection changed during loading. Refresh to retry.");
  total=data.total;rows.push(...data.items);
  if(rows.length===total)return rows;
  if(!data.items.length||rows.length>total)throw Error("Incomplete collection.");
 }
 throw Error("Collection exceeds pagination limit.");
}
