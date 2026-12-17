import {bindingKey, environmentKey} from "./d1Metrics.mjs";

// Cache only successful schema setup and immutable deployment configuration.
// Pending I/O is confined to a single request wrapper (Workers request affinity).
const completed = new WeakMap(), pending = new WeakMap();
const TTL = 300_000, capacity = 48;
function entries(db) {
  const binding = bindingKey(db);
  if (!completed.has(binding)) completed.set(binding, new Map());
  return completed.get(binding);
}
function remember(cache, key, value, ttl=TTL) {
  if (cache.size >= capacity) cache.delete(cache.keys().next().value);
  cache.set(key, {value, expires:Date.now()+ttl});
  return value;
}
export function invalidateStatic(db) {
  completed.delete(bindingKey(db));
}
export function staticConfig(db, key, build) {
  if (!db) return build();
  const cache=entries(db), id=JSON.stringify([environmentKey(db),"config",key]);
  const hit=cache.get(id);
  if (hit && hit.expires>Date.now()) return hit.value;
  return remember(cache,id,Object.freeze(build()));
}
export async function ensureSchema(db, name, initialize, {scope="",deduplicate=true,ttl=TTL}={}) {
  const cache=entries(db), key=JSON.stringify([environmentKey(db),name,scope]);
  const current=cache.get(key);
  if (current?.expires>Date.now()) return current.value;
  if (!pending.has(db)) pending.set(db,new Map());
  const work=pending.get(db), prior=work.get(key);
  if (deduplicate && prior?.cache===cache) return prior.promise;
  const promise=Promise.resolve().then(initialize).then(value=>remember(cache,key,value,Math.min(ttl,3600000)));
  if (deduplicate) work.set(key,{cache,promise});
  try { return await promise; }
  finally { if (work.get(key)?.promise===promise) work.delete(key); }
}
