(() => {
  if(chrome.extension.inIncognitoContext) return;
  const UI=globalThis.BTTransferUI;
  let settings=null, host, root, last=[], compact=false, dismissed=new Set(), lastPull=0;
  function enable() {
    window.dispatchEvent(new CustomEvent('bettertab-file-enable-v21',{detail:!!settings && settings.uploads!==false}));
  }
  window.addEventListener('bettertab-file-ready-v21',enable);
  let since=0, packets=0;
  window.addEventListener('bettertab-file-progress-v21',e=>{
    if (!settings || settings.uploads===false || typeof e.detail!=='string' || e.detail.length>180) return;
    if(Date.now()-since>1000){since=Date.now();packets=0;}
    if(++packets>100) return;
    try {
      // The page can also create DOM events. Accept a bounded numeric report
      // only, never privileged commands, filenames or page-supplied markup.
      const {key,bytes,total,phase}=JSON.parse(e.detail);
      if(![key,bytes,total].every(n=>Number.isSafeInteger(n)&&n>=0) ||
        !['active','opaque','waiting','done','failed','canceled'].includes(phase)) return;
      chrome.runtime.sendMessage({type:'bt:upload',key,bytes,total,phase}).catch(()=>{});
    } catch { /* ignore invalid reports and unloaded extension contexts */ }
  });
  function makePanel() {
    host=document.createElement('div');
    host.setAttribute('data-bettertab-transfers','');
    root=host.attachShadow({mode:'closed'});
    root.innerHTML=`<style>
      :host{all:initial!important;position:fixed!important;z-index:2147483647!important;display:block!important;width:max-content!important;max-width:calc(100vw - 28px)!important;color-scheme:dark!important;direction:ltr!important}
      :host{right:18px!important;bottom:18px!important}
      :host([data-bt-corner="left"]){left:18px!important;right:auto!important}
      :host([data-bt-corner="top"]){top:18px!important;bottom:auto!important}
      *{box-sizing:border-box}
      section{padding:14px 16px 15px;box-shadow:0 14px 40px #0004,0 2px 6px #0003;backdrop-filter:blur(22px);
        width:min(342px,calc(100vw - 28px));overflow:hidden;display:flex;flex-direction:column;gap:12px;
        border:1px solid #ffffff2b;border-radius:18px;background:linear-gradient(125deg,#182936f7,#101722f5);color:#eef6ff;
        font:500 13px/1.4 "Segoe UI",system-ui,sans-serif}
      header{display:flex;gap:5px;align-items:center;flex:none}
      header b{display:flex;align-items:center;gap:7px;font-size:12px;letter-spacing:.01em;font-weight:600;color:#cfdae5;margin-right:auto}
      header svg{color:#94ebd3}
      button{cursor:pointer;background:#ffffff0c;border:none;color:#e3edf7;display:grid;place-items:center;border-radius:8px;width:24px;height:24px;font:500 17px/1 system-ui}
      button:hover{background:#ffffff24}
      section.mini{width:auto;padding:8px 10px;border-radius:15px}
      section.mini .bt-jobs{display:none}
      section.mini b{margin:0 7px 0 2px;white-space:nowrap}
      ${UI.css}
      .bt-jobs{max-height:min(325px,55vh)}
      </style>
      <section aria-label="BetterTab transfers"><header><b><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h5l3-8 4 16 3-8h5"/></svg><span></span></b>
      <button type="button" id="fold"></button><button type="button" id="hide" title="Dismiss these transfers" aria-label="Dismiss these transfers">×</button>
      </header><div class="bt-jobs"></div></section>`;
    root.getElementById('fold').onclick=()=>{compact=!compact;paint(last);};
    root.getElementById('hide').onclick=()=>{for(const job of last)dismissed.add(job.id);paint(last);};
  }
  function paint(all) {
    last=all;
    dismissed=new Set([...dismissed].filter(id=>all.some(j=>j.id===id)));
    const rows=all.filter(j=>!dismissed.has(j.id));
    if (!settings || settings.overlay===false || document.hidden || !rows.length || !document.documentElement) {
      host?.remove();return;
    }
    if(!host)makePanel();
    host.dataset.btCorner=settings.corner||'right';
    root.querySelector('section').classList.toggle('mini',compact);
    const fold=root.getElementById('fold');
    fold.textContent=compact?'+':'−';fold.title=fold.ariaLabel=compact?'Expand transfers':'Minimize transfers';
    const info=UI.details(rows[0]);
    root.querySelector('header span').textContent=compact?[info.label,info.speed,info.pct==null?'':info.pct+'%',rows.length>1?'+'+(rows.length-1):''].filter(Boolean).join('  '):
      'BetterTab  ·  '+(rows.length===1?'File transfer':rows.length+' transfers');
    if(!compact) UI.draw(root.querySelector('.bt-jobs'),rows);
    if(!host.isConnected) document.documentElement.append(host);
  }
  function pull(){
    if(!settings || settings.overlay===false || document.hidden){host?.remove();return;}
    const token=++lastPull;
    try { chrome.runtime.sendMessage({type:'bt:pull'}).then(items=>{if(token===lastPull)paint(items||[]);}).catch(()=>host?.remove()); }
    catch {host?.remove();}
  }
  chrome.runtime.onMessage.addListener(msg=>{
    if(msg?.type==='bt:transfers'){lastPull++;paint(msg.items);}
  });
  function configure(data){settings=data||{};enable();pull();}
  chrome.storage.local.get('btActivity').then(v=>configure(v.btActivity)).catch(()=>{});
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local' && changes.btActivity) configure(changes.btActivity.newValue);});
  document.addEventListener('visibilitychange',pull);
  window.addEventListener('pageshow',pull);
})();
