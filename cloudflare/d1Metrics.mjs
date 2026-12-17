// Only schema initialization may be reused. Data, permissions, maintenance
// flags and recovery markers are always read through the current request.
const bindings = new WeakMap(), environments = new WeakMap();
export const environmentKey = db => environments.get(db) ?? "";
export const deploymentKey = env => JSON.stringify([env?.PAGES_ORIGIN,env?.FIREBASE_PROJECT_ID]);
const labels = new Set(["access","package-access","products","orders","customers","settings","dashboard","stores","plans","presence","system-health","auth-email","custom-domains","revision","events","payment-webhook","payment-status","subscription-payments","password-reset","media"]);
export function routeLabel(path) {
  if (path==="/health") return path;
  const [,api,area,part,action]=path.split("/");
  if(api!=="api" || !["admin","owner","auth","stores"].includes(area)) return null;
  const store=area==="stores", name=store?action:part;
  return "/api/"+area+(store?"/:store":"")+(name?"/"+(labels.has(name)?name:":operation"):"");
}
export const bindingKey = db => bindings.get(db) ?? db;

export function instrumentBindings(env, metrics) {
  const DB = instrumentD1(env.DB, metrics);
  environments.set(DB,deploymentKey(env));
  if (!env.RECOVERY_DB) return {...env, DB};
  // Preserve identity for the separate-database check in databaseCutover.
  const RECOVERY_DB = env.RECOVERY_DB === env.DB ? DB : instrumentD1(env.RECOVERY_DB, metrics);
  environments.set(RECOVERY_DB,deploymentKey(env));
  return {...env, DB, RECOVERY_DB};
}

function instrumentD1(db, metrics) {
  const originals = new WeakMap();
  function record(result) {
    const meta = result?.meta;
    if (!meta || ![meta.rows_read,meta.rows_written,meta.duration].some(Number.isFinite)) return;
    metrics.rowsRead += Number(meta.rows_read) || 0;
    metrics.rowsWritten += Number(meta.rows_written) || 0;
    metrics.sqlMs += Number(meta.duration) || 0;
    metrics.measured++;
  }
  function wrap(statement) {
    const proxy = new Proxy(statement, {
      get(target, key) {
        const fn = target[key];
        if (typeof fn !== "function") return fn;
        if (key === "bind") return (...args) => wrap(fn.apply(target, args));
        if (!["all","run","raw","first"].includes(key)) return fn.bind(target);
        return async (...args) => {
          metrics.queries++;
          let result;
          try { result = await fn.apply(target, args); }
          catch (error) { metrics.failedCalls=(metrics.failedCalls||0)+1; throw error; }
          // first() returns application data, including possible "meta" fields.
          if (key === "all" || key === "run") record(result);
          return result;
        };
      }
    });
    originals.set(proxy, statement);
    return proxy;
  }
  const proxy = new Proxy(db, {
    get(target, key) {
      const fn = target[key];
      if (typeof fn !== "function") return fn;
      if (key === "prepare") return (...args) => {
        try { return wrap(fn.apply(target, args)); }
        catch (error) { metrics.failedCalls=(metrics.failedCalls||0)+1; throw error; }
      };
      if (key !== "batch") return fn.bind(target);
      return async statements => {
        metrics.queries += statements.length;
        let results;
        try { results = await fn.call(target, statements.map(s => originals.get(s) ?? s)); }
        catch (error) { metrics.failedCalls=(metrics.failedCalls||0)+1; throw error; }
        results.forEach(record);
        return results;
      };
    }
  });
  bindings.set(proxy, bindingKey(db));
  return proxy;
}
