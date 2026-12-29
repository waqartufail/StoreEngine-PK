export async function readAllPages(api,path){
 if(!globalThis.NW_LOCAL?.checkoutOrigin||!/(^|\.)storeengine-(dev|qa)-web\.pages\.dev$/.test(globalThis.location?.hostname||""))return api(path);
 // Retry only a stale GET sequence, once. Never combine different snapshots.
 for(let attempt=0;attempt<2;attempt++){
  const rows=[];
  let snapshot,total;
  try{
   for(let page=1;page<=10000;page++){
    const query=new URLSearchParams({page:String(page),limit:"50"});
    if(snapshot)query.set("snapshot",snapshot);
    const data=await api(path+(path.includes("?")?"&":"?")+query);
    if(Array.isArray(data)&&page===1)return data;
    if(!Array.isArray(data?.items)||!Number.isSafeInteger(data.total)||data.total<0||data.page!==page||data.limit!==50||
       data.items.length!==Math.min(50,data.total-rows.length))throw Error("Invalid collection page.");
    if(data.total>50&&!/^[a-f0-9]{64}$/.test(data.snapshot||""))throw Error("Collection snapshot unavailable. Refresh to retry.");
    if(page>1&&(snapshot!==data.snapshot||total!==data.total))throw Object.assign(Error("Collection changed. Refresh to retry."),{status:409});
    snapshot=data.snapshot;total=data.total;rows.push(...data.items);
    if(rows.length===total)return rows;
   }
   throw Error("Collection exceeds pagination limit.");
  }catch(error){if(error.status!==409||attempt)throw error;}
 }
}
