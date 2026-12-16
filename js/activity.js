import * as store from './store.js';
import { DEFAULT_ACTIVITY, rollup, clockDuration } from './activity-core.js';
import { uiConfirm, uiAlert } from './ui-dialog.js';

const UI=globalThis.BTTransferUI;
const runtime=globalThis.chrome?.runtime;
const panel=document.getElementById('siteReport');
let prefs={...DEFAULT_ACTIVITY}, days={}, jobs=[], period=1;
let refreshSettings=()=>{};
const $=s=>panel.querySelector(s);
const device=()=>!!runtime?.id && !chrome.extension?.inIncognitoContext;
const icon = d => '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="'+d+'"/></svg>';
const timeIcon=icon('M22 12a10 10 0 1 1-10-10v10zm-6-9a9 9 0 0 1 5 5h-5z');
export const activityIcon=icon('M2 12h5l3-8 4 16 3-8h5');
const settings=()=>document.dispatchEvent(new Event('bt-open-activity'));
const shade=['#90ebd1','#c4b0ff','#76caff','#fec584','#f58fba','#c0e285'];
function notify() {
  document.querySelectorAll('.bt-card-live').forEach(el=>el.repaint?.());
  if (panel.open) renderReport();
}
async function setPref(name,value) {
  prefs={...prefs,[name]:value};
  notify();
  await store.set({btActivity:prefs});
}
async function readTimes() {
  if (!device()) return;
  const data=await runtime.sendMessage({type:'bt:time'}).catch(()=>null);
  if(data){ days=data; notify(); }
}
async function clearHistory(){
  if (!await uiConfirm({title:'Clear screen time?',message:'This removes all saved website time on this device. Tracking preferences stay the same.',confirmLabel:'Clear time',danger:true})) return;
  const result=await runtime.sendMessage({type:'bt:clearTime'}).catch(()=>null);
  if (!result) return uiAlert({title:'Couldn’t clear time',message:'Reload BetterTab and try again.'});
  days=result; notify();
}
export function activitySettings() {
  function toggle(key,label,hint) {
    return {type:'toggle',label,hint,get:()=>prefs[key],set:v=>setPref(key,v)};
  }
  return {id:'activity',title:'Transfers & screen time',icon:activityIcon,
    summary:()=> 'Website overlay '+(prefs.overlay?'on':'off')+' · Screen time '+(prefs.screen?'on':'off'),
    items:[
      toggle('overlay','Show transfers over websites','Dismiss or minimize the panel on any supported page'),
      {type:'segment',label:'Corner',when:()=>prefs.overlay,options:[{value:'left',label:'Bottom left'},{value:'right',label:'Bottom right'},{value:'top',label:'Top right'}],get:()=>prefs.corner,set:v=>setPref('corner',v)},
      toggle('downloads','Browser downloads','Show download speed, progress and time left when available'),
      toggle('uploads','Website uploads','File uploads on supported pages. Some sites only report start and finish.'),
      toggle('screen','Track screen time','Save focused website names and daily totals locally for 7 days. Pauses after 1 minute idle.'),
      {type:'buttons',label:'Screen time',buttons:[{label:'View sites',onClick:openReport},{label:'Clear',kind:'danger-ghost',onClick:clearHistory}]},
    ]};
}
export function initActivity(data,refresh) {
  prefs={...DEFAULT_ACTIVITY,...data.btActivity}; days=data.btTimes||{};
  refreshSettings=refresh;
  const css=document.createElement('style');css.textContent=UI.css;document.head.append(css);
  store.onChange(ch=>{
    if(ch.btTimes) days=ch.btTimes.newValue||{};
    if(ch.btActivity) {prefs={...DEFAULT_ACTIVITY,...ch.btActivity.newValue};refreshSettings();}
    if(ch.btTimes||ch.btActivity) notify();
  });
  if (!device()) return;
  runtime.onMessage.addListener(m=>{
    if(m?.type==='bt:transfers') {jobs=m.items; renderTransferCards();}
  });
  const sync=()=>{
    if(document.hidden)return;
    if(document.querySelector('.type-transfers')) fetchJobs();
    if(document.querySelector('.type-screentime')||panel.open)readTimes();
  };
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
}
function renderTransferCards() {
  document.querySelectorAll('.type-transfers .bt-card-live').forEach(el=>el.repaint?.());
}
let pulling=false;
async function fetchJobs() {
  if(!device() || pulling)return;
  pulling=true;
  try {
    jobs=await runtime.sendMessage({type:'bt:pull'})||[];
    renderTransferCards();
  } catch { /* extension reload */ }
  finally {pulling=false;}
}
function siteList(box,stats,limit) {
  const fragment=document.createDocumentFragment();
  for(const [i,[name,ms]] of stats.sites.slice(0,limit).entries()) {
    const row=document.createElement('div');
    row.className='site-row';
    row.innerHTML='<div><span></span><time></time></div><div class="site-meter"><i></i></div>';
    row.querySelector('span').textContent=name;
    row.querySelector('span').title=name;
    row.querySelector('time').textContent=clockDuration(ms);
    const bar=row.querySelector('i');bar.style.width=ms/stats.total*100+'%';bar.style.background=shade[i%shade.length];
    fragment.append(row);
  }
  box.replaceChildren(fragment);
}
function openReport(){
  if(!panel.open){panel.showModal();period=1;}
  renderReport(); readTimes();
}
function renderReport(){
  const stats=rollup(days,period);
  $('#screenTotal').textContent=clockDuration(stats.total);
  $('#screenSummary').textContent=stats.sites.length===1?'1 website':stats.sites.length+' websites';
  $('#screenToggle').textContent=prefs.screen?'Pause tracking':'Start tracking';
  $('#screenClear').disabled=!Object.keys(days).length;
  $('#screenState').textContent=prefs.screen?'Tracking active':'Tracking off';
  $('#screenState').classList.toggle('on',prefs.screen);
  for (const b of panel.querySelectorAll('[data-range]')) b.ariaPressed=String(+b.dataset.range===period);
  const graph=$('#screenWeek');
  graph.hidden=period!==7;
  const max=Math.max(1,...stats.totals.map(d=>d.sum));
  graph.replaceChildren(...stats.totals.map(({day,sum})=>{
    const dayBar=document.createElement('div');
    dayBar.innerHTML='<span></span><div><i></i></div><small></small>';
    dayBar.title=day+' · '+clockDuration(sum);
    dayBar.querySelector('span').textContent=sum?clockDuration(sum).split(' ')[0]:'–';
    dayBar.querySelector('i').style.height=sum/max*100+'%';
    dayBar.querySelector('small').textContent=new Date(day+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'});
    return dayBar;
  }));
  const list=$('#screenSites');
  siteList(list,stats);
  if (!stats.sites.length) list.textContent=prefs.screen?'Visit a website, then open a new tab to see your time here.':'Start tracking to see time spent on each website.';
}
for (const b of panel.querySelectorAll('[data-range]')) b.onclick=()=>{period=+b.dataset.range;renderReport();};
$('#screenToggle').onclick=()=>setPref('screen',!prefs.screen);
$('#screenClear').onclick=clearHistory;
$('#screenClose').onclick=()=>panel.close();
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();}});

const base={showName:true,size:'4x2',sizes:['4x2','4x4'],theme:{},create:()=>({})};
export const activityWidgets={
  transfers:{...base,name:'Transfer speeds',icon:activityIcon,description:'Live uploads, downloads, progress and time left.',
    mount(body,w,api){
      body.classList.add('bt-card-live');
      body.innerHTML=`<div class="speed-pair"><div><span>↓ Download</span><b></b></div><div><span>↑ Upload</span><b></b></div></div>
        <div class="bt-jobs"></div><footer><span></span><button type="button">Settings</button></footer>`;
      body.querySelector('button').onclick=settings;
      body.repaint=()=>{
        const active=jobs.filter(j=>!UI.terminal(j));
        api.setCount(active.length? active.length+' active':'');
        for (const [i,dir] of ['down','up'].entries()) {
          const group=active.filter(j=>j.dir===dir && j.phase!=='paused');
          const sum=group.reduce((total,j)=>total+(j.speed||0),0);
          const text=(!i?!prefs.downloads:!prefs.uploads)?'Off':group.some(j=>j.speed===null)?(sum?'≥ '+UI.rate(sum):'—'):UI.rate(sum);
          body.querySelectorAll('.speed-pair b')[i].textContent=text;
        }
        const list=body.querySelector('.bt-jobs');
        list.hidden=!jobs.length;UI.draw(list,jobs);
        body.querySelector('footer span').textContent=!device()?'Load as an extension':!prefs.downloads&&!prefs.uploads?'Monitoring off':jobs.length?'': 'No active transfers';
        body.querySelector('footer').hidden=!!jobs.length && w.size==='4x2';
      };
      body.repaint();fetchJobs();
    },settings:()=>[{label:'Transfer settings',run:settings,keepClosed:true}]
  },
  screentime:{...base,name:'Screen time',icon:timeIcon,description:'Time per website today and over the last 7 days.',
    mount(body,w,api){
      body.classList.add('bt-card-live');
      body.innerHTML='<div class="screen-card"><div><strong></strong><small></small><button type="button"></button></div><div class="site-rows"></div></div>';
      const btn=body.querySelector('button');
      btn.onclick=()=>{if(!prefs.screen && !Object.keys(days).length)setPref('screen',true);else openReport();};
      body.repaint=()=>{
        const stats=rollup(days,1);
        const empty=!prefs.screen && !Object.keys(days).length;
        api.setCount(prefs.screen?'Today':'Off');
        body.querySelector('strong').textContent=empty?'Off':clockDuration(stats.total);
        body.querySelector('small').textContent=empty?'Screen time':stats.sites.length+(stats.sites.length===1?' site':' sites');
        btn.textContent=empty?'Start tracking':'All sites';
        btn.disabled=!device();
        const rows=body.querySelector('.site-rows');
        siteList(rows,stats,w.size==='4x4'?8:3);
        if(!stats.sites.length) rows.textContent=!device()?'Load as an extension to track time.':empty?'Save focused website names and daily totals on this device for 7 days.':'Visit a site to see its time here. Background tabs and idle time are excluded.';
      };
      body.repaint(); if(device()) readTimes();
    },settings:()=>[{label:'View sites and privacy controls',run:openReport,keepClosed:true}]
  }
};
