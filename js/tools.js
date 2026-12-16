// Keep new tabs light. Load the tool implementations on demand.
const tools = [
  ['calculator','Calculator','<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M9 7h6M9 12h.1m3 0h.1m3 0h.1M9 16h.1m3 0h.1m3 0h.1"/>'],
  ['convert','Unit converter','<path d="M3 7h18l-4-4m4 14H3l4 4"/>'],
  ['qr','QR code','<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h3v3h4v4m-7 0h2m5-7h.1"/>'],
  ['text','Text tools','<path d="M3 7V4h12v3M9 4v16m-3 0h6m2-6v-2h8v2m-4-2v8m-2 0h4"/>'],
  ['colors','Colors','<path d="M12 3a9 9 0 0 0 0 18c4 0-2-6 3-6s6-2 6-4a9 9 0 0 0-9-8Z"/><circle cx="8" cy="9" r=".7"/><circle cx="12" cy="7" r=".7"/><circle cx="16" cy="9" r=".7"/><circle cx="6.5" cy="13" r=".7"/>'],
  ['dates','Date calculator','<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h.1m4 0h.1m4 0h.1"/>'],
  ['stopwatch','Stopwatch','<circle cx="12" cy="14" r="8"/><path d="M12 10v4l3 2M9 2h6m-3 0v4m7 1 2-2"/>'],
  ['sounds','Sound mixer','<path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4"/>'],
];
const svg = path => '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';

export function setupTools({ palette, onOpen }) {
  const $ = id => document.getElementById(id);
  const panel = $('toolPanel'), zen = $('zenView');
  panel.innerHTML = `<aside><div class="tool-brand">${svg('<path d="M12 3c0 6 3 9 9 9-6 0-9 3-9 9 0-6-3-9-9-9 6 0 9-3 9-9Z"/><path d="M19 2v5m-2.5-2.5h5"/>')} Tools</div>
    <nav aria-label="Select a tool">${tools.map(([id,name,path])=>'<button type="button" data-tool="'+id+'">'+svg(path)+name+'</button>').join('')}</nav>
    <small>BetterTab V2.1</small></aside>
    <div class="tool-main"><header><h2></h2><button class="sp-close" type="button" aria-label="Close tools">${svg('<path d="m6 6 12 12M6 18 18 6"/>')}</button></header>
      <div id="toolBody"></div><span id="toolStatus" role="status"></span></div>`;
  const nav = panel.querySelector('nav'), panels = new Map();
  let active = 'calculator', turn = 0, messageTimer;
  const message = txt => {
    $('toolStatus').textContent = txt;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => { $('toolStatus').textContent = ''; },2400);
  };
  async function copy(text) {
    if (!text) return message('Nothing to copy yet.');
    try { await navigator.clipboard.writeText(text); message('Copied'); }
    catch { message('Clipboard unavailable. Select the text to copy it.'); }
  }
  async function select(id) {
    const key = ++turn;
    active = id;
    for (const b of nav.children) b.setAttribute('aria-pressed', String(id === b.dataset.tool));
    for (const [k, item] of panels) { item.el.hidden = k !== id; if (k !== id) item.api?.hide?.(); }
    panel.querySelector('h2').textContent = tools.find(t => t[0] === id)[1];
    const box = $('toolBody'); box.scrollTop = 0;
    $('toolStatus').textContent = '';
    if (!panels.has(id)) {
      try {
        const mod = await import('./utilities.js');
        if (key !== turn || !panel.open) return;
        const el=document.createElement('section');
        el.id = 'tool-' + id;
        const api = mod[id](el, { copy, message, palette });
        panels.set(id,{el,api}); box.append(el);
      } catch (e) { message('Couldn’t load this tool. Reopen it to try again.'); return; }
    }
    const item = panels.get(id);
    item.api?.show?.();
    item.el.querySelector('[data-focus]')?.focus({preventScroll:true});
  }
  const open = () => {
    onOpen(); panel.showModal();
    select(active);
  };
  const showZen = () => { onOpen(); zen.showModal(); };
  $('zenBtn').onclick = showZen;
  zen.onclick = () => zen.close();
  $('toolsBtn').onclick = open;
  panel.querySelector('.sp-close').onclick = () => panel.close();
  panel.addEventListener('click', e => {
    const r = panel.getBoundingClientRect();
    if (e.target === panel && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) panel.close();
  });
  nav.onclick = e => {
    const b=e.target.closest('button');
    if (b) select(b.dataset.tool);
  };
  panel.onclose = () => { turn++; panels.get(active)?.api?.hide?.(); };
  document.addEventListener('keydown', e => {
    if (!e.altKey || e.metaKey || e.ctrlKey || e.repeat || !['KeyT','KeyZ'].includes(e.code)) return;
    if (document.querySelector('.notes-overlay:not([hidden]), #engineOverlay:not([hidden]), dialog[open]:not(#toolPanel):not(#zenView)')) return;
    e.preventDefault();
    if (panel.open) panel.close();
    else if (zen.open) zen.close();
    else if (e.code === 'KeyT') open();
    else showZen();
  });
  const place = () => {
    // Reserve space for the longest label even while the control is collapsed.
    document.body.classList.toggle('tight-dock', $('dock').getBoundingClientRect().left < 260);
  };
  new ResizeObserver(place).observe($('dock'));
  addEventListener('resize',place);
  place();
}
