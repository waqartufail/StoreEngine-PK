// Only schema initialization may be reused. Data, permissions, maintenance
// flags and recovery markers are always read through the current request.
const bindings = new WeakMap();
export const bindingKey = db => bindings.get(db) ?? db;

export function instrumentBindings(env, metrics) {
  const DB = instrumentD1(env.DB, metrics);
  if (!env.RECOVERY_DB) return {...env, DB};
  // Preserve identity for the separate-database check in databaseCutover.
  const RECOVERY_DB = env.RECOVERY_DB === env.DB ? DB : instrumentD1(env.RECOVERY_DB, metrics);
  return {...env, DB, RECOVERY_DB};
}

function instrumentD1(db, metrics) {
  const originals = new WeakMap();
  function record(result) {
    const meta = result?.meta;
    if (!meta) return;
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
          const result = await fn.apply(target, args);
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
      if (key === "prepare") return (...args) => wrap(fn.apply(target, args));
      if (key !== "batch") return fn.bind(target);
      return async statements => {
        metrics.queries += statements.length;
        const results = await fn.call(target, statements.map(s => originals.get(s) ?? s));
        results.forEach(record);
        return results;
      };
    }
  });
  bindings.set(proxy, bindingKey(db));
  return proxy;
}
