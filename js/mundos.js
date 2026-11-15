'use strict';
// Biomas: dois lados da vida (vivo) e dois do outro lado (fantasma)
const BIOMAS = {
  nevoa: {
    tipo: 'vivo', nome: 'Becos de névoa', arte: 'nevoa',
    ceu: ['#223027', '#5f745a', '#a8bb98'], hud: '#efe9d6',
    neblina: '#b9c8a8', solido: '#111510', borda: '#262e24', atras: '#2a3427', janela: '#ffb347',
    aura: '#d6e3bd', abismo: '#0b0e0a', ambiente: 'chuva',
    camadas: [
      { tipo: 'torres', par: 0.07, cor: '#7c9273' },
      { tipo: 'casas', par: 0.2, cor: '#566a52', luz: 0.1 },
      { tipo: 'neblina', par: 0.32 },
      { tipo: 'casas', par: 0.45, cor: '#36432f', luz: 0.28, lanternas: true },
    ],
  },
  crepusculo: {
    tipo: 'vivo', nome: 'Entardecer', arte: 'entardecer',
    ceu: ['#776b83', '#d6b3a2', '#f7e4c4'], hud: '#2a1d2a',
    neblina: '#f2d3b0', solido: '#1f151f', borda: '#352536', atras: '#3d2b3e', janela: '#ffc56a',
    aura: '#ffe2b8', abismo: '#150e15', ambiente: 'poeira', raios: '#ffe07a',
    camadas: [
      { tipo: 'nuvensPlanas', par: 0.03, cor: '#a2929f' },
      { tipo: 'mesas', par: 0.07, cor: '#cf9c88' },
      { tipo: 'igrejas', par: 0.2, cor: '#8e6b80' },
      { tipo: 'neblina', par: 0.3 },
      { tipo: 'cactos', par: 0.45, cor: '#4e384f' },
    ],
  },
  constelacao: {
    tipo: 'fantasma', nome: 'Jardim das constelações', arte: 'constelacao',
    ceu: ['#051427', '#0b2f4c', '#13527c'], hud: '#e8f6ff',
    neblina: '#5fb8de', plat: 'folha', abismo: '#020a16', contorno: 'rgba(2,14,40,0.75)', aura: '#9fe3ff', sombra: '#040915', olhoSombra: '#ff7a9a', luz: '#bff4ff',
    ambiente: 'motas', astro: 'constelacao',
    camadas: [
      { tipo: 'colinas', par: 0.06, cor: '#0d2f4c' },
      { tipo: 'vinhas', par: 0.25, cor: '#8fd3ec' },
      { tipo: 'neblina', par: 0.3 },
      { tipo: 'plantas', par: 0.55, cor: '#1f7aa0' },
    ],
  },
  solpalido: {
    tipo: 'fantasma', nome: 'Ponte do sol pálido', arte: 'ponte',
    ceu: ['#c4626a', '#e29893', '#f4cabd'], hud: '#3d0c16',
    neblina: '#fff0ea', plat: 'ponte', abismo: '#4a0816', contorno: 'rgba(90,8,28,0.6)', aura: '#6a1222', auraA: 0.22, sombra: '#2a0510', olhoSombra: '#ffe3c4', luz: '#fff7e8',
    ambiente: 'poeiraEscura', astro: 'sol',
    camadas: [
      { tipo: 'pilares', par: 0.05 },
      { tipo: 'nuvens', par: 0.12 },
      { tipo: 'rochas', par: 0.3, cor: '#7b1f2c' },
      { tipo: 'neblina', par: 0.36 },
    ],
  },
};
const VIVOS = ['nevoa', 'crepusculo'];
const FANTASMAS = ['constelacao', 'solpalido'];

// ---------- Construção das faixas de fundo (pré-renderizadas) ----------
let _cacheCamadas = {};
function limparCacheCamadas() { _cacheCamadas = {}; }
const _nuvemStamps = {};
function nuvemStamp(cor, seed) {
  const k = cor + seed;
  return _nuvemStamps[k] || (_nuvemStamps[k] = makeFluff(cor, 64, seed, false));
}

function camadasDe(bk, S) {
  const key = bk + '|' + S.toFixed(3);
  if (_cacheCamadas[key]) return _cacheCamadas[key];
  const B = BIOMAS[bk];
  const out = B.camadas.map((spec, i) => construirCamada(spec, B, S, bk.length * 131 + i * 977));
  out.astro = B.astro ? construirAstro(B, S) : null;
  return (_cacheCamadas[key] = out);
}

function construirCamada(spec, B, S, seed) {
  const c = makeCanvas(TW * S, VH * S), g = c.getContext('2d');
  g.scale(S, S);
  const R = rng(seed);
  const W = (x, w, fn) => { fn(x); if (x + w > TW) fn(x - TW); if (x < 0) fn(x + TW); };
  const lavarNeblina = (y0, a) => {
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, y0, 0, VH);
    gr.addColorStop(0, rgba(B.neblina, 0)); gr.addColorStop(1, rgba(B.neblina, a));
    g.fillStyle = gr; g.fillRect(0, 0, TW, VH);
    g.globalCompositeOperation = 'source-over';
  };
  const t = spec.tipo;

  if (t === 'neblina') {
    for (let i = 0; i < 30; i++) {
      const x = R() * TW, y = 300 + R() * 240, r = 70 + R() * 140, a = 0.1 + R() * 0.14;
      W(x - r, r * 2, (xx) => glow(g, B.neblina, xx + r, y, r, a));
    }
  }

  if (t === 'torres') {
    g.fillStyle = spec.cor;
    for (let i = 0; i < 10; i++) {
      const x = R() * TW, w = 26 + R() * 55, h = 160 + R() * 210, top = 545 - h;
      const spire = R() < 0.6, sh = 40 + R() * 80, anexo = R() < 0.5, ah = h * (0.4 + R() * 0.3);
      W(x, w * 1.6, (xx) => {
        g.fillRect(xx, top, w, h + 5);
        for (let k = 0; k + 5 <= w; k += 10) g.fillRect(xx + k, top - 7, 5, 7);
        if (spire) { g.beginPath(); g.moveTo(xx + w * 0.2, top - 7); g.lineTo(xx + w / 2, top - 7 - sh); g.lineTo(xx + w * 0.8, top - 7); g.fill(); }
        if (anexo) g.fillRect(xx + w, 545 - ah, w * 0.55, ah);
      });
    }
    lavarNeblina(250, 0.75);
  }

  if (t === 'casas') {
    let x = 0;
    while (x < TW) {
      let w = 60 + R() * 100;
      if (x + w > TW - 10) { w = TW - x; if (w < 35) break; }
      const h = (spec.lanternas ? 90 : 130) + R() * 150, lean = (R() - 0.5) * 0.14, top = 545 - h, dx = lean * h;
      g.fillStyle = spec.cor;
      g.beginPath(); g.moveTo(x, 550); g.lineTo(x + dx, top); g.lineTo(x + w + dx, top); g.lineTo(x + w, 550); g.fill();
      const tr = R();
      if (tr < 0.55) {
        const ap = top - 25 - R() * 60;
        g.beginPath(); g.moveTo(x + dx - 9, top + 3); g.lineTo(x + dx + w * (0.3 + R() * 0.4), ap); g.lineTo(x + w + dx + 9, top + 3); g.fill();
      } else if (tr < 0.8) g.fillRect(x + dx - 6, top - 6, w + 12, 8);
      if (R() < 0.5) { const cx = x + dx + w * (0.15 + R() * 0.6), ch = 25 + R() * 30; g.fillRect(cx, top - ch, 9, ch + 4); g.fillRect(cx - 2, top - ch - 4, 13, 5); }
      for (let wy = top + 20; wy < 515; wy += 34) {
        for (let wx = x + 12; wx < x + w - 18; wx += 26) {
          if (R() < spec.luz) {
            const xx = wx + lean * (545 - wy);
            glow(g, B.janela, xx + 4, wy + 6, 22, 0.55);
            g.fillStyle = B.janela; g.fillRect(xx, wy, 8, 12);
            g.fillStyle = spec.cor;
          }
        }
      }
      if (spec.lanternas && R() < 0.4 && x > 40 && x + w < TW - 60) {
        const bx = x + w + dx * 0.6, by = top + h * 0.25;
        g.strokeStyle = spec.cor; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(bx - 4, by); g.lineTo(bx + 24, by); g.moveTo(bx + 20, by); g.lineTo(bx + 20, by + 14); g.stroke();
        glow(g, B.janela, bx + 20, by + 22, 40, 0.6);
        g.fillStyle = spec.cor; g.fillRect(bx + 15, by + 13, 10, 3);
        g.fillStyle = B.janela; g.fillRect(bx + 16, by + 16, 8, 11);
      }
      x += w + (R() < 0.3 ? R() * 30 : 0);
    }
    lavarNeblina(300, spec.lanternas ? 0.25 : 0.5);
  }

  if (t === 'nuvensPlanas') {
    for (let i = 0; i < 4; i++) {
      const x = R() * TW, y = 70 + R() * 120, w = 260 + R() * 360, hh = 30 + R() * 40;
      W(x, w, (xx) => {
        g.fillStyle = rgba(spec.cor, 0.85);
        g.beginPath(); g.moveTo(xx, y);
        const n = 4;
        for (let k = 0; k < n; k++) {
          const a = xx + (w / n) * k, b = xx + (w / n) * (k + 1);
          g.lineTo(a + (b - a) * 0.15, y - hh * (0.4 + ((k * 7) % 5) / 8));
          g.lineTo(b - (b - a) * 0.2, y - hh * (0.5 + ((k * 3) % 4) / 8));
        }
        g.lineTo(xx + w, y); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,240,225,0.25)'; g.fillRect(xx + w * 0.1, y - 4, w * 0.8, 4);
      });
    }
  }

  if (t === 'mesas') {
    for (let i = 0; i < 4; i++) {
      const x = R() * TW, w = 220 + R() * 260, h = 90 + R() * 130;
      W(x, w, (xx) => {
        g.save();
        g.beginPath(); g.moveTo(xx, 550); g.lineTo(xx + w * 0.12, 545 - h); g.lineTo(xx + w * 0.7, 545 - h); g.lineTo(xx + w * 0.78, 545 - h * 0.7);
        g.lineTo(xx + w * 0.88, 545 - h * 0.7); g.lineTo(xx + w, 550); g.closePath();
        g.fillStyle = spec.cor; g.fill(); g.clip();
        g.fillStyle = mixHex(spec.cor, '#fff1dc', 0.25);
        for (let y = 545 - h + 10; y < 550; y += 16) g.fillRect(xx, y, w, 5);
        g.restore();
      });
    }
    lavarNeblina(380, 0.5);
  }

  if (t === 'igrejas') {
    g.fillStyle = spec.cor;
    const cx = 200 + R() * 800;
    // igreja
    g.fillRect(cx, 470, 120, 80);
    g.beginPath(); g.moveTo(cx - 8, 472); g.lineTo(cx + 60, 420); g.lineTo(cx + 128, 472); g.fill();
    g.fillRect(cx + 40, 360, 40, 70);
    g.beginPath(); g.moveTo(cx + 34, 362); g.lineTo(cx + 60, 300); g.lineTo(cx + 86, 362); g.fill();
    g.fillRect(cx + 58, 268, 4, 34); g.fillRect(cx + 50, 278, 20, 4);
    g.fillStyle = mixHex(spec.cor, '#000000', 0.25);
    g.beginPath(); g.moveTo(cx + 52, 384); g.lineTo(cx + 60, 376); g.lineTo(cx + 68, 384); g.lineTo(cx + 60, 392); g.fill();
    g.fillRect(cx + 50, 505, 20, 45);
    // árvores de losangos
    for (let i = 0; i < 3; i++) {
      const tx = R() * TW, th = 110 + R() * 80, inc = (R() - 0.5) * 30;
      W(tx - 70, 140, (xx) => {
        const bx = xx + 70;
        g.strokeStyle = spec.cor; g.lineWidth = 7;
        g.beginPath(); g.moveTo(bx, 550); g.lineTo(bx + inc, 545 - th); g.stroke();
        const R2 = rng(i * 99 + 3);
        for (let k = 0; k < 16; k++) {
          const lx = bx + inc + (R2() - 0.5) * 110, ly = 545 - th + (R2() - 0.5) * 70, s = 14 + R2() * 16, a = (R2() - 0.5) * 0.6;
          g.fillStyle = mixHex(spec.cor, k % 3 ? '#000000' : '#ffffff', 0.12);
          g.save(); g.translate(lx, ly); g.rotate(a);
          g.beginPath(); g.moveTo(-s, 0); g.lineTo(0, -s * 0.55); g.lineTo(s, 0); g.lineTo(0, s * 0.55); g.fill();
          g.restore();
        }
      });
    }
    g.fillStyle = spec.cor;
    for (let i = 0; i < 5; i++) {
      const x = R() * TW, w = 40 + R() * 50, h = 30 + R() * 40;
      W(x, w, (xx) => g.fillRect(xx, 548 - h, w, h + 4));
    }
    g.fillRect(0, 540, TW, 10);
    lavarNeblina(380, 0.45);
  }

  if (t === 'cactos') {
    g.fillStyle = spec.cor; g.strokeStyle = spec.cor; g.lineCap = 'round';
    g.fillRect(0, 528, TW, 22);
    for (let i = 0; i < 7; i++) {
      const x = R() * TW, h = 70 + R() * 90, bh = 0.4 + R() * 0.3, bw = R() < 0.5 ? -1 : 1;
      W(x - 30, 60, (xx) => {
        g.lineWidth = 15; g.beginPath(); g.moveTo(xx, 548); g.lineTo(xx, 548 - h); g.stroke();
        g.lineWidth = 10; g.beginPath(); g.moveTo(xx, 548 - h * bh); g.lineTo(xx + 20 * bw, 548 - h * bh); g.lineTo(xx + 20 * bw, 548 - h * bh - 34); g.stroke();
        g.beginPath(); g.moveTo(xx, 548 - h * (bh + 0.15)); g.lineTo(xx - 16 * bw, 548 - h * (bh + 0.15)); g.lineTo(xx - 16 * bw, 548 - h * (bh + 0.15) - 22); g.stroke();
      });
    }
    for (let i = 0; i < 10; i++) {
      const x = R() * TW, s = 30 + R() * 30;
      W(x - s, s * 2, (xx) => {
        for (let k = 0; k < 11; k++) {
          const a = -Math.PI / 2 + (k - 5) * 0.24;
          g.beginPath(); g.moveTo(xx - 4, 540); g.lineTo(xx + Math.cos(a) * s, 540 + Math.sin(a) * s); g.lineTo(xx + 4, 540); g.fill();
        }
      });
    }
  }

  if (t === 'colinas') {
    const pts = []; let x = 0;
    const y0 = 380 + R() * 60;
    while (x < TW) { pts.push([x, x === 0 ? y0 : 300 + R() * 160]); x += 60 + R() * 110; }
    pts.push([TW, y0]);
    g.fillStyle = spec.cor;
    g.beginPath(); g.moveTo(0, 560); pts.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(TW, 560); g.fill();
    for (let i = 1; i < pts.length; i++) {
      if (R() < 0.5) continue;
      g.fillStyle = 'rgba(120,200,255,0.06)';
      g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.lineTo((pts[i][0] + pts[i - 1][0]) / 2, 560); g.fill();
    }
    lavarNeblina(320, 0.35);
  }

  if (t === 'vinhas') {
    for (let i = 0; i < 30; i++) {
      const x = R() * TW, y = R() * 480, r = 2 + R() * 6;
      W(x, r, (xx) => glow(g, '#7fd0ff', xx, y, r * 3, 0.25));
    }
    for (let i = 0; i < 14; i++) {
      const x = R() * TW, len = 60 + R() * 200;
      W(x - 20, 40, (xx) => {
        g.strokeStyle = rgba(spec.cor, 0.6); g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(xx, -5);
        for (let y = 0; y <= len; y += 10) g.lineTo(xx + Math.sin(y / 30) * 4, y);
        g.stroke();
        g.fillStyle = rgba(spec.cor, 0.85);
        for (let y = 16; y < len; y += 17) {
          const lx = xx + Math.sin(y / 30) * 4;
          g.beginPath(); g.ellipse(lx - 6, y, 7, 2.6, 0.6, 0, TAU); g.fill();
          g.beginPath(); g.ellipse(lx + 6, y + 4, 7, 2.6, -0.6, 0, TAU); g.fill();
        }
      });
    }
  }

  if (t === 'plantas') {
    for (let i = 0; i < 7; i++) {
      const x = R() * TW, h = 110 + R() * 170, curva = (R() - 0.5) * 80, ll = 60 + R() * 70, la = -0.4 - R() * 0.8;
      W(x - 120, 240, (xx) => {
        const tx = xx + curva, ty = 548 - h;
        g.strokeStyle = '#0e4c6c'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(xx, 560); g.quadraticCurveTo(xx, ty + h * 0.4, tx, ty); g.stroke();
        g.save(); g.translate(tx, ty); g.rotate(la);
        const gr = g.createLinearGradient(0, -20, 0, 20);
        gr.addColorStop(0, '#47c6d8'); gr.addColorStop(1, '#1a5f86');
        g.fillStyle = gr;
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(ll * 0.5, -ll * 0.35, ll, 0); g.quadraticCurveTo(ll * 0.5, ll * 0.3, 0, 0); g.fill();
        g.strokeStyle = 'rgba(200,245,255,0.5)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(ll * 0.95, 0); g.stroke();
        g.restore();
      });
    }
    for (let i = 0; i < 9; i++) {
      const x = R() * TW, r = 16 + R() * 26, y = 505 + R() * 30;
      W(x - r, r * 2, (xx) => {
        g.fillStyle = '#2b8fc0';
        g.beginPath(); g.ellipse(xx, y, r, r * 0.32, 0, 0.25, TAU - 0.05); g.lineTo(xx, y); g.fill();
      });
    }
  }

  if (t === 'pilares') {
    for (let i = 0; i < 16; i++) {
      const x = R() * TW, w = 4 + R() * 40, claro = R() < 0.6, a = claro ? 0.25 + R() * 0.3 : 0.1 + R() * 0.15;
      W(x, w, (xx) => { g.fillStyle = claro ? `rgba(252,232,225,${a})` : `rgba(170,60,72,${a})`; g.fillRect(xx, 0, w, VH); });
    }
  }

  if (t === 'nuvens') {
    for (let i = 0; i < 9; i++) {
      const x = R() * TW, y = 140 + R() * 300, n = 8 + ((R() * 8) | 0);
      W(x - 200, 400, (xx) => {
        const R2 = rng(i * 31 + 7);
        for (let k = 0; k < n; k++) {
          const cor = R2() < 0.6 ? '#fbe3dc' : '#ee9fa0';
          g.globalAlpha = 0.25 + R2() * 0.35;
          stamp(g, nuvemStamp(cor, 5 + (k % 3)), xx + (R2() - 0.5) * 260, y + (R2() - 0.5) * 70, 25 + R2() * 40);
        }
        g.globalAlpha = 1;
      });
    }
  }

  if (t === 'rochas') {
    const rocha = (cx, cy, s, rr) => {
      const n = 5 + ((rr() * 2) | 0);
      g.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + rr() * 0.5, d = s * (0.6 + rr() * 0.5);
        k ? g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) : g.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      }
      g.closePath();
      const gr = g.createLinearGradient(cx - s, cy - s, cx + s, cy + s);
      gr.addColorStop(0, spec.cor); gr.addColorStop(1, '#2a070d');
      g.fillStyle = gr; g.fill();
    };
    for (let i = 0; i < 12; i++) {
      const x = R() * TW, y = 70 + R() * 400, s = 8 + R() * 50, sd = i * 13 + 1;
      W(x - s, s * 2, (xx) => rocha(xx, y, s, rng(sd)));
    }
    for (let i = 0; i < 2; i++) {
      const x = R() * TW, w = 90 + R() * 80, h = 160 + R() * 160;
      W(x, w + 40, (xx) => {
        g.fillStyle = 'rgba(70,10,22,0.9)';
        g.beginPath(); g.moveTo(xx, 560); g.lineTo(xx + w * 0.35, 545 - h); g.lineTo(xx + w, 545 - h * 0.85); g.lineTo(xx + w + 30, 560); g.fill();
      });
    }
  }
  return c;
}

function construirAstro(B, S) {
  const r = B.astro === 'sol' ? 150 : 165;
  const tam = (r + 60) * 2;
  const c = makeCanvas(tam * S, tam * S), g = c.getContext('2d');
  g.scale(S, S);
  const cx = tam / 2, cy = tam / 2;
  const R = rng(77);
  if (B.astro === 'constelacao') {
    glow(g, '#3f9fdc', cx, cy, r + 60, 0.35);
    const gr = g.createRadialGradient(cx - 40, cy - 50, 10, cx, cy, r);
    gr.addColorStop(0, '#4d9fd2'); gr.addColorStop(1, '#1b5785');
    g.fillStyle = gr; g.globalAlpha = 0.9;
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(200,236,255,0.35)'; g.lineWidth = 1;
    g.beginPath(); g.arc(cx, cy, r - 14, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(210,240,255,0.8)';
    for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14), k % 5 ? 1.2 : 2.4, 0, TAU); g.fill(); }
    const est = [[-60, -30], [-25, -55], [10, -40], [40, -5], [20, 35], [-15, 20], [70, 40]];
    g.strokeStyle = 'rgba(225,245,255,0.7)';
    g.beginPath(); est.forEach((p, i) => (i ? g.lineTo(cx + p[0], cy + p[1]) : g.moveTo(cx + p[0], cy + p[1]))); g.stroke();
    est.forEach((p) => {
      glow(g, '#e8f8ff', cx + p[0], cy + p[1], 10, 0.8);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx + p[0], cy + p[1], 2, 0, TAU); g.fill();
    });
    for (let k = 0; k < 30; k++) {
      const a = R() * TAU, d = R() * (r - 20);
      g.fillStyle = `rgba(230,248,255,${0.3 + R() * 0.5})`;
      g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.4, 1.4);
    }
  } else {
    glow(g, '#fff4ee', cx, cy, r + 60, 0.5);
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.8, '#fff3ee'); gr.addColorStop(1, '#fbdcd3');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.4;
    [10, 16, 22].forEach((d) => { g.beginPath(); g.arc(cx, cy, r + d, 0, TAU); g.stroke(); });
    for (let k = 0; k < 6; k++) {
      g.globalAlpha = 0.18 + R() * 0.15;
      stamp(g, nuvemStamp('#f3b0ab', 9), cx + 30 + R() * 90, cy - 40 + R() * 160, 30 + R() * 30);
    }
    g.globalAlpha = 1;
  }
  return c;
}

// Artes pintadas (Gemini) dos cenários
const ARTE_CEN = { fundo: {}, tex: {} };
for (const k of ['nevoa', 'entardecer', 'constelacao', 'ponte']) {
  for (const t of ['fundo', 'tex']) { const im = new Image(); im.src = `arte/${t}-${k}.jpg`; ARTE_CEN[t][k] = im; }
}
function neblinaDe(bk, S) {
  const key = 'neb|' + bk + '|' + S.toFixed(3);
  return _cacheCamadas[key] || (_cacheCamadas[key] = construirCamada({ tipo: 'neblina', par: 0.3 }, BIOMAS[bk], S, 99));
}
// borda de tinta molhada no topo das plataformas
const _bordaStamps = {};
function bordaTinta(ctx, p, cor, fundo) {
  const st = _bordaStamps[cor] || (_bordaStamps[cor] = [0, 1, 2].map((i) => makeFluff(cor, 32, 90 + i, true)));
  const R = rng(p.id * 131 + 7);
  ctx.fillStyle = cor;
  ctx.fillRect(p.x - 2, p.y - 1, p.w + 4, 5);
  ctx.globalAlpha = 0.85;
  for (let x = p.x + 2; x < p.x + p.w - 2; x += 11) stamp(ctx, st[(R() * 3) | 0], x, p.y + 1 + R() * 2, 3.5 + R() * 3);
  if (fundo) {
    ctx.globalAlpha = 0.6;
    for (let y = p.y + 8; y < Math.min(fundo, p.y + 260); y += 14) { stamp(ctx, st[(R() * 3) | 0], p.x + 1, y, 3 + R() * 2.5); stamp(ctx, st[(R() * 3) | 0], p.x + p.w - 1, y, 3 + R() * 2.5); }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(p.x + 4, p.y + 4, p.w - 8, 1.5);
}

// ---------- O mundo jogável ----------
class Mundo {
  constructor(bk, nivel) {
    this.bk = bk; this.B = BIOMAS[bk]; this.fantasma = this.B.tipo === 'fantasma';
    this.nivel = nivel;
    this.plats = []; this.itens = []; this.inimigos = []; this.parts = []; this.amb = [];
    this.portal = null; this.cam = 0; this.t = 0; this.drift = 0; this.nid = 1;
    this.velRef = 300;
    this.lastY = this.fantasma ? 400 : 430;
    this.semInimigosAte = 1100;
    this.addPlat(-700, 1600, this.lastY, this.fantasma ? this.B.plat : 'telhado');
    this.genX = 900;
    for (let i = 0; i < 46; i++) this.amb.push(this.novaAmb(true));
  }

  addPlat(x, w, y, tipo) {
    const R = rng(this.nid * 7919 + 13);
    const p = { x, w, y, tipo, id: this.nid++, parede: !this.fantasma, janelas: [], postes: [], empenas: [] };
    if (tipo === 'telhado') {
      for (let wy = y + 30; wy < VH; wy += 42)
        for (let wx = x + 18; wx < x + w - 24; wx += 34)
          if (R() < 0.55) p.janelas.push({ x: wx, y: wy, acesa: R() < 0.32 });
      let gx = x + 10;
      while (gx < x + w - 60) {
        if (R() < 0.5) { const gw = 60 + R() * 110; p.empenas.push({ x: gx, w: Math.min(gw, x + w - gx), h: 30 + R() * 100, ap: 0.3 + R() * 0.4, cham: R() < 0.5 }); gx += gw + 20; }
        else gx += 50 + R() * 80;
      }
    } else if (tipo === 'rua') {
      for (let lx = x + 80 + R() * 100; lx < x + w - 40; lx += 260 + R() * 120) p.postes.push(lx);
    }
    this.plats.push(p);
    return p;
  }

  gerarAte(lim) {
    while (this.genX < lim) (this.fantasma ? this.genFantasma() : this.genVivo());
  }

  genVivo() {
    const n = this.nivel;
    const gapMax = Math.min(this.velRef * 0.5, 95 + n * 14);
    const gap = chance(0.22) ? 0 : rand(55, Math.max(60, gapMax));
    const rua = chance(0.36);
    let y = rua ? 455 : clamp(this.lastY + rand(-85, 75), 300, 435);
    if (gap > 0 && this.lastY - y > 75) y = this.lastY - 75;
    if (gap === 0 && this.lastY - y > 60) y = this.lastY - 60;
    const w = rua ? rand(520, 900) : rand(240, 520);
    const x = this.genX + gap;
    const p = this.addPlat(x, w, y, rua ? 'rua' : 'telhado');
    if (x > this.semInimigosAte) {
      if (rua) {
        if (w > 640 && chance(0.4 + n * 0.03)) this.inimigos.push({ tipo: 'carro', x: x + w - 130, y, ativo: false, vx: 0, vy: 0, plat: p, roda: 0 });
        else if (chance(0.55 + n * 0.03)) { const dx = x + w * rand(0.45, 0.7); this.inimigos.push({ tipo: 'cao', x: dx, y, vx: -75, min: x + 10, max: x + w - 70, fase: 0, latiu: false }); }
      } else if (w > 300 && chance(0.4 + n * 0.03)) {
        const cx = x + w * rand(0.35, 0.65);
        this.addPlat(cx, 34, y - 30, 'caixa');
      }
    }
    if (chance(0.65)) this.itens.push({ tipo: 'rato', x: x + w * rand(0.2, 0.75), y, vx: 0, min: x + 4, max: x + w - 20, fase: Math.random() * 6 });
    if (gap > 70 && chance(0.45)) this.itens.push({ tipo: 'peixe', x: x - gap / 2, y: Math.min(y, this.lastY) - 80, fase: Math.random() * 6 });
    else if (chance(0.3)) this.itens.push({ tipo: 'peixe', x: x + w * rand(0.2, 0.9), y: y - 16, fase: Math.random() * 6 });
    this.lastY = y; this.genX = x + w;
  }

  genFantasma() {
    const n = this.nivel;
    const gap = rand(90, 165 + n * 8);
    const w = rand(170, 380);
    const y = clamp(this.lastY + rand(-110, 100), 240, 430);
    const x = this.genX + gap;
    this.addPlat(x, w, y, this.B.plat);
    const k = 1 + ((Math.random() * 3) | 0);
    for (let i = 0; i < k; i++) this.itens.push({ tipo: 'luz', x: x + (w * (i + 1)) / (k + 1), y: y - 45 - rand(0, 45), fase: Math.random() * 6 });
    if (chance(0.55)) this.itens.push({ tipo: 'luz', x: x - gap / 2, y: Math.min(y, this.lastY) - 95, fase: Math.random() * 6 });
    if (x > this.semInimigosAte && !this.portal && chance(0.38 + n * 0.04)) {
      this.inimigos.push({ tipo: 'sombra', x: x - gap / 2 + rand(-40, 60), y0: rand(230, 380), y: 0, amp: rand(30, 70), fase: Math.random() * 6, vx: -rand(20, 55) });
    }
    this.lastY = y; this.genX = x + w;
  }

  limpar(minX) {
    this.plats = this.plats.filter((p) => p.x + p.w > minX);
    this.itens = this.itens.filter((i) => i.x > minX && !i.pego);
    this.inimigos = this.inimigos.filter((e) => e.x > minX - 200 && e.y < VH + 300);
  }

  platAbaixo(x) {
    let melhor = null;
    for (const p of this.plats) if (p.tipo !== 'caixa' && p.x + p.w > x + 60 && (!melhor || p.x < melhor.x)) melhor = p;
    return melhor;
  }

  // -------- partículas --------
  novaAmb(inicio) {
    const a = this.B.ambiente;
    const p = { x: Math.random() * 1600, y: inicio ? Math.random() * VH : -10, a: Math.random() };
    if (a === 'chuva') { p.vx = -60; p.vy = 520 + Math.random() * 200; p.l = 8 + Math.random() * 8; }
    else if (a === 'poeira') { p.vx = -10 - Math.random() * 20; p.vy = -5 + Math.random() * 10; p.r = 0.8 + Math.random() * 1.6; }
    else if (a === 'motas') { p.vx = -8; p.vy = -10 - Math.random() * 25; p.r = 1 + Math.random() * 2.2; if (!inicio) p.y = VH + 10; }
    else { p.vx = -15 - Math.random() * 20; p.vy = 4 + Math.random() * 10; p.r = 0.8 + Math.random() * 1.8; }
    return p;
  }
  atualizarAmb(dt, VW) {
    for (const p of this.amb) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > VH + 20 || p.y < -20 || p.x < -20) { Object.assign(p, this.novaAmb(false)); p.x = Math.random() * (VW + 100); if (this.B.ambiente !== 'motas' && p.y < 0 && p.vy < 0) p.y = VH; }
    }
    for (const q of this.parts) {
      q.vida -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt;
      if (q.arrasto) { q.vx *= 1 - q.arrasto * dt; q.vy *= 1 - q.arrasto * dt; }
    }
    this.parts = this.parts.filter((q) => q.vida > 0);
  }
  explodir(x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = rand(o.vmin || 40, o.vmax || 220);
      this.parts.push({ x: x + rand(-14, 14), y: y + rand(-14, 14), vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.sobe || 0),
        vida: rand(0.5, 1) * (o.vida || 1), max: o.vida || 1, r: rand(o.rmin || 3, o.rmax || 10), tipo: o.tipo, cor: o.cor, g: o.g || 0, arrasto: o.arrasto || 1.5, img: o.img ? o.img[i % o.img.length] : null });
    }
  }

  // -------- desenho --------
  // padrão com a textura pintada da plataforma deste mundo
  pad(ctx) {
    const img = ARTE_CEN.tex[this.B.arte];
    if (!img || !img.complete || !img.naturalWidth) return null;
    if (!this._pad) {
      this._pad = ctx.createPattern(img, 'repeat');
      this._pad.setTransform(new DOMMatrix().scale(this.fantasma ? 0.6 : 0.55));
    }
    return this._pad;
  }

  desenharFundo(ctx, v) {
    const B = this.B, S = v.S;
    ctx.setTransform(S, 0, 0, S, 0, v.OY);
    const gr = ctx.createLinearGradient(0, 0, 0, VH);
    gr.addColorStop(0, B.ceu[0]); gr.addColorStop(0.55, B.ceu[1]); gr.addColorStop(1, B.ceu[2]);
    ctx.fillStyle = gr; ctx.fillRect(-10, -v.OY / S - 10, v.VW + 20, v.H / S + 20);
    const cam = this.cam + this.drift;
    const img = ARTE_CEN.fundo[B.arte];
    if (img && img.complete && img.naturalWidth) {
      const h = VH * 1.08, w = img.naturalWidth * (h / img.naturalHeight);
      let off = -((cam * 0.12) % w);
      if (off > 0) off -= w;
      const y0 = -VH * 0.05 + Math.sin(this.t * 0.2) * 3;
      for (let x = off; x < v.VW; x += w) ctx.drawImage(img, x, y0, w + 1, h);
    }
    // névoa que passa entre o fundo e as plataformas
    const neb = neblinaDe(this.bk, S);
    ctx.setTransform(1, 0, 0, 1, 0, v.OY);
    ctx.globalAlpha = this.fantasma ? 0.45 : 0.75;
    let off = -(((cam * 0.35 + this.t * 16) * S) % neb.width);
    if (off > 0) off -= neb.width;
    for (let x = off; x < v.W; x += neb.width) ctx.drawImage(neb, x, 0);
    ctx.globalAlpha = 1;
    ctx.setTransform(S, 0, 0, S, 0, v.OY);
    const g3 = ctx.createLinearGradient(0, 420, 0, VH);
    g3.addColorStop(0, rgba(B.abismo, 0)); g3.addColorStop(1, rgba(B.abismo, this.fantasma ? 0.6 : 0.95));
    ctx.fillStyle = g3; ctx.fillRect(-10, 420, v.VW + 20, VH - 420 + v.OY / S + 10);
  }

  desenharFrente(ctx, v) {
    const neb = neblinaDe(this.bk, v.S);
    ctx.setTransform(1, 0, 0, 1, 0, v.OY + 120 * v.S);
    ctx.globalAlpha = this.fantasma ? 0.2 : 0.32;
    let off = -((((this.cam + this.drift) * 1.15 + this.t * 30) * v.S) % neb.width);
    if (off > 0) off -= neb.width;
    for (let x = off; x < v.W; x += neb.width) ctx.drawImage(neb, x, 0);
    ctx.globalAlpha = 1;
  }

  desenharPlats(ctx, v) {
    const B = this.B, L = this.cam - 40, Rr = this.cam + v.VW + 40;
    const fundo = VH + v.OY / v.S + 10;
    const pad = this.pad(ctx) || B.solido;
    for (const p of this.plats) {
      if (p.x > Rr || p.x + p.w < L) continue;
      if (p.tipo === 'telhado' || p.tipo === 'rua') {
        for (const lx of p.postes) {
          ctx.strokeStyle = B.solido; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(lx, p.y); ctx.lineTo(lx, p.y - 130); ctx.quadraticCurveTo(lx + 4, p.y - 136, lx + 24, p.y - 132); ctx.stroke();
          ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx + 20, p.y - 132); ctx.lineTo(lx + 20, p.y - 121); ctx.stroke();
          glow(ctx, B.janela, lx + 20, p.y - 110, 60 + Math.sin(this.t * 3 + lx) * 4, 0.6);
          ctx.fillStyle = B.solido; ctx.fillRect(lx + 14, p.y - 122, 12, 3);
          ctx.fillStyle = B.janela; ctx.fillRect(lx + 16, p.y - 119, 8, 12);
        }
        ctx.fillStyle = pad; ctx.fillRect(p.x, p.y, p.w, fundo - p.y);
        const g = ctx.createLinearGradient(0, p.y, 0, p.y + 190);
        g.addColorStop(0, rgba(B.solido, 0.3)); g.addColorStop(1, rgba(B.solido, 0.95));
        ctx.fillStyle = g; ctx.fillRect(p.x, p.y, p.w, fundo - p.y);
        bordaTinta(ctx, p, B.solido, fundo);
        if (p.tipo === 'rua') {
          ctx.fillStyle = rgba(B.janela, 0.16);
          for (const lx of p.postes) { ctx.beginPath(); ctx.ellipse(lx + 20, p.y + 10, 38, 3, 0, 0, TAU); ctx.fill(); }
        }
      } else if (p.tipo === 'caixa') {
        ctx.fillStyle = pad; ctx.fillRect(p.x, p.y, p.w, 30);
        ctx.fillStyle = rgba(B.solido, 0.45); ctx.fillRect(p.x, p.y, p.w, 30);
        ctx.strokeStyle = B.solido; ctx.lineWidth = 2.2;
        ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, 28);
        ctx.beginPath(); ctx.moveTo(p.x + 3, p.y + 3); ctx.lineTo(p.x + p.w - 3, p.y + 27); ctx.moveTo(p.x + p.w - 3, p.y + 3); ctx.lineTo(p.x + 3, p.y + 27); ctx.stroke();
      } else if (p.tipo === 'folha') {
        const { x, w, y } = p;
        ctx.strokeStyle = '#0b3550'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x + w * 0.45, y + 22); ctx.bezierCurveTo(x + w * 0.5, y + 120, x + w * 0.3, y + 180, x + w * 0.42, VH + 20); ctx.stroke();
        glow(ctx, B.luz, x + w / 2, y + 10, w * 0.55, 0.18);
        ctx.beginPath(); ctx.moveTo(x - 10, y + 8);
        ctx.quadraticCurveTo(x + w * 0.12, y, x + w * 0.3, y); ctx.lineTo(x + w * 0.7, y);
        ctx.quadraticCurveTo(x + w * 0.9, y, x + w + 12, y + 6);
        ctx.quadraticCurveTo(x + w * 0.55, y + 46, x - 10, y + 8);
        ctx.fillStyle = pad; ctx.fill();
        ctx.strokeStyle = 'rgba(200,250,255,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = 'rgba(210,250,255,0.45)'; ctx.fillRect(x + w * 0.12, y, w * 0.76, 1.5);
      } else if (p.tipo === 'ponte') {
        const { x, w, y } = p;
        const P = new Path2D();
        P.rect(x, y, w, 30);
        const n = Math.max(1, Math.round(w / 130)), passo = w / n;
        for (let k = 0; k <= n; k++) {
          const px = x + k * passo - (k === 0 ? 0 : k === n ? 26 : 13);
          P.rect(px, y + 29, 26, fundo - y);
        }
        for (let k = 0; k < n; k++) {
          const a = x + k * passo + (k === 0 ? 26 : 13), b = x + (k + 1) * passo - (k === n - 1 ? 26 : 13), r = (b - a) / 2;
          const A = new Path2D();
          A.moveTo(a, y + 29); A.lineTo(b, y + 29); A.lineTo(b, y + 30 + r * 0.6);
          A.ellipse((a + b) / 2, y + 30 + r * 0.6, r, r * 0.6, 0, 0, Math.PI, true); A.lineTo(a, y + 29); A.closePath();
          P.addPath(A);
        }
        ctx.fillStyle = pad; ctx.fill(P);
        const g = ctx.createLinearGradient(0, y, 0, y + 260);
        g.addColorStop(0, 'rgba(60,8,18,0.1)'); g.addColorStop(1, 'rgba(60,8,18,0.8)');
        ctx.fillStyle = g; ctx.fill(P);
        bordaTinta(ctx, p, '#3a0a14', null);
      }
    }
  }

  desenharObjetos(ctx, v, gatoX) {
    const B = this.B, t = this.t, L = this.cam - 60, Rr = this.cam + v.VW + 300;
    for (const i of this.itens) {
      if (i.pego || i.x < L || i.x > Rr) continue;
      if (i.tipo === 'rato') { if (!pintarRato(ctx, i, t)) desenharRato(ctx, i, t); }
      else if (i.tipo === 'peixe' && pintarPeixe(ctx, i, t)) { /* pintado */ }
      else if (i.tipo === 'peixe') {
        const y = i.y + Math.sin(t * 2.5 + i.fase) * 3;
        glow(ctx, '#f6edd8', i.x, y, 22, 0.35);
        ctx.strokeStyle = '#efe6d2'; ctx.fillStyle = '#efe6d2'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(i.x - 10, y); ctx.lineTo(i.x + 8, y);
        for (let k = -6; k <= 4; k += 4) { ctx.moveTo(i.x + k, y - 5); ctx.lineTo(i.x + k + 1, y + 5); }
        ctx.moveTo(i.x - 10, y); ctx.lineTo(i.x - 16, y - 5); ctx.moveTo(i.x - 10, y); ctx.lineTo(i.x - 16, y + 5);
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(i.x + 7, y - 5); ctx.lineTo(i.x + 15, y); ctx.lineTo(i.x + 7, y + 5); ctx.fill();
      } else if (i.tipo === 'luz') {
        const y = i.y + Math.sin(t * 2 + i.fase) * 6, pul = 1 + Math.sin(t * 5 + i.fase) * 0.15;
        glow(ctx, B.luz, i.x, y, 30 * pul, 0.85);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(i.x, y, 3.6, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1;
        const s = 9 * pul;
        ctx.beginPath(); ctx.moveTo(i.x - s, y); ctx.lineTo(i.x + s, y); ctx.moveTo(i.x, y - s); ctx.lineTo(i.x, y + s); ctx.stroke();
      }
    }
    for (const e of this.inimigos) {
      if (e.x < L - 100 || e.x > Rr) continue;
      if (e.tipo === 'cao') { if (!pintarCao(ctx, e, B)) desenharCao(ctx, e, B); }
      else if (e.tipo === 'carro') { if (!pintarCarro(ctx, e, B)) desenharCarro(ctx, e, B); }
      else if (e.tipo === 'sombra') { if (!pintarSombra(ctx, e, B, t)) desenharSombra(ctx, e, B, t); }
    }
    if (this.portal) desenharPortal(ctx, this.portal, B, t);
  }

  desenharParts(ctx, v) {
    for (const q of this.parts) {
      const a = clamp(q.vida / q.max, 0, 1);
      if (q.tipo === 'tinta') { ctx.globalAlpha = a; stamp(ctx, q.img, q.x, q.y, q.r * (0.6 + (1 - a) * 0.8)); }
      else if (q.tipo === 'luz') { glow(ctx, q.cor, q.x, q.y, q.r * 2.5, a); }
      else { ctx.globalAlpha = a; ctx.fillStyle = q.cor; ctx.fillRect(q.x - q.r / 2, q.y - q.r / 2, q.r, q.r); }
    }
    ctx.globalAlpha = 1;
  }

  desenharAmb(ctx, v, frente) {
    const a = this.B.ambiente;
    ctx.save();
    if (a === 'chuva') {
      ctx.strokeStyle = 'rgba(210,225,200,0.22)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (const p of this.amb) { if ((p.a > 0.5) !== frente) continue; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.l * 0.12, p.y - p.l); }
      ctx.stroke();
    } else if (a === 'motas') {
      for (const p of this.amb) { if ((p.a > 0.5) !== frente) continue; glow(ctx, '#aef0ff', p.x, p.y, p.r * 4, 0.5 + Math.sin(this.t * 3 + p.a * 9) * 0.3); }
    } else {
      ctx.fillStyle = a === 'poeira' ? 'rgba(255,236,200,0.6)' : 'rgba(70,10,20,0.55)';
      for (const p of this.amb) { if ((p.a > 0.5) !== frente) continue; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
}

// ---------- Personagens secundários ----------
let _ratoStamp = null;
function desenharRato(ctx, r, t) {
  if (!_ratoStamp) _ratoStamp = makeFluff('#8e918a', 32, 5, true);
  const corre = Math.abs(r.vx) > 5;
  const b = corre ? Math.abs(Math.sin(t * 18 + r.fase)) * 2 : 0;
  const x = r.x, y = r.y - b;
  ctx.strokeStyle = '#a49d97'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x - 8, y - 5); ctx.quadraticCurveTo(x - 18, y - 2 + Math.sin(t * 6 + r.fase) * 3, x - 24, y - 8); ctx.stroke();
  stamp(ctx, _ratoStamp, x, y - 6, 7.5);
  stamp(ctx, _ratoStamp, x + 8, y - 7, 4.8);
  ctx.fillStyle = '#c9a3a3'; ctx.beginPath(); ctx.arc(x + 6, y - 12, 2.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + 10, y - 8, 0.9, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c9a3a3'; ctx.beginPath(); ctx.arc(x + 13, y - 6.5, 1, 0, TAU); ctx.fill();
}

function desenharCao(ctx, e, B) {
  const x = e.x, y = e.y, f = e.fase;
  const cor = '#08090a';
  ctx.fillStyle = cor; ctx.strokeStyle = cor; ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  const pernas = [[14, 0], [20, Math.PI], [42, Math.PI * 0.5], [48, Math.PI * 1.5]];
  for (const [px, o] of pernas) {
    ctx.beginPath(); ctx.moveTo(x + px, y - 20); ctx.lineTo(x + px + Math.cos(f + o) * 7, y - Math.max(0, Math.sin(f + o)) * 5); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(x + 32, y - 26, 25, 11, 0.05, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 54, y - 30); ctx.quadraticCurveTo(x + 66, y - 44, x + 62, y - 50 + Math.sin(f * 2) * 3); ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + 8, y - 34, 10, 9, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 2, y - 36); ctx.lineTo(x - 12, y - 30); ctx.lineTo(x - 10, y - 25); ctx.lineTo(x + 4, y - 26); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 10, y - 41); ctx.lineTo(x + 18, y - 52); ctx.lineTo(x + 16, y - 38); ctx.fill();
  glow(ctx, '#ff9a3c', x + 4, y - 36, 9, 0.9);
  ctx.fillStyle = '#ffcf8a'; ctx.beginPath(); ctx.arc(x + 4, y - 36, 1.5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(240,235,225,0.9)';
  ctx.beginPath(); ctx.moveTo(x - 9, y - 26); ctx.lineTo(x - 7, y - 23); ctx.lineTo(x - 5, y - 26); ctx.fill();
}

function desenharCarro(ctx, e, B) {
  const x = e.x, y = e.y;
  const gr = ctx.createLinearGradient(x, 0, x - 300, 0);
  gr.addColorStop(0, 'rgba(255,226,140,0.45)'); gr.addColorStop(1, 'rgba(255,226,140,0)');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(x + 4, y - 24); ctx.lineTo(x - 300, y - 70); ctx.lineTo(x - 300, y + 6); ctx.lineTo(x + 4, y - 16); ctx.fill();
  ctx.fillStyle = '#060706';
  ctx.beginPath();
  ctx.moveTo(x, y - 12); ctx.lineTo(x + 2, y - 28); ctx.lineTo(x + 26, y - 31); ctx.lineTo(x + 38, y - 48); ctx.lineTo(x + 86, y - 48);
  ctx.lineTo(x + 100, y - 31); ctx.lineTo(x + 122, y - 29); ctx.lineTo(x + 124, y - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgba(B.janela, 0.35);
  ctx.beginPath(); ctx.moveTo(x + 42, y - 44); ctx.lineTo(x + 60, y - 44); ctx.lineTo(x + 60, y - 32); ctx.lineTo(x + 32, y - 32); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 64, y - 44); ctx.lineTo(x + 84, y - 44); ctx.lineTo(x + 94, y - 32); ctx.lineTo(x + 64, y - 32); ctx.fill();
  for (const wx of [24, 98]) {
    ctx.fillStyle = '#060706'; ctx.beginPath(); ctx.arc(x + wx, y - 9, 10, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a3a36'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + wx + Math.cos(e.roda) * 6, y - 9 + Math.sin(e.roda) * 6); ctx.lineTo(x + wx - Math.cos(e.roda) * 6, y - 9 - Math.sin(e.roda) * 6); ctx.stroke();
  }
  glow(ctx, '#ffe7a0', x + 3, y - 21, 30, 0.9);
  glow(ctx, '#ff3b30', x + 122, y - 22, 14, 0.7);
}

let _sombraStamps = {};
function desenharSombra(ctx, e, B, t) {
  const st = _sombraStamps[B.sombra] || (_sombraStamps[B.sombra] = [0, 1, 2].map((i) => makeFluff(B.sombra, 48, 70 + i, true)));
  const x = e.x, y = e.y;
  for (let k = 0; k < 5; k++) {
    const a = t * 1.5 + k * 1.3;
    ctx.globalAlpha = 0.9;
    stamp(ctx, st[k % 3], x + Math.cos(a) * 7 + k * 5, y + Math.sin(a) * 6, 16 - k * 1.6);
  }
  ctx.globalAlpha = 0.5;
  stamp(ctx, st[1], x + 28 + Math.sin(t * 3) * 4, y + 6, 8);
  stamp(ctx, st[2], x + 40 + Math.sin(t * 2.4) * 5, y + 10, 5);
  ctx.globalAlpha = 1;
  glow(ctx, B.olhoSombra, x - 5, y - 4, 10, 0.8); glow(ctx, B.olhoSombra, x + 5, y - 4, 10, 0.8);
  ctx.fillStyle = B.olhoSombra;
  ctx.beginPath(); ctx.ellipse(x - 5, y - 4, 2.8, 1.2, 0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 5, y - 4, 2.8, 1.2, -0.3, 0, TAU); ctx.fill();
}

function desenharPortal(ctx, p, B, t) {
  const r = p.r * (p.abre || 1);
  glow(ctx, B.luz, p.x, p.y, r * 2.4, 0.6);
  ctx.save();
  ctx.translate(p.x, p.y);
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, rgba(B.luz, 0.15));
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, r + 8, 0, TAU); ctx.stroke();
  ctx.rotate(t * 0.6);
  ctx.fillStyle = '#ffffff';
  for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * (r + 16), Math.sin(a) * (r + 16), k % 4 ? 1.2 : 2.6, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// ---------- Personagens pintados (Gemini), com o desenho por código de reserva ----------
const ARTE_INI = new Image();
ARTE_INI.src = 'arte/inimigos.png';
const CEL_INI = { w: 288, h: 175 };
// quadros: 0-1 rato, 2-3 cão (virado à direita), 4-5 sombra, 6 carro, 7 peixe
function quadroIni(ctx, q, cx, base, esc, inverter, alpha) {
  if (!ARTE_INI.complete || !ARTE_INI.naturalWidth) return false;
  const w = CEL_INI.w * esc, h = CEL_INI.h * esc;
  ctx.save();
  if (alpha != null) ctx.globalAlpha *= alpha;
  ctx.translate(cx, base);
  if (inverter) ctx.scale(-1, 1);
  ctx.drawImage(ARTE_INI, q * CEL_INI.w, 0, CEL_INI.w, CEL_INI.h, -w / 2, -h + 6 * esc, w, h);
  ctx.restore();
  return true;
}
function pintarRato(ctx, r, t) {
  const corre = Math.abs(r.vx) > 5;
  const q = corre ? (Math.floor(t * 12 + r.fase) % 2) : 0;
  return quadroIni(ctx, q, r.x - 2, r.y + 1, 0.19, false);
}
function pintarCao(ctx, e, B) {
  const q = 2 + (Math.floor(e.fase / 3) % 2);
  return quadroIni(ctx, q, e.x + 28, e.y + 1, 0.3, e.vx < 0);
}
function pintarCarro(ctx, e, B) {
  const x = e.x, y = e.y;
  const gr = ctx.createLinearGradient(x, 0, x - 300, 0);
  gr.addColorStop(0, 'rgba(255,226,140,0.45)'); gr.addColorStop(1, 'rgba(255,226,140,0)');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(x + 6, y - 22); ctx.lineTo(x - 300, y - 70); ctx.lineTo(x - 300, y + 6); ctx.lineTo(x + 6, y - 14); ctx.fill();
  const tremor = e.ativo ? Math.sin(e.roda * 3) * 0.8 : 0;
  if (!quadroIni(ctx, 6, x + 64, y + 2 + tremor, 0.47, false)) return false;
  glow(ctx, '#ffe7a0', x + 4, y - 20, 30, 0.9);
  glow(ctx, '#ff3b30', x + 124, y - 22, 12, 0.6);
  return true;
}
function pintarSombra(ctx, e, B, t) {
  const q = 4 + (Math.floor(t * 2 + e.fase) % 2);
  glow(ctx, B.olhoSombra, e.x, e.y - 4, 34, 0.25);
  const esc = 0.3 + Math.sin(t * 3 + e.fase) * 0.012;
  return quadroIni(ctx, q, e.x + 6, e.y + 26, esc, false, 0.95);
}
function pintarPeixe(ctx, i, t) {
  const y = i.y + Math.sin(t * 2.5 + i.fase) * 3;
  glow(ctx, '#f6edd8', i.x, y, 26, 0.55);
  return quadroIni(ctx, 7, i.x, y + 8, 0.17, false);
}
