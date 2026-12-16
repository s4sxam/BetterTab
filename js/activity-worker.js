import { DEFAULT_ACTIVITY, credit, prune, hostOf, sample } from './activity-core.js';

const { storage, tabs, windows, downloads, alarms, idle, runtime } = chrome;
const TICK = 'bt-time-check';
let prefs = { ...DEFAULT_ACTIVITY };
let current = null, days = {};
const jobs = new Map();
const initialized = Promise.all([storage.local.get(['btActivity','btTimes']),storage.session.get('btFocus')]).then(([local, temp]) => {
  prefs = { ...DEFAULT_ACTIVITY, ...local.btActivity };
  days = local.btTimes || {};
  current = temp.btFocus || null;
});

// Serialize switches, idle transitions and alarm ticks. A single running
// session across all windows avoids counting two visible windows twice.
let pending = initialized;
function queue(fn) {
  const result = pending.then(fn);
  pending = result.catch(() => {});
  return result;
}
async function focusedHost() {
  if (!prefs.screen) return '';
  try {
    const win = await windows.getLastFocused();
    if (!win.focused || win.incognito || win.state === 'minimized' || await idle.queryState(60) !== 'active') return '';
    return hostOf((await tabs.query({active:true,windowId:win.id}))[0]);
  } catch { return ''; }
}
async function reconcile(clear=false) {
  const now = Date.now();
  const previous = JSON.stringify(days);
  if (clear) days = {};
  else if (current) credit(days, current, now);
  prune(days,now);
  const host = await focusedHost();
  current = host ? {host, at:now} : null;
  if (previous !== JSON.stringify(days)) await storage.local.set({btTimes:days});
  if (current) await storage.session.set({btFocus:current});
  else await storage.session.remove('btFocus');
}
function tick() { if (prefs.screen) queue(()=>reconcile()); }
async function configureClock() {
  if (prefs.screen) {
    idle.setDetectionInterval(60);
    if (!await alarms.get(TICK)) await alarms.create(TICK, { periodInMinutes: .5 });
  } else await alarms.clear(TICK);
}
tabs.onActivated.addListener(tick);
windows.onFocusChanged.addListener(tick);
idle.onStateChanged.addListener(tick);
alarms.onAlarm.addListener(a=>{ if (a.name === TICK) tick(); });
tabs.onUpdated.addListener((id,info,tab)=>{
  if (tab.active && (info.url || info.status==='complete')) tick();
  if (info.status==='loading') removePageJobs(id);
});
tabs.onRemoved.addListener(id=>{removePageJobs(id);tick();});

// No filenames, URLs, response data or file contents are retained. The
// overlay uses a short-lived ID to keep simultaneous transfers separate.
const done = job => ['done','failed','canceled'].includes(job.phase);
function finish(job,phase) {
  if (done(job)) return;
  job.phase=phase;
  job.updated=Date.now();
  if (phase==='done' && job.total) job.bytes=job.total;
  job.speed=null;
}
function snapshot() {
  const now=Date.now();
  const items=[];
  for(const [id,job] of jobs) {
    if (now-job.started < 300 && !done(job) && job.phase!=='paused') continue;
    if (done(job) && (job.updated-job.started < 300 || now-job.updated>2600)) continue;
    const speed = job.phase==='active' && now-job.updated>3500 ? 0 : job.speed;
    items.push({id, dir:job.dir, phase:job.phase, total:job.total, bytes:job.bytes, speed});
  }
  return items.sort((a,b)=>Number(done(a))-Number(done(b)));
}
let pushTimer;
function publish() {
  if (pushTimer) return;
  pushTimer = setTimeout(async()=>{
    pushTimer = null;
    const msg = {type:'bt:transfers', items:snapshot()};
    runtime.sendMessage(msg).catch(()=>{});
    if (!prefs.overlay) return;
    const active = await tabs.query({active:true});
    for (const t of active) {
      if (!t.incognito && /^https?:/.test(t.url || '')) tabs.sendMessage(t.id,msg,{frameId:0}).catch(()=>{});
    }
  },110);
}
let loopTimer, scanning=false, rescan=false;
function schedule() {
  clearTimeout(loopTimer); loopTimer=null;
  if ([...jobs.values()].some(j=>j.phase!=='paused')) loopTimer=setTimeout(scan,800);
}
async function scan() {
  await initialized;
  if (scanning) {rescan=true;return;}
  scanning=true;
  const before=jobs.size;
  try {
    let list=[];
    if (prefs.downloads) list=await downloads.search({state:'in_progress'});
    const seen = new Set(), now=Date.now();
    if (prefs.downloads) for (const dl of list) {
      if (dl.incognito || dl.byExtensionId === runtime.id) continue;
      const key = 'd'+dl.id;
      seen.add(key);
      let job=jobs.get(key);
      if (!job || done(job)) {
        const start=Date.parse(dl.startTime);
        job={dir:'down', started:Number.isFinite(start) ? Math.min(now,start) : now};
        jobs.set(key,job);
      }
      sample(job,dl.bytesReceived || 0,dl.totalBytes,now,dl.paused?'paused':'active');
    }
    for (const [id,job] of jobs) {
      if (done(job)) {
        if (now-job.updated>2650) jobs.delete(id);
      } else if (job.dir==='down' && !seen.has(id)) {
        const dl=prefs.downloads ? (await downloads.search({id:Number(id.slice(1))}))[0] : null;
        if (!dl) jobs.delete(id);
        else if(dl.state==='complete') finish(job,'done');
        else if(dl.state==='interrupted') finish(job,dl.error==='USER_CANCELED'?'canceled':'failed');
      } else if (job.dir==='up' && now-job.updated>90000) jobs.delete(id);
    }
  } finally {
    scanning=false;
    if (before || jobs.size) publish();
    if (rescan) {rescan=false;scan();} else schedule();
  }
}
downloads.onCreated.addListener(()=>scan());
downloads.onChanged.addListener(delta=>{
  const job=jobs.get('d'+delta.id);
  if (job && delta.state?.current==='complete') finish(job,'done');
  if (job && delta.state?.current==='interrupted') finish(job,delta.error?.current==='USER_CANCELED'?'canceled':'failed');
  scan();
});
downloads.onErased.addListener(id=>{if(jobs.delete('d'+id)) publish();});
function removePageJobs(tabId) {
  let changed=false;
  for(const [id,j] of jobs) if (j.tab===tabId) {jobs.delete(id);changed=true;}
  if (changed) publish();
}
function upload(msg,sender) {
  if (!prefs.uploads || !sender.tab || sender.tab.incognito || sender.frameId!==0 || !/^https?:/.test(sender.url || '')) return;
  const {key,bytes,total,phase}=msg;
  if (!Number.isSafeInteger(key) || ![bytes,total].every(x=>Number.isSafeInteger(x)&&x>=0)) return;
  if (!['active','opaque','waiting','done','failed','canceled'].includes(phase)) return;
  const id='u'+sender.tab.id+'-'+key, now=Date.now();
  let job=jobs.get(id);
  if (!job) {
    if (done(msg) || [...jobs.values()].filter(j=>j.tab===sender.tab.id).length>=16) return;
    job={dir:'up', tab:sender.tab.id, started:now};
    jobs.set(id,job);
  }
  if (done(job)) return;
  if (done(msg)) finish(job,phase);
  else sample(job,bytes,total,now,phase);
  publish();
  if (!loopTimer) schedule();
}
runtime.onMessage.addListener((msg,sender,respond)=>{
  if (sender.id!==runtime.id || !msg?.type) return;
  if (msg.type==='bt:upload') { initialized.then(()=>upload(msg,sender)); return; }
  if (msg.type==='bt:pull' && !sender.tab?.incognito) {
    initialized.then(()=>respond(snapshot()));return true;
  }
  if (sender.url!==runtime.getURL('newtab.html') && !sender.url?.startsWith(runtime.getURL('newtab.html')+'#')) return;
  if (msg.type==='bt:time' || msg.type==='bt:clearTime') {
    queue(async()=>{await reconcile(msg.type==='bt:clearTime');return days;}).then(respond,()=>respond(null));
    return true;
  }
});
storage.onChanged.addListener((changes,area)=>{
  if (area!=='local') return;
  if (changes.btActivity) queue(async()=>{
    const old=prefs;
    prefs={...DEFAULT_ACTIVITY,...changes.btActivity.newValue};
    if(old.screen!==prefs.screen) {await configureClock();await reconcile();}
    for (const [key,j] of jobs) if (!(j.dir==='up'?prefs.uploads:prefs.downloads)) jobs.delete(key);
    publish();scan();
  });
  if (changes.btTimes && !changes.btTimes.newValue) queue(async()=>{days={};current=null;await storage.session.remove('btFocus');});
});
queue(async()=>{await configureClock();await reconcile();});
initialized.then(scan);
