// Observe just the API calls started by a poll, even if UI handlers catch
// failures to show a message. Never retry a mutation from this module.
let collecting;
export function observeRequest(promise) {
  if (collecting) collecting.push(promise.then(()=>0,error=>error?.status===429?Math.max(1,Math.min(120,Number(error.retryAfter)||61)):error?.code==="D1_DAILY_QUOTA"?Math.max(1,Math.min(86400,Number(error.retryAfter)||120)):1));
  return promise;
}

export function visiblePoll(run, interval, {immediate=false, focus=false}={}) {
  let timer, stopped=false, running=false, failures=0, retryAt=0;
  function schedule(delay) {
    clearTimeout(timer);
    if (!stopped && !document.hidden) timer=setTimeout(tick,delay);
  }
  async function tick() {
    if (running || stopped || document.hidden) return;
    if (retryAt>Date.now()) return schedule(retryAt-Date.now());
    running=true;
    const previous=collecting, calls=[];
    let ok=false,serverDelay=0;
    try {
      collecting=calls;
      let task;
      try { task=run(); } finally { collecting=previous; }
      await task;

    } catch { calls.push(1); }
    finally {
      serverDelay=Math.max(0,...await Promise.all(calls))*1000;
      ok=serverDelay===0;
      running=false;
      failures=ok?0:Math.min(4,failures+1);
      const delay=Math.max(serverDelay,Math.min(120000,interval*2**failures));
      retryAt=ok?0:Date.now()+delay;
      schedule(delay);
    }
  }
  function resume() {
    clearTimeout(timer);
    if (!document.hidden) void tick();
  }
  document.addEventListener("visibilitychange",resume);
  if(focus) window.addEventListener("focus",resume);
  if(immediate) void tick(); else schedule(interval);
  return ()=>{
    stopped=true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange",resume);
    if(focus) window.removeEventListener("focus",resume);
  };
}

// One instance per service client. No response cache, no sharing across
// sessions, query strings, tenants, client instances or mutation boundaries.
export function coalesceReads(send, sessionKey) {
  const inflight=new Map();
  let mutations=0;
  return async function request(path, method="GET", body, ...extra) {
    if(method!=="GET"){
      inflight.clear();
      mutations++;
      try {return await send(path,method,body,...extra);}
      finally {mutations--;inflight.clear();}
    }
    if(mutations || body!=null || extra.length || path.startsWith("/auth/"))
      return send(path,method,body,...extra);
    const key=JSON.stringify([path,sessionKey(path)]);
    const existing=inflight.get(key);
    if(existing) return structuredClone(await existing);
    const promise=send(path,method,body);
    inflight.set(key,promise);
    try {return await promise;}
    finally {if(inflight.get(key)===promise) inflight.delete(key);}
  };
}
