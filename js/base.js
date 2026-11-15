'use strict';
// Utilidades compartilhadas
const TAU = Math.PI * 2;
const VH = 540;          // altura virtual do mundo
const TW = 1400;         // largura de cada faixa de fundo (parallax)

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const chance = (p) => Math.random() < p;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hex2rgb(h) {
  h = h.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
function mixHex(a, b, t) {
  const A = hex2rgb(a), B = hex2rgb(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// Carimbo de pelo em tinta aquarelada: núcleo sólido e borda que "sangra"
function makeFluff(color, size, seed, hairy) {
  const R = rng(seed);
  const c = makeCanvas(size * 2, size * 2);
  const g = c.getContext('2d');
  const [r, gg, b] = hex2rgb(color);
  const cx = size, cy = size;
  const core = g.createRadialGradient(cx, cy, 0, cx, cy, size * 0.62);
  core.addColorStop(0, `rgba(${r},${gg},${b},1)`);
  core.addColorStop(0.62, `rgba(${r},${gg},${b},0.97)`);
  core.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = core;
  g.beginPath(); g.arc(cx, cy, size * 0.62, 0, TAU); g.fill();
  for (let i = 0; i < 80; i++) {
    const a = R() * TAU, d = size * (0.3 + R() * 0.45), pr = size * (0.07 + R() * 0.2);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const p = g.createRadialGradient(x, y, 0, x, y, pr);
    p.addColorStop(0, `rgba(${r},${gg},${b},${0.2 + R() * 0.35})`);
    p.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    g.fillStyle = p;
    g.beginPath(); g.arc(x, y, pr, 0, TAU); g.fill();
  }
  if (hairy) {
    g.lineWidth = Math.max(1, size * 0.018);
    for (let i = 0; i < 70; i++) {
      const a = R() * TAU, d = size * (0.52 + R() * 0.22), l = size * (0.05 + R() * 0.14);
      const a2 = a + (R() - 0.5) * 0.35;
      g.strokeStyle = `rgba(${r},${gg},${b},${0.08 + R() * 0.22})`;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      g.lineTo(cx + Math.cos(a2) * (d + l), cy + Math.sin(a2) * (d + l));
      g.stroke();
    }
  }
  return c;
}
// desenha o carimbo com "raio visual" r centrado em x,y
function stamp(ctx, img, x, y, r, rot) {
  const h = r * 1.62;
  if (rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.drawImage(img, -h, -h, h * 2, h * 2);
    ctx.restore();
  } else ctx.drawImage(img, x - h, y - h, h * 2, h * 2);
}

// Brilho radial pré-renderizado (luz de janela, lanterna, luzes)
const _glows = {};
function glowImg(color) {
  if (_glows[color]) return _glows[color];
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, rgba(color, 0.9));
  gr.addColorStop(0.25, rgba(color, 0.45));
  gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (_glows[color] = c);
}
function glow(ctx, color, x, y, r, a) {
  const pa = ctx.globalAlpha;
  ctx.globalAlpha = pa * (a == null ? 1 : a);
  ctx.drawImage(glowImg(color), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = pa;
}

// Textura de papel / grão
function makeGrain() {
  const c = makeCanvas(180, 180), g = c.getContext('2d');
  const d = g.createImageData(180, 180);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.random() * 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = Math.random() * 60;
  }
  g.putImageData(d, 0, 0);
  return c;
}

function lerSalvo(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
function salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } }
