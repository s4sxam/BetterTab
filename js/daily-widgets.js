import { extraWidgets } from './widgets-more.js';
import { dayKey, week } from './activity-core.js';
import { fetchForecast, currentPosition, iconColor, describe } from './weather.js';
import { fmtTime } from './timefmt.js';

const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const base={showName:true,theme:{},size:'4x2',sizes:['4x2']};
const localNoon=day=>new Date(day+'T12:00:00');
function refresh(){if (!document.hidden) document.querySelectorAll('.bt-daily,.bt-weather-refresh').forEach(body=>body.updateDaily());}
setInterval(refresh,60000);
document.addEventListener('visibilitychange',refresh);
document.addEventListener('bt-weather-change',refresh);
function editor(box,w,done,date=false) {
  const form=document.createElement('form');form.className='daily-form';
  form.innerHTML='<label>Name<input class="w-input" name="label" maxlength="38" required></label>'+
    (date?'<label>Event date<input class="w-input" name="date" type="date" required></label>':'')+
    '<button class="btn sm primary">Save</button>';
  form.elements.label.value=w.data.label;
  if (date) form.elements.date.value=w.data.date;
  form.onsubmit=e=>{
    e.preventDefault();
    const name=form.elements.label.value.trim();
    if(!name){form.elements.label.focus();return;}
    w.data.label=name;
    if(date) w.data.date=form.elements.date.value;
    done();
  };
  box.append(form);
}
export const dailyWidgets={
  rainwatch:{...base,name:'Rain outlook',description:'Hourly rain chances and current conditions for a city.',icon:icon('M6 15a4 4 0 1 1 .5-8A6 6 0 0 1 18 9a3 3 0 1 1 0 6M9 14l-2 5m7-5-3 7m7-4-1 3'),
    create:()=>({}),settings:w=>extraWidgets.forecast.settings(w).filter(s=>s.label==='Location'),
    mount(body,w,api){
      body.classList.add('bt-daily');
      let checked=0,token=0,identity='';
      function empty(s,retry=false) {
        body.innerHTML='<div class="daily-empty"><span></span><button type="button">Choose city</button></div>';
        body.querySelector('span').textContent=s;
        body.querySelector('button').onclick=api.openSettings;
        if(retry){
          const b=document.createElement('button');b.textContent='Retry';b.type='button';
          b.onclick=()=>{checked=0;body.updateDaily();};
          body.firstChild.append(b);
        }
      }
      body.updateDaily=async()=>{
        const target=w.data.place||api.settings().weatherLoc, unit=api.settings().weatherUnit;
        if(!target){empty('Choose a city for the next six hours.');return;}
        const key=JSON.stringify([target,unit,api.settings().clock24]);
        if(key===identity && Date.now()-checked<900000) return;
        checked=Date.now();identity=key;
        const turn=++token;
        if(!body.childElementCount)body.textContent='Checking weather…';
        try {
          const p=target.auto?await currentPosition():target;
          const fx=await fetchForecast(p.lat,p.lon,unit);
          if(turn!==token || !body.isConnected) return;
          const hours=fx.hourly.filter(h=>h.time>=fx.localTime.slice(0,13)).slice(0,6);
          if(!hours.length || !Number.isFinite(fx.temp))throw Error('No forecast');
          const values=hours.map(h=>h.rain).filter(Number.isFinite);
          api.setCount(target.name||'My location');
          body.innerHTML='<div class="rain-now"><span></span><b></b><small></small><strong></strong></div><div class="rain-hours"></div>';
          body.querySelector('.rain-now span').innerHTML=iconColor(fx.code,fx.isDay);
          body.querySelector('b').textContent=Math.round(fx.temp)+(unit==='fahrenheit'?'°F':'°C');
          body.querySelector('small').textContent=describe(fx.code);
          body.querySelector('strong').textContent=values.length?'Peak '+Math.round(Math.max(...values))+'%':'Chance unavailable';
          const row=body.querySelector('.rain-hours');
          hours.forEach((h,i)=>{
            const item=document.createElement('div');
            item.innerHTML='<b></b><div><i></i></div><span></span>';
            item.querySelector('i').style.height=(Number.isFinite(h.rain)?Math.min(100,Math.max(0,h.rain)):0)+'%';
            item.querySelector('b').textContent=h.rain==null?'–':Math.round(h.rain)+'%';
            item.querySelector('span').textContent=i?fmtTime(new Date(h.time),{minutes:false}):'Now';
            row.append(item);
          });
        } catch { if(turn===token)empty('Forecast unavailable.',true); }
      };
      body.updateDaily();
    }
  },
  habit:{...base,name:'Daily habit',description:'Check off a habit and follow your streak for the week.',icon:icon('M20 12a8 8 0 1 1-6-7.75M9 11l3 3 9-10'),
    create:()=>({label:'Read for 10 minutes',checks:{}}),
    connect:{title:'Edit habit',render:(box,w,{done})=>editor(box,w,done)},
    mount(body,w,api){
      body.classList.add('bt-daily');
      const data=w.data;
      body.innerHTML='<div class="habit-title"><button type="button" title="Rename habit"></button><span></span></div><div class="habit-days"></div>';
      body.querySelector('button').textContent=data.label;
      body.querySelector('button').onclick=api.openSettings;
      let lastDay='';
      body.updateDaily=(force=false)=>{
        const today=dayKey();
        if(!force && today===lastDay)return;
        lastDay=today;
        const d=new Date();
        if(!data.checks[today])d.setDate(d.getDate()-1);
        let streak=0;
        while(data.checks[dayKey(d)] && streak<36600) {streak++;d.setDate(d.getDate()-1);}
        api.setCount(streak?streak+' day streak':'');
        const days=week();
        body.querySelector('.habit-title span').textContent=days.filter(k=>data.checks[k]).length+' / 7';
        body.querySelector('.habit-days').replaceChildren(...days.map(day=>{
          const b=document.createElement('button');b.type='button';b.ariaPressed=String(!!data.checks[day]);
          b.title=b.ariaLabel=localNoon(day).toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
          b.innerHTML='<small></small><i></i>';
          b.querySelector('small').textContent=day===today?'Today':localNoon(day).toLocaleDateString(undefined,{weekday:'short'});
          b.querySelector('i').textContent=data.checks[day]?'✓':localNoon(day).getDate();
          b.onclick=()=>{
            if(data.checks[day])delete data.checks[day];else data.checks[day]=true;
            api.save();body.updateDaily(true);
            body.querySelectorAll('.habit-days button')[days.indexOf(day)]?.focus({preventScroll:true});
          };
          return b;
        }));
      };
      body.updateDaily();
    }
  },
  countdown:{...base,name:'Countdown',description:'Count days to a birthday, exam or trip.',icon:icon('M5 3h14M5 21h14M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4'),size:'2x2',sizes:['2x2','4x2'],
    create:()=>({label:'New year',date:(new Date().getFullYear()+1)+'-01-01'}),
    connect:{title:'Edit countdown',render:(box,w,{done})=>editor(box,w,done,true)},
    mount(body,w,api) {
      body.classList.add('bt-daily');
      body.innerHTML='<button type="button" class="count-body" title="Edit event"><span></span><b></b><small></small></button>';
      body.querySelector('button').onclick=api.openSettings;
      body.querySelector('span').textContent=w.data.label;
      body.updateDaily=()=>{
        const n=Math.round((Date.parse(w.data.date)-Date.parse(dayKey()))/86400000);
        body.querySelector('b').textContent=n===0?'Today':Math.abs(n)+(Math.abs(n)===1?' day':' days')+(n<0?' ago':'');
        body.querySelector('small').textContent=localNoon(w.data.date).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
      };
      body.updateDaily();
    }
  }
};
