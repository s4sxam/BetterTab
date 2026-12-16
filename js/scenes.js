// Original canvas effects. The aurora sits between the photo and the mountain
// cutout. Weather and fireflies are closer to the viewer, in front of the land.
const { sin, cos, PI } = Math;
const tau = PI * 2;
function randomSeries(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}
const rand = randomSeries(812);
const dots = Array.from({ length: 510 }, () => ({
  x: rand(), y: rand(), z: rand() ** 2, p: rand() * tau, v: rand()
}));
function glow(g, x, y, rx, ry, color) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color.slice(0,7) + '00');
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

// A column of light is sampled at the varying height and intensity of each ray.
const beams = new Map();
function beam(cold) {
  if (beams.has(cold)) return beams.get(cold);
  const strip = document.createElement('canvas');
  strip.width = 4; strip.height = 256;
  const g = strip.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256);
  const colors = cold ? ['#4738cb00','#764cff29','#8584ff75','#72c5ffa8','#49adff00']
    : ['#605be500','#9167ff28','#28f3cf65','#69ffc8d6','#19dda400'];
  [0, .32, .69, .87, 1].forEach((pos, i) => grad.addColorStop(pos, colors[i]));
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  beams.set(cold, strip);
  return strip;
}
function aurora(g, w, h, t) {
  const sky = g.createLinearGradient(0, 0, 0, h * .67);
  sky.addColorStop(0, '#040825d9'); sky.addColorStop(.58, '#07183688'); sky.addColorStop(1, '#081d3100');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter';
  glow(g, w * (.25 + sin(t * .11) * .15), h * .26, w * .52, h * .42, '#0fc98f44');
  glow(g, w * (.83 + sin(t * .15) * .09), h * .22, w * .46, h * .38, '#6542ff40');
  for (const d of dots) {
    const x = d.x * w, y = d.y * h * .58, r = .55 + d.z * 1.25;
    g.fillStyle = '#daeeff';
    g.globalAlpha = (.52 + .33 * cos(d.p + t * (.5 + d.v))) * (1 - d.y * .75);
    g.fillRect(x, y, r, r);
    if (d.z > .89) glow(g, x, y, r * 4, r * 4, '#8cbcff77');
  }
  for (let j = 0; j < 3; j++) {
    const a = t * (.105 + j * .035) + j * 1.9;
    const tex = beam(j === 0);
    const tilt = j === 0 ? .19 : -.26;
    g.save(); g.transform(1, 0, tilt, 1, -tilt * h * .3, 0);
    const step = Math.max(1, Math.floor(w / 780));
    for (let i = -Math.ceil(h * .2); i < w + h * .2; i += step) {
      const u = i / w;
      const wave = u * 7.2 + a + .64 * sin(u * 13 - a * .9) + .18 * cos(u * 31 + a);
      const y = .28 + j * .042 + .076 * sin(wave) + .038 * sin(u * 5 - a * 1.3)
        + .013 * cos(wave * 3.1 + a);
      const strength = .47 + .33 * sin(u * 8 - a * 1.2) + .16 * cos(wave * 3.2);
      const fine = sin(u * 220 + 9 * sin(a + u * 46)) * .09 + sin(512 * u - 5 * a) * .06;
      const length = h * (.26 + .14 * sin(wave * 1.5 + a) + .17 * strength + .11 * fine);
      g.globalAlpha = (.5 + fine + .1 * sin(u * 81 + a)) * strength * (j === 2 ? .68 : 1);
      g.drawImage(tex, i, h * y - length, step, length);
    }
    g.restore();
  }
  const f = t % 14 - 6;
  if (f >= 0 && f < 1.15) {
    const x = w * (.86 - f * .18), y = h * (.07 + f * .16);
    const grad = g.createLinearGradient(x, y, x + w * .07, y - h * .062);
    grad.addColorStop(0, '#daffff'); grad.addColorStop(1, '#ffffff00');
    g.globalAlpha = sin(PI * f / 1.15); g.strokeStyle = grad;
    g.beginPath(); g.moveTo(x,y); g.lineTo(x + w * .07, y - h * .062); g.stroke();
  }
}
function fireflies(g, w, h, t) {
  g.globalCompositeOperation = 'lighter';
  glow(g, w * .78, h * .36, w * .38, h * .36, '#ff8b3833');
  for (let i = 0; i < 93; i++) {
    const d = dots[i], a = t * (.35 + .44 * d.v) + d.p;
    const x = w * d.x + 32 * sin(a) + 22 * cos(.36 * a);
    const y = h * (.49 + .51 * d.y) + 20 * cos(a * .82) + 9 * sin(1.3 * a);
    const r = .45 + 1.8 * d.z, pulse = (.5 + .5 * sin(a * 2.35)) ** 2;
    g.globalAlpha = .13 + .78 * pulse;
    glow(g, x, y, r * 7, r * 7, '#ff9e26aa');
    g.fillStyle = '#ffdb78';
    g.beginPath(); g.arc(x, y, r, 0, tau); g.fill();
  }
}
function weather(g, w, h, t, rainy) {
  const count = rainy ? 500 : 210;
  const wind = 25 + 6 * sin(t * .37);
  g.fillStyle = '#fff'; g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const d = dots[i], z = d.z, speed = rainy ? 320 + z * 630 : 21 + z * 53;
    const y = (d.y * (h + 50) + t * speed) % (h + 50) - 24;
    const x = ((d.x * w + 64 + t * (rainy ? speed * .16 : 19 + z * 14)
      + (rainy ? 0 : wind * sin(d.p + t * .63))) % (w + 88)) - 44;
    if (rainy) {
      g.strokeStyle = '#d5edff';
      g.lineWidth = .55 + z * .78;
      g.globalAlpha = .08 + .24 * z;
      const length = 7 + z * 24;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + length * .16, y + length); g.stroke();
    } else {
      const r = .7 + z * 2.2;
      g.globalAlpha = .32 + .56 * d.v;
      g.beginPath(); g.arc(x, y, r, 0, tau); g.fill();
      if (z > .7) glow(g, x, y, r * 2.3, r * 2.3, '#ffffff99');
    }
  }
  g.globalAlpha = 1;
  for (let j = 0; j < 3; j++) {
    glow(g, w * (.23 + j * .28 + .19 * sin(.12 * t + j)), h * (.5 + j * .055),
      w * .43, h * .09, rainy ? '#becfdc32' : '#ecfaff54');
  }
}
export function drawScene(canvas, kind, time) {
  const {width, height} = canvas, g = canvas.getContext('2d');
  g.clearRect(0, 0, width, height);
  g.save();
  if (kind === 'aurora') aurora(g, width, height, time);
  if (kind === 'fireflies') fireflies(g, width, height, time);
  if (kind === 'snow' || kind === 'rain') weather(g, width, height, time, kind === 'rain');
  g.restore();
}
