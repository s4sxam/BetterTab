export const DEFAULT_ACTIVITY = { screen: false, downloads: true, uploads: true, overlay: true, corner: 'right' };

export function dayKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
export function week(at = Date.now()) {
  return Array.from({length:7}, (_,i) => {
    const d = new Date(at); d.setDate(d.getDate() - 6 + i); return dayKey(d);
  });
}
export function hostOf(tab) {
  if (!tab?.active || tab.incognito || tab.discarded) return '';
  try {
    const u = new URL(tab.url);
    return ['https:', 'http:'].includes(u.protocol) ? u.hostname : '';
  } catch { return ''; }
}
// Store duration only, indexed by local calendar date and hostname. Cap a
// missed heartbeat so waking a laptop cannot credit a whole night to a tab.
export function credit(days, session, now) {
  let t = session?.at;
  if (!session?.host || !Number.isFinite(t) || t >= now || now-t > 75000) return;
  const key = '@' + session.host;
  while (t < now) {
    const day = dayKey(new Date(t));
    const next = new Date(t); next.setHours(24,0,0,0);
    const end = Math.min(+next, now);
    const bucket = days[day] ||= {};
    bucket[key] = (Number(bucket[key]) || 0) + end-t;
    t = end;
  }
}
export function prune(days, now) {
  const keep = week(now);
  for (const day of Object.keys(days)) if (!keep.includes(day)) delete days[day];
}
export function rollup(days, count, now = Date.now()) {
  const map = new Map();
  const totals = week(now).slice(-count).map(day => {
    let sum = 0;
    for (const [host, duration] of Object.entries(days[day] || {})) {
      if (!host.startsWith('@') || !Number.isFinite(duration) || duration <= 0) continue;
      sum += duration;
      map.set(host.slice(1), (map.get(host.slice(1)) || 0) + duration);
    }
    return { day, sum };
  });
  const sites = [...map.entries()].sort((a,b) => b[1]-a[1]);
  return { totals, sites, total: totals.reduce((sum,d)=>sum+d.sum,0) };
}
export function clockDuration(ms) {
  const secs=Math.floor(ms/1000), minutes=Math.floor(secs/60), h=Math.floor(minutes/60);
  if (h) return h + 'h ' + minutes%60 + 'm';
  if (minutes) return minutes + 'm ' + secs%60 + 's';
  return secs + 's';
}

// Sliding byte counter. A zero speed after a stall is different from a speed
// that could not be measured at all.
export function sample(job, bytes, total, now, phase='active') {
  if (bytes < job.bytes || job.phase === 'paused' || phase !== 'active') job.samples = [];
  job.phase = phase;
  job.bytes = bytes;
  job.total = total >= bytes && total > 0 ? total : 0;
  const samples = job.samples ||= [];
  samples.push([now,bytes]);
  while (samples.length > 2 && samples[1][0] < now-3000) samples.shift();
  const dt = now - samples[0][0];
  job.speed = phase === 'active' && dt >= 250 ? (bytes-samples[0][1])*1000/dt : null;
  job.updated = now;
}
