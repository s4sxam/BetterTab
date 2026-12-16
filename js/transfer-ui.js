// Shared by isolated content scripts and the new-tab widget.
(() => {
  const css=`
    .bt-jobs{display:grid;gap:10px;min-width:0;max-height:100%;overflow:auto;scrollbar-width:thin;scrollbar-color:#ffffff30 transparent}
    .bt-job{color:#f0f7fb;--ink:#81e5ca;font:500 12px/1.4 Inter,"Segoe UI",system-ui,sans-serif;letter-spacing:0;min-width:0;font-variant-numeric:tabular-nums}
    .bt-job+.bt-job{padding-top:9px;border-top:1px solid #ffffff16}
    .bt-job.up{--ink:#c7b8ff}.bt-job.stopped{--ink:#ffbd9a}
    .bt-line,.bt-meta{display:flex;align-items:center;justify-content:space-between;gap:6px}
    .bt-meta{color:#becad3;font-size:11.5px;flex-wrap:wrap;row-gap:1px}
    .bt-line b{font-size:13px;display:flex;align-items:center;gap:6px;font-weight:600}
    .bt-line svg{color:var(--ink);flex:none;width:16px;height:16px}
    .bt-line strong{color:var(--ink);margin-left:auto;font-size:13px;font-weight:650}
    .bt-line em{font-style:normal;color:#e8f2f6;font-size:12px;margin-left:5px;font-weight:600}
    .bt-track{height:5px;background:#ffffff1f;overflow:hidden;border-radius:9px;margin:9px 0 7px}
    .bt-track i{display:block;height:100%;background:var(--ink);border-radius:9px}
    .bt-track.unknown i{width:30%;animation:btMoving 1.45s ease-in-out infinite alternate}
    @keyframes btMoving{from{transform:translateX(-10%)}to{transform:translateX(245%)}}
    @media(prefers-reduced-motion:reduce){.bt-track.unknown i{animation:none}}
  `;
  function size(n) {
    const i=Math.min(4,Math.max(0,Math.floor(Math.log10(n||1)/3)));
    return +(n/1000**i).toFixed(i===0?0:n/1000**i>=100?0:1)+' '+['B','KB','MB','GB','TB'][i];
  }
  const rate=n=>size(n)+'/s';
  function eta(seconds) {
    const s=Math.ceil(seconds);
    if (s<60) return s+'s';
    if (s<3600) return Math.floor(s/60)+'m '+s%60+'s';
    if(s>=86400) return Math.floor(s/86400)+'d '+Math.floor(s/3600)%24+'h';
    return Math.floor(s/3600)+'h '+Math.floor(s/60)%60+'m';
  }
  const terminal=job=>['done','failed','canceled'].includes(job.phase);
  function details(j) {
    const end=terminal(j), up=j.dir==='up', ok=j.phase==='done', opaque=j.phase==='opaque';
    const known=!!j.total && !opaque;
    const pct=ok?100:known?Math.min(100,Math.floor(100*j.bytes/j.total)):null;
    const remain=known?Math.max(0,j.total-j.bytes):0;
    let label=up?'Uploading':'Downloading';
    if(j.phase==='paused')label='Paused';
    if(end) label=ok?(up?'Uploaded':'Downloaded'):j.phase==='canceled'?'Canceled':'Interrupted';
    let speed=j.speed!=null?rate(j.speed):'';
    const left = opaque ? size(j.total)+' file data' : ok ? (j.total?size(j.total):'Complete') :
      size(j.bytes)+(known?' / '+size(j.total):' transferred');
    let right=known? (100-pct)+'% left · '+size(remain):'Size unknown';
    if (end) right=ok?(j.total?'Complete':''):'Stopped';
    else if(opaque) right='Progress unavailable';
    else if (j.phase==='waiting') {right='Waiting for server';speed='';}
    else if (j.phase==='paused') speed='';
    else if(known && !remain) right='Finishing…';
    else if(known && j.speed>0) right+=' · ~'+eta(remain/j.speed);
    return {label,pct,left,right,speed};
  }
  function draw(box,jobs) {
    const scroll=box.scrollTop;
    box.replaceChildren(...jobs.map(j=>{
      const el=document.createElement('div'), {label,pct,left,right,speed}=details(j);
      el.className='bt-job '+j.dir+(j.phase==='failed'||j.phase==='canceled'?' stopped':'');
      el.innerHTML=`<div class="bt-line"><b><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${j.dir==='up'?'M12 17V3m-6 6 6-6 6 6':'M12 3v14m-6-6 6 6 6-6'}M4 20h16"/></svg>${label}</b><strong>${speed}</strong>${pct==null?'':'<em>'+pct+'%</em>'}</div>
        <div class="bt-track${pct===null && !terminal(j)?' unknown':''}" role="progressbar" aria-label="${label}" ${pct===null?'':'aria-valuenow="'+pct+'"'}><i style="width:${pct===null?(terminal(j)?0:30):pct}%"></i></div>
        <div class="bt-meta"><span>${left}</span><span>${right}</span></div>`;
      return el;
    }));
    box.scrollTop=scroll;
  }
  globalThis.BTTransferUI={css,draw,details,size,rate,terminal};
})();
