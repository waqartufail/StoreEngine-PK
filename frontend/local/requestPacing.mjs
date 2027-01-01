// Client-side scheduling supplements server limits. Each original call
// is sent at most once. No stored request bodies or cross-session results.
const budgets=new Map([
  ["GET /admin/security",10],["GET /owner/security",10],
  ["GET /owner/app-marketplace-live-payouts",12],["GET /owner/app-marketplace-payouts",12],
  ["GET /owner/sql-archives",12],["GET /admin/ai-center",15],
  ["GET /admin/app-marketplace-subscriptions",15],
  ["PUT /admin/marketplaces",12],["POST /auth/signup",12]
]);
function routeBudget(path,method){
  const route=path.split("?")[0];
  if(method==="POST" && /^\/stores\/[a-z0-9-]+\/customer\/(account|history|addresses|payments|wishlist|rewards|marketing)$/.test(route))
    return [route.split("/customer/")[0]+"/customer",120];
  const key=(method==="POST" && route==="/admin/marketplaces"?"PUT":method)+" "+route;
  return budgets.has(key)?[key,budgets.get(key)]:null;
}
export function paceRequests(send,sessionKey,now=Date.now,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
  const lanes=new Map();
  return async function paced(path,method="GET",...args){
    const policy=routeBudget(path,method);
    if(!policy)return send(path,method,...args);
    const [key,limit]=policy;
    let lane=lanes.get(key);
    if(!lane){
      for(const [name,s] of lanes)if(!s.pending && !s.waiting && s.until<=now() && s.used.every(t=>t<=now()))lanes.delete(name);
      if(lanes.size>=128)return send(path,method,...args);
      lane={used:[],pending:0,waiting:0,until:0};
      lanes.set(key,lane);
    }
    const session=sessionKey(path);
    for(;;){
      const time=now();
      lane.used=lane.used.filter(t=>t>time);
      if(time>=lane.until && lane.used.length+lane.pending<limit)break;
      const slot=lane.used.length+lane.pending<limit?0:lane.used[0]||time+100;
      lane.waiting++;
      try{await sleep(Math.max(1,Math.max(slot,lane.until)-time));}finally{lane.waiting--;}
      if(sessionKey(path)!==session)throw Error("Session changed. Start the request again.");
    }
    lane.pending++;
    try{return await send(path,method,...args);}
    catch(error){
      if(error?.status===429)lane.until=now()+1000*Math.max(1,Math.min(120,Number(error.retryAfter)||61));
      throw error;
    }finally{
      lane.pending--;
      // Completion bounds server arrival even on a slow connection.
      lane.used.push(now()+61000);
    }
  };
}
