import { drawScene } from './scenes.js';

const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
export const speedOf = mode => clamp(Number(mode.wallSpeed) || 1, .5, 2);
export const dimOf = mode => clamp(Number(mode.wallDim) || 0, 0, 70);
export const paused = mode => mode.wallPaused ?? reduce.matches;

function silentVideo(video) {
  video.muted = video.defaultMuted = video.loop = video.playsInline = true;
  video.disablePictureInPicture = true;
  video.disableRemotePlayback = true;
}
function release(video) {
  video.pause();
  video.removeAttribute('src');
  video.load();
}

// Decode a real frame before accepting the upload. Keep the video as an IndexedDB
// blob and only use the JPEG still for the existing clock, palette and fallback.
export async function videoWallpaper(file) {
  if (!file.size) throw Error('The video is empty.');
  const video = document.createElement('video');
  silentVideo(video);
  const url = URL.createObjectURL(file);
  let timeout;
  try {
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve;
      video.onerror = () => reject(Error('Choose a playable MP4 or WebM video. Try H.264 or VP9.'));
      timeout = setTimeout(() => reject(Error('This video took too long to open. Try a shorter clip.')), 18000);
      video.src = url;
      video.preload = 'auto';
      video.load();
    });
    if (!video.videoWidth || !video.videoHeight) throw Error('Choose a video with a picture track.');
    async function frame(size) {
      const k = Math.min(1, size / Math.max(video.videoWidth, video.videoHeight));
      const c = new OffscreenCanvas(Math.max(1, Math.round(video.videoWidth*k)), Math.max(1, Math.round(video.videoHeight*k)));
      c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
      return c.convertToBlob({ type: 'image/jpeg', quality: .88 });
    }
    const name = (file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'My video').slice(0, 36);
    return { id: 'clip_' + crypto.randomUUID(), kind: 'video', name, createdAt: Date.now(),
      bg: await frame(1920), thumb: await frame(360), media: file.slice(0, file.size, file.type), fg: null, clockTop: 16 };
  } finally {
    clearTimeout(timeout);
    video.onerror = video.onloadeddata = null;
    release(video);
    URL.revokeObjectURL(url);
  }
}

export function createLive({ profile, save, refresh, showSettings }) {
  const canvas = $('sceneFx'), video = $('wallMovie'), button = $('scenePlay'), label = $('sceneLabel');
  silentVideo(video);
  let current = null, mediaURL = '', raf = 0, prev = 0, time = 0, failed = false;
  const running = () => current && !document.hidden && !paused(profile()) && !failed;
  function paint() {
    if (!current?.effect) return;
    const k = Math.min(1, 1600 / innerWidth, 1000 / innerHeight);
    const w = Math.max(1, Math.round(innerWidth * k)), h = Math.max(1, Math.round(innerHeight * k));
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; }
    drawScene(canvas, current.effect, time);
  }
  function loop(now) {
    if (!running() || !current.effect) { raf = 0; return; }
    const elapsed = now - prev;
    if (elapsed >= (current.effect === 'rain' ? 32 : 49)) {
      time += Math.min(elapsed, 100) / 1000 * speedOf(profile());
      prev = now;
      paint();
    }
    raf = requestAnimationFrame(loop);
  }
  function sync() {
    if (!current) return;
    const mode = profile(), live = !!(current.effect || current.media);
    const isPaused = paused(mode) || failed;
    document.documentElement.style.setProperty('--wall-light', 1 - dimOf(mode) / 100);
    button.hidden = !live;
    button.classList.toggle('paused', isPaused);
    button.title = failed ? 'Retry video playback' : (isPaused ? 'Play wallpaper' : 'Pause wallpaper');
    button.setAttribute('aria-label', button.title);
    $('sceneName').textContent = current.name;
    label.title = current.name + ' · Change wallpaper';
    $('sceneControl').classList.toggle('is-live', live);
    if (current.effect && running()) {
      if (!raf) { prev = performance.now(); raf = requestAnimationFrame(loop); }
    } else {
      cancelAnimationFrame(raf); raf = 0;
    }
    if (current.media) {
      video.playbackRate = speedOf(mode);
      if (running()) {
        const source = mediaURL;
        video.play().catch(e => {
          if (source !== mediaURL || !running() || e.name === 'AbortError') return;
          failed = true; sync();
        });
      } else video.pause();
    }
  }
  function change(id, item) {
    if (current?.id === id) { sync(); return; }
    cancelAnimationFrame(raf); raf = 0;
    if (mediaURL) { release(video); URL.revokeObjectURL(mediaURL); mediaURL = ''; }
    current = { id, name: item.name, effect: item.effect, media: item.media };
    time = 0; failed = false;
    canvas.hidden = !item.effect;
    canvas.classList.toggle('sky-fx', item.effect === 'aurora');
    if (item.effect) paint();
    else canvas.width = canvas.height = 1;
    video.classList.remove('playing');
    video.hidden = !item.media;
    document.body.classList.toggle('with-video', !!item.media);
    if (item.media) {
      mediaURL = URL.createObjectURL(item.media);
      video.src = mediaURL;
      video.preload = 'auto';
    }
    sync();
  }
  video.addEventListener('loadeddata', () => {
    if (mediaURL && video.currentSrc === mediaURL) video.classList.add('playing');
  });
  video.addEventListener('error', () => {
    if (mediaURL && video.error) { failed = true; video.classList.remove('playing'); sync(); }
  });
  function toggle() {
    if (!current) return;
    const mode = profile();
    mode.wallPaused = failed ? false : !paused(mode);
    if (failed) { failed = false; video.load(); }
    sync(); save(); refresh();
  }
  label.addEventListener('click', showSettings);
  button.addEventListener('click', toggle);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener('change', () => { sync(); refresh(); });
  addEventListener('resize', paint);
  addEventListener('pagehide', () => {
    cancelAnimationFrame(raf); raf = 0;
    video.pause();
  });
  addEventListener('pageshow', sync);
  return { change, sync, toggle, isLive: () => !!(current?.media || current?.effect) };
}
