// MAIN world. Observe file transport only. Never read file contents, field
// text, headers, responses, credentials or request streams. Fetch bodies
// are passed through untouched, including their original Promise.
(() => {
  'use strict';
  let enabled=false, counter=0, uninstall=null;
  const signal='bettertab-file-progress-v21';
  function size(body) {
    if (body instanceof Blob) return body.size;
    if (body instanceof FormData) {
      let bytes=0;
      for (const item of body.values()) if (item instanceof Blob) bytes+=item.size;
      return bytes;
    }
    if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return body.byteLength>=262144 ? body.byteLength : 0;
    return 0;
  }
  function transfer(total, measurable) {
    const key=++counter;
    let bytes=0, phase=measurable?'active':'opaque', ended=false, last=-Infinity;
    function emit() {
      if (!enabled) return;
      last=performance.now();
      window.dispatchEvent(new CustomEvent(signal,{detail: JSON.stringify({key,bytes,total,phase})}));
    }
    emit();
    const keepAlive=setInterval(()=>{if(!enabled) clearInterval(keepAlive);else emit();},20000);
    return {
      progress(e) {
        if (!e.isTrusted || ended) return;
        bytes=e.loaded;
        total=e.lengthComputable?e.total:0;
        if (total && bytes>=total) phase='waiting';
        if (performance.now()-last>220 || phase==='waiting') emit();
      },
      end(state) {
        if(ended) return;
        ended=true;clearInterval(keepAlive);phase=state;emit();
      }
    };
  }
  function install() {
    const proto=XMLHttpRequest.prototype, open=proto.open, send=proto.send, fetch=window.fetch;
    const allowed=new WeakMap();
    function observedOpen(method,url) {
      const result=open.apply(this,arguments);
      try {
        // Registering an upload listener can force a preflight. A simple
        // cross-origin POST gets start/end only unless it already has one.
        const same=typeof url==='string' && new URL(url,document.baseURI).origin===location.origin;
        allowed.set(this,same || (typeof method==='string' && /^(PUT|PATCH)$/i.test(method)));
      } catch { allowed.set(this,false); }
      return result;
    }
    function observedSend(body) {
      let track, detach;
      try {
        const count=enabled?size(body):0;
        if (count && this.readyState===1) {
          const measurable=allowed.get(this) || !!this.upload.onprogress;
          track=transfer(count,measurable);
          const done=e=>{
            if(!e.isTrusted) return;
            detach();
            track.end(e.type==='abort'?'canceled':e.type==='load' && this.status>=200 && this.status<400?'done':'failed');
          };
          const events=['load','error','abort','timeout'];
          detach=()=>{
            if (measurable) this.upload.removeEventListener('progress',track.progress);
            for(const name of events) this.removeEventListener(name,done);
          };
          if (measurable) this.upload.addEventListener('progress',track.progress);
          for(const name of events) this.addEventListener(name,done);
        }
      } catch { detach?.();track?.end('failed'); }
      try {return send.apply(this,arguments);}
      catch (err) {detach?.();track?.end('failed');throw err;}
    }
    function observedFetch(resource) {
      const promise=fetch.apply(this,arguments);
      try {
        const options=arguments[1];
        // Inspect only explicit values. Do not call a site's body getter twice.
        const count=enabled && options ? size(Object.getOwnPropertyDescriptor(options,'body')?.value) : 0;
        if(count) {
          const track=transfer(count,false);
          promise.then(r=>track.end(r.ok?'done':'failed'), e=>track.end(e?.name==='AbortError'?'canceled':'failed'));
        }
      } catch { /* monitoring must not interfere with a request */ }
      return promise;
    }
    proto.open=observedOpen;proto.send=observedSend;window.fetch=observedFetch;
    return ()=>{
      if(proto.open===observedOpen) proto.open=open;
      if(proto.send===observedSend) proto.send=send;
      if(window.fetch===observedFetch) window.fetch=fetch;
    };
  }
  window.addEventListener('bettertab-file-enable-v21',e=>{
    const on=e.detail===true;
    if(enabled===on)return;
    enabled=on;
    try { if(enabled) uninstall=install();else uninstall?.(); } catch { /* locked page APIs */ }
  });
  window.dispatchEvent(new Event('bettertab-file-ready-v21'));
})();
