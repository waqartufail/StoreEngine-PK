const activeWindow = 90_000;
const visitWindow = 30 * 60_000;
const dateKey = (ms) => new Date(ms).toISOString().slice(0, 10);

export function trafficReport(store, now = Date.now()) {
  const data = store.traffic;
  const current = Object.values(data?.sessions || {}).filter(time => now - time < activeWindow).length;
  const days = Object.values(data?.days || {}).sort((a,b) => a.date.localeCompare(b.date));
  return { current, maximum: days.reduce((peak, day) => Math.max(peak, day.peak), 0), days };
}

export function recordVisit(store, id, now = Date.now()) {
  if (typeof id !== "string" || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id))
    throw Object.assign(new Error("Invalid visit ID."), { status: 400 });
  const data = store.traffic ??= { sessions: {}, days: {} };
  for (const [key, time] of Object.entries(data.sessions))
    if (now - time >= visitWindow) delete data.sessions[key];
  const date = dateKey(now);
  const day = data.days[date] ??= { date, visits: 0, peak: 0 };
  if (!data.sessions[id] || dateKey(data.sessions[id]) !== date) day.visits++;
  data.sessions[id] = now;
  const current = Object.values(data.sessions).filter(time => now - time < activeWindow).length;
  day.peak = Math.max(day.peak, current);
}
