import { calculate, rounded, units, convertValue } from './math.js';
import { rgbToHsl } from './palette.js';

const q = el => selector => el.querySelector(selector);
const button = (label, action, className='') => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label; b.className = className; b.onclick = action;
  return b;
};
function download(filename, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function choices(select, names, index=0) {
  select.replaceChildren(...names.map(n => new Option(n,n)));
  select.selectedIndex = index;
}

export function calculator(el,{copy}) {
  el.innerHTML = '<div class="calc-screen"><input id="calcInput" data-focus autocomplete="off" spellcheck="false" maxlength="160" aria-label="Expression" placeholder="0"><output></output></div><div class="calc-grid"></div><div class="tool-row"><small>Use ^ for powers and % for hundredths.</small><button>Copy result</button></div>';
  const $ = q(el), input = $('input'), out = $('output');
  let answer = '';
  function update() {
    answer = '';
    if (!input.value.trim()) { out.textContent = ''; return; }
    try { answer = rounded(calculate(input.value)); out.textContent = '= ' + answer; }
    catch (e) { out.textContent = e.message; }
  }
  function press(key) {
    let a = input.selectionStart, b = input.selectionEnd;
    if (key === 'C') input.value = '';
    else if (key === '⌫') input.setRangeText('', a === b ? Math.max(0,a-1) : a,b,'end');
    else if (key === '=') { if (answer) { input.value = answer; input.select(); } }
    else if (input.value.length < 160) {
      if (a===0 && b===input.value.length && /[+−×÷^%]/.test(key) && answer) a=b;
      input.setRangeText(key,a,b,'end');
    }
    update(); input.focus();
  }
  for (const key of ['C','(',')','⌫','7','8','9','÷','4','5','6','×','1','2','3','−','0','.','%','+','^','=']) {
    const b = button(key,()=>press(key), key==='='?'primary-key': /[0-9.]/.test(key)?'':'operator');
    if (key==='⌫') b.ariaLabel='Backspace';
    $('.calc-grid').append(b);
  }
  input.oninput = update;
  input.onkeydown = e => {
    if (e.key==='Enter' || e.key==='=') { e.preventDefault(); press('='); }
    if (answer && input.selectionStart===0 && input.selectionEnd===input.value.length && /^[+\-*/^%]$/.test(e.key)) input.setSelectionRange(input.value.length,input.value.length);
  };
  $('.tool-row button').onclick = ()=>copy(answer);
}

export function convert(el,{copy}) {
  el.innerHTML = '<label>Measurement<select id="measure"></select></label><div class="tool-row"><label>From<select id="unitFrom"></select></label><button id="swapUnits" aria-label="Swap units" title="Swap units">⇄</button><label>To<select id="unitTo"></select></label></div><label>Value<input data-focus id="amount" type="number" step="any" value="1"></label><div class="tool-result"><small>Result</small><output></output><span></span></div><button class="primary-key">Copy value</button>';
  const $ = q(el), category = $('#measure'), from = $('#unitFrom'), to = $('#unitTo'), input = $('#amount'), result=$('output');
  const recalc = () => {
    const val = rounded(convertValue(category.value,from.value,to.value,input.valueAsNumber));
    result.textContent = val || '—'; $('.tool-result span').textContent = val ? to.value : '';
    $('.primary-key').disabled = !val;
  };
  const reset = () => {
    const keys = Object.keys(units[category.value]);
    choices(from,keys); choices(to,keys,1); recalc();
  };
  choices(category,Object.keys(units)); reset();
  category.onchange=reset;
  input.oninput=from.onchange=to.onchange=recalc;
  $('#swapUnits').onclick=()=>{ [from.value,to.value]=[to.value,from.value]; recalc(); };
  $('.primary-key').onclick=()=>copy(result.textContent);
}

export function qr(el,{message}) {
  el.innerHTML = '<label>Link or text<textarea data-focus rows="3" placeholder="https://example.com" spellcheck="false" maxlength="1800"></textarea></label><div class="qr-well"><canvas hidden aria-label="Generated QR code"></canvas><small>Type above to create a QR code.</small></div><div class="tool-row"><small>Generated on your device.</small><button class="primary-key" disabled>Save PNG</button></div>';
  const $=q(el), input=$('textarea'), canvas=$('canvas'), info=$('.qr-well small'), save=$('button');
  let version=0, timer;
  async function render(v) {
    try {
      const {qrcode}=await import('../vendor/qr/qrcode.mjs');
      if (v !== version) return;
      qrcode.stringToBytes = s => Array.from(new TextEncoder().encode(s));
      const code=qrcode(0,'M'); code.addData(input.value,'Byte'); code.make();
      const n = code.getModuleCount(), scale=Math.max(4, Math.ceil(960/(n+8)));
      canvas.width=canvas.height=(n+8)*scale;
      const g=canvas.getContext('2d');
      g.fillStyle='#fff'; g.fillRect(0,0,canvas.width,canvas.height);
      g.fillStyle='#000';
      for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(code.isDark(y,x)) g.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
      canvas.hidden=false; save.disabled=false; info.hidden=true;
    } catch { info.textContent='Try a shorter link or message.'; }
  }
  input.oninput=()=>{
    clearTimeout(timer);
    version++; canvas.hidden=true; info.hidden=false; save.disabled=true;
    info.textContent=input.value?'Generating…':'Type above to create a QR code.';
    if(input.value) timer=setTimeout(()=>render(version),180);
  };
  save.onclick=()=>canvas.toBlob(blob=>blob?download('bettertab-qr.png',blob):message('Couldn’t create PNG.'));
}

export function text(el,{copy}) {
  el.innerHTML = '<textarea data-focus rows="8" aria-label="Text to edit" placeholder="Paste or type text…" spellcheck="false"></textarea><div class="text-metrics"></div><div class="text-edits"></div><div class="tool-row"><button id="undoText" disabled>Undo</button><button id="saveText">Save .txt</button><button class="primary-key">Copy text</button></div>';
  const $=q(el), input=$('textarea'), undo=$('#undoText');
  const history=[];
  function stats() {
    const s = input.value, count=(s.match(/\S+/gu)||[]).length;
    $('.text-metrics').textContent = count+' words   ·   '+Array.from(s).length+' characters   ·   '+(s ? s.split('\n').length : 0)+' lines';
    undo.disabled=!history.length;
  }
  for (const [label,fn] of [
    ['UPPERCASE',s=>s.toUpperCase()],['lowercase',s=>s.toLowerCase()],
    ['Title Case',s=>s.toLowerCase().replace(/(^|\s)\p{L}/gu,c=>c.toUpperCase())],
    ['Trim spaces',s=>s.split('\n').map(line=>line.trim().replace(/[ \t]+/g,' ')).join('\n')],
    ['Unique lines',s=>[...new Set(s.split('\n'))].join('\n')],['Clear',()=> '']
  ]) $('.text-edits').append(button(label,()=>{
    const next=fn(input.value);
    if (next===input.value) return;
    history.push(input.value); if(history.length>10) history.shift();
    input.value=next; stats();
  }));
  input.oninput=stats; stats();
  undo.onclick=()=>{ input.value=history.pop()??'';stats(); };
  $('.primary-key').onclick=()=>copy(input.value);
  $('#saveText').onclick=()=>download('bettertab.txt',new Blob([input.value],{type:'text/plain;charset=utf-8'}));
}

export function colors(el,{palette,copy,message}) {
  el.innerHTML='<div class="tool-row"><label>Color<input type="color" value="#96ebce"></label><label>Hex<input type="text" id="hex" spellcheck="false" maxlength="7"></label></div><div class="tool-row color-test"><span>Aa</span><span>Aa</span></div><div class="formats"></div><small>From this wallpaper</small><div class="tool-row swatches"></div>';
  const $=q(el), picker=$('input'), hex=$('#hex'), labels=el.querySelectorAll('.color-test span');
  function paint() {
    const v=picker.value;
    hex.value=v.toUpperCase(); hex.removeAttribute('aria-invalid');
    const rgb=v.slice(1).match(/../g).map(x=>parseInt(x,16));
    const [h,s,l]=rgbToHsl(...rgb);
    const lum = rgb.map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
      .reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
    $('.color-test').style.background=v;
    labels[0].textContent='Aa  '+((lum+.05)/.05).toFixed(2)+'∶1';
    labels[1].textContent='Aa  '+(1.05/(lum+.05)).toFixed(2)+'∶1';
    $('.formats').replaceChildren();
    for(const str of [hex.value,'rgb('+rgb.join(', ')+')','hsl('+Math.round(h)+', '+Math.round(s*100)+'%, '+Math.round(l*100)+'%)']) {
      const b=button(str,()=>copy(str));
      const span=document.createElement('small');span.textContent='Copy';b.append(span);$('.formats').append(b);
    }
  }
  picker.oninput=paint;
  hex.oninput=()=>{
    const clean=hex.value.trim().replace(/^#/,'');
    if (/^[a-f0-9]{6}$/i.test(clean)) {picker.value='#'+clean;paint();}
    else hex.setAttribute('aria-invalid','true');
  };
  hex.onblur=()=>{
    if (hex.getAttribute('aria-invalid')) {paint();message('Use six hex digits.');}
  };
  if ('EyeDropper' in window) {
    const eye=button('Pick from screen',async()=>{
      try {picker.value=(await new EyeDropper().open()).sRGBHex;paint();}
      catch (err) {if(err.name!=='AbortError') message('Screen picker unavailable.');}
    });
    el.append(eye);
  }
  paint();
  return { show() {
    $('.swatches').replaceChildren(...palette().map(color=>{
      const b=button('',()=>{picker.value=color;paint()}); b.title=color; b.ariaLabel=color; b.style.background=color; return b;
    }));
  }};
}

export function dates(el,{copy}) {
  el.innerHTML='<div class="tool-row"><label>Start date<input type="date"></label><label>End date<input type="date"></label></div><div class="tool-result"><small>Time between dates</small><output></output><span></span></div><label>Add or subtract days from the start<input type="number" step="1" value="30" min="-365000" max="365000"></label><div class="tool-row"><output id="dateResult"></output><button>Copy date</button></div>';
  const $=q(el), [start,end,delta]=el.querySelectorAll('input'), day=86400000;
  const today=new Date();
  start.valueAsNumber=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
  end.valueAsNumber=start.valueAsNumber+7*day;
  function update(){
    const n=Math.abs(end.valueAsNumber-start.valueAsNumber)/day;
    $('output').textContent=Number.isFinite(n)? n+(n===1?' day':' days'):'—';
    $('.tool-result span').textContent=Number.isFinite(n)?Math.floor(n/7)+' full weeks and '+(n%7)+' more days':'Choose two dates';
    const added=new Date(start.valueAsNumber + delta.valueAsNumber*day);
    const ok=delta.validity.valid && added.getUTCFullYear()>0 && added.getUTCFullYear()<=9999;
    $('#dateResult').textContent=ok?added.toLocaleDateString(undefined,{timeZone:'UTC',weekday:'short',month:'short',day:'numeric',year:'numeric'}):'Check the date and days';
    $('button').disabled=!ok;
  }
  $('button').onclick=()=>copy($('#dateResult').textContent);
  el.oninput=update; update();
}

export function stopwatch(el) {
  el.innerHTML='<output>00:00.00</output><div class="tool-row"><button disabled>Reset</button><button disabled>Lap</button><button class="primary-key">Start</button></div><ol aria-label="Lap times"></ol><small>Runs until you reset it or close this tab.</small>';
  const $=q(el), [reset,lap,start]=el.querySelectorAll('button');
  let base=0, epoch=0, lastLap=0, timer, visible=false;
  const format=ms=>{
    const x=Math.floor(ms/10), pad=n=>String(n).padStart(2,'0');
    return pad(Math.floor(x/6000))+':'+pad(Math.floor(x/100)%60)+'.'+pad(x%100);
  };
  const total=()=>base+(epoch?performance.now()-epoch:0);
  function draw(){ $('output').textContent=format(total()); }
  function sync(){
    clearInterval(timer); draw();
    if(visible && epoch && !document.hidden) timer=setInterval(draw,32);
    start.textContent=epoch?'Pause':base?'Resume':'Start';
    lap.disabled=!epoch;reset.disabled=!!epoch || !base;
    document.querySelector('[data-tool=stopwatch]').classList.toggle('active-tool',!!epoch);
  }
  start.onclick=()=>{
    if(epoch){ base=total();epoch=0; } else epoch=performance.now();
    sync();
  };
  reset.onclick=()=>{ base=lastLap=0;$('ol').replaceChildren();sync(); };
  lap.onclick=()=>{
    const t=total(), li=document.createElement('li');
    for(const str of ['Lap '+($('ol').children.length+1),'+'+format(t-lastLap),format(t)]) {
      const span=document.createElement('span');span.textContent=str;li.append(span);
    }
    $('ol').prepend(li);lastLap=t;
  };
  document.addEventListener('visibilitychange',sync);
  return {show(){visible=true;sync();},hide(){visible=false;sync();}};
}

// Generate three independent, smoothly looped bands of noise on demand.
// No connection, microphone or audio permission required.
export function sounds(el,{message}) {
  el.innerHTML='<div class="mixer-art" aria-hidden="true"></div><div class="channels"></div><div class="tool-row"><button>Reset mix</button><button class="primary-key">Play mix</button></div><small>Audio continues in this tab when Tools is closed. Pause here or close the tab to stop.</small>';
  const $=q(el), [reset,play]=el.querySelectorAll('button');
  const channels=[['Soft rain',38,'highpass',1750,.12],['Ocean waves',28,'lowpass',580,.85],['Brown noise',0,'lowpass',220,1.1]];
  let ctx,bus,playing=false;
  const layers=[];
  for(let i=0;i<38;i++) {
    const bar=document.createElement('i');bar.style.setProperty('--level',(18+Math.abs(Math.sin(i*.65)*Math.cos(i*.12))*65)+'px');
    bar.style.animationDelay=(-i*.26)+'s';$('.mixer-art').append(bar);
  }
  function adjust(layer) {
    layer.out.textContent=layer.slider.value+'%';
    layer.slider.style.setProperty('--fill',layer.slider.value+'%');
    if (layer.gain) layer.gain.gain.setTargetAtTime(layer.scale*layer.slider.value/100,ctx.currentTime,.08);
  }
  for (const [name,value,type,freq,scale] of channels) {
    const row=document.createElement('label');row.textContent=name;
    const slider=document.createElement('input'),out=document.createElement('output');
    slider.type='range';slider.min=0;slider.max=100;slider.value=value;
    row.append(slider,out);$('.channels').append(row);
    const layer={name,value,type,freq,scale,slider,out};
    layers.push(layer); slider.oninput=()=>adjust(layer); adjust(layer);
  }
  function build() {
    ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=.42;bus.connect(ctx.destination);
    for(const layer of layers){
      const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate), data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      const source=ctx.createBufferSource();source.buffer=noise;source.loop=true;
      const filter=ctx.createBiquadFilter();filter.type=layer.type;filter.frequency.value=layer.freq;filter.Q.value=.25;
      const gain=ctx.createGain();layer.gain=gain;gain.gain.value=0;
      const swell=ctx.createGain();swell.gain.value=.66;
      if(layer.name==='Ocean waves'){
        const osc=ctx.createOscillator(), amount=ctx.createGain();
        osc.frequency.value=.095;amount.gain.value=.32;osc.connect(amount).connect(swell.gain);osc.start();
      }
      source.connect(filter).connect(swell).connect(gain).connect(bus);source.start();adjust(layer);
    }
  }
  reset.onclick=()=>layers.forEach(layer=>{layer.slider.value=layer.value;adjust(layer);});
  play.onclick=async()=>{
    play.disabled=true;
    try {
      if(!ctx)build();
      if (playing) {
        await ctx.close();
        ctx=null;
        for (const layer of layers) layer.gain=null;
      } else await ctx.resume();
      playing=ctx?.state==='running'; play.textContent=playing?'Pause mix':'Play mix';
      document.getElementById('audioDot').hidden=!playing;
      document.querySelector('[data-tool=sounds]').classList.toggle('active-tool',playing);
      $('.mixer-art').classList.toggle('playing',playing);
    } catch { message('Audio could not start in this tab.'); }
    finally {play.disabled=false;}
  };
}
