'use strict';
// O gato: corpo de tinta aquarelada (vivo, preto) ou de luz (fantasma, branco)
const COR_TINTA = '#0c0b0f';
const COR_ALMA = '#f3f7ff';

// Artes pintadas (Gemini, nanquim e aquarela) recortadas por tools/fatiar.py
const CEL_GATO = { corrida: { w: 278, h: 192, n: 8 }, poses: { w: 275, h: 215, n: 8 } };
const ARTE_GATO = {};
for (const k of ['corrida', 'poses']) {
  ARTE_GATO[k] = {};
  for (const v of ['vivo', 'alma']) {
    const im = new Image();
    im.src = `arte/gato-${k}${v === 'alma' ? '-alma' : ''}.png`;
    ARTE_GATO[k][v] = im;
  }
}
const ESCALA_GATO = 0.3;
const arteGatoPronta = () => Object.values(ARTE_GATO).every((o) => o.vivo.complete && o.vivo.naturalWidth && o.alma.complete && o.alma.naturalWidth);

class Gato {
  constructor() {
    this.tinta = [0, 1, 2].map((i) => makeFluff(COR_TINTA, 64, 11 + i * 7, true));
    this.alma = [0, 1, 2].map((i) => makeFluff(COR_ALMA, 64, 41 + i * 7, true));
    this.reset(0, 400);
  }

  reset(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.chao = true; this.fase = 0; this.sq = 0; this.pulos = 0;
    this.planando = false; this.caudaA = -2.3; this.piscaT = 2; this.pisca = 0;
    this.tPulo = 0; this.coyote = 0; this.inv = 0;
  }

  animar(dt, t, fantasma) {
    this.fase += this.chao ? (this.vx * dt) / 22 : dt * 2;
    this.sq = Math.max(0, this.sq - dt * 5);
    this.piscaT -= dt;
    if (this.piscaT < 0) { this.pisca = 0.13; this.piscaT = rand(2, 5); }
    this.pisca = Math.max(0, this.pisca - dt);
    const vel = clamp(this.vx / 420, 0, 1);
    let alvo;
    if (fantasma) alvo = -2.45 + Math.sin(t * 1.3) * 0.25 - vel * 0.3;
    else if (!this.chao) alvo = this.vy < 0 ? -2.95 : -2.05;
    else alvo = lerp(-2.2, -2.85, vel);
    this.caudaA = lerp(this.caudaA, alvo, Math.min(1, dt * 6));
  }

  pernas(run, ar, ph, F, t, hip, che) {
    const frente = { x: che.x + 2, y: che.y + 7 }, tras = { x: hip.x + 3, y: hip.y + 7 };
    const defs = [
      { b: tras, off: 0.6, longe: true, w: 5.6, tipo: 't' },
      { b: frente, off: Math.PI, longe: true, w: 4.2, tipo: 'f' },
      { b: tras, off: Math.PI + 0.6, longe: false, w: 6, tipo: 't' },
      { b: frente, off: 0, longe: false, w: 4.6, tipo: 'f' },
    ];
    return defs.map((d) => {
      let px, py;
      const f = d.tipo === 'f';
      if (F && ar) { px = d.b.x + (f ? 7 : -7) + (d.longe ? 3 : 0); py = -9 + Math.sin(t * 3 + d.off) * 2; }
      else if (ar) {
        if (this.vy < 0) { px = d.b.x + (f ? 15 : -16) + (d.longe ? 3 : 0); py = f ? -13 : -6; }
        else { px = d.b.x + (f ? 13 : 7) + (d.longe ? 3 : 0); py = -1; }
      } else if (run) {
        const p = ph + d.off;
        px = d.b.x + Math.cos(p) * 12; py = -Math.max(0, Math.sin(p)) * 8;
      } else { px = d.b.x + (d.longe ? 4 : 0); py = 0; }
      const mx = (d.b.x + px) / 2, my = (d.b.y + py) / 2;
      return { ...d, px, py, kx: f ? mx + 3 : mx - 7, ky: my - 2 };
    });
  }

  desenharArte(ctx, sx, sy, t, o) {
    const F = !!o.fantasma;
    let folha = 'poses', q;
    if (this.chao && this.vx > 40) { folha = 'corrida'; q = Math.floor(this.fase * 0.9) % 8; }
    else if (!this.chao) {
      if (F && (this.planando || Math.abs(this.vy) < 60)) q = 7;
      else if (this.vy < -180) q = 0;
      else if (this.vy < 160) q = 1;
      else q = 2;
    } else if (this.sq > 0.35) q = 3;
    else q = o.sentado ? 6 : 4;
    const c = CEL_GATO[folha], img = ARTE_GATO[folha][F ? 'alma' : 'vivo'], E = ESCALA_GATO;
    ctx.save();
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (F && !this.chao) sy += Math.sin(t * 3) * 2;
    ctx.translate(sx + 6, sy);
    if (o.aura) glow(ctx, o.aura, -2, -26, F ? 85 : 70, o.auraA != null ? o.auraA : F ? 0.5 : 0.22);
    ctx.scale(1 + this.sq * 0.12, 1 - this.sq * 0.12);
    if (!this.chao && q !== 7) { ctx.translate(0, -28); ctx.rotate(clamp(this.vy / 2600, -0.14, 0.18)); ctx.translate(0, 28); }
    if (o.contorno) { ctx.shadowColor = o.contorno; ctx.shadowBlur = 10; }
    ctx.drawImage(img, q * c.w, 0, c.w, c.h, (-c.w * E) / 2, -(c.h - 6) * E, c.w * E, c.h * E);
    ctx.shadowBlur = 0;
    if (folha === 'corrida') {
      // mistura com o próximo quadro para a corrida ficar contínua
      const frac = this.fase * 0.9 - Math.floor(this.fase * 0.9);
      ctx.globalAlpha *= frac * 0.85;
      ctx.drawImage(img, ((q + 1) % 8) * c.w, 0, c.w, c.h, (-c.w * E) / 2, -(c.h - 6) * E, c.w * E, c.h * E);
    }
    ctx.restore();
  }

  desenhar(ctx, sx, sy, t, o) {
    o = o || {};
    if (arteGatoPronta()) return this.desenharArte(ctx, sx, sy, t, o);
    const F = !!o.fantasma;
    const st = F ? this.alma : this.tinta;
    const corCorpo = F ? COR_ALMA : COR_TINTA;
    const corPata = F ? '#cfe2ff' : '#d9cfcb';
    const run = this.chao && this.vx > 40;
    const ar = !this.chao;
    const ph = this.fase;
    let bob = run ? -Math.abs(Math.sin(ph)) * 3 : Math.sin(t * 2.2) * 0.8;
    if (F && ar) bob += Math.sin(t * 3) * 2;
    const est = ar ? clamp(-this.vy / 650, -0.6, 1) : run ? Math.sin(ph * 2) * 0.15 : 0;
    const ang = ar ? clamp(this.vy / 1500, -0.32, 0.38) : 0;

    ctx.save();
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.translate(sx, sy);
    if (o.aura) glow(ctx, o.aura, 4, -26, F ? 80 : 70, o.auraA != null ? o.auraA : F ? 0.5 : 0.25);
    const sq = this.sq;
    ctx.scale(1 + sq * 0.18, 1 - sq * 0.22);
    ctx.translate(0, -26); ctx.rotate(ang); ctx.translate(0, 26);

    const hip = { x: -16 - est * 5, y: -28 + bob };
    const bel = { x: -2, y: -27 + bob };
    const che = { x: 12 + est * 4, y: -29 + bob - est * 2 };
    const cab = { x: 26 + est * 5, y: -42 + bob - est * 3 };
    if (run) { hip.y += Math.sin(ph * 2) * 1.5; che.y -= Math.sin(ph * 2) * 1.5; }

    const pernas = this.pernas(run, ar, ph, F, t, hip, che);
    const desenhaPerna = (l) => {
      ctx.globalAlpha *= F ? 0.6 : 1;
      ctx.strokeStyle = corCorpo; ctx.lineWidth = l.w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(l.b.x, l.b.y); ctx.quadraticCurveTo(l.kx, l.ky, l.px, l.py - 1.5); ctx.stroke();
      ctx.fillStyle = corPata;
      ctx.beginPath(); ctx.ellipse(l.px + 1.5, l.py - 1.6, 2.6, 1.7, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha /= F ? 0.6 : 1;
    };
    const baseA = ctx.globalAlpha;
    ctx.globalAlpha = baseA * (F ? 0.75 : 0.9);
    pernas.filter((l) => l.longe).forEach(desenhaPerna);
    ctx.globalAlpha = baseA;

    // cauda peluda
    const n = 9, seg = 6.6;
    const curl = run ? 0.05 : ar ? 0.03 : 0.17;
    let x = hip.x - 12, y = hip.y - 5;
    for (let i = 0; i < n; i++) {
      const a = this.caudaA + curl * i + Math.sin(t * 3 - i * 0.55) * 0.07 * (1 + i * 0.15);
      x += Math.cos(a) * seg; y += Math.sin(a) * seg;
      const r = 6 + i * 0.5;
      if (F) ctx.globalAlpha = baseA * (1 - (i / n) * 0.55);
      stamp(ctx, st[i % 3], x, y, r);
    }
    ctx.globalAlpha = baseA;

    // corpo
    stamp(ctx, st[0], hip.x, hip.y, 18);
    stamp(ctx, st[1], bel.x, bel.y, 17);
    stamp(ctx, st[2], che.x, che.y, 15.5);
    stamp(ctx, st[0], (che.x + cab.x) / 2, (che.y + cab.y) / 2 + 2, 11);
    stamp(ctx, st[1], cab.x, cab.y, 12);
    stamp(ctx, st[2], cab.x + 9, cab.y + 3.5, 5.5);

    pernas.filter((l) => !l.longe).forEach(desenhaPerna);

    // orelhas
    const hx = cab.x, hy = cab.y;
    ctx.fillStyle = corCorpo;
    ctx.beginPath(); ctx.moveTo(hx - 10, hy - 4); ctx.lineTo(hx - 6, hy - 20); ctx.lineTo(hx + 1, hy - 8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + 1, hy - 8); ctx.lineTo(hx + 8, hy - 21); ctx.lineTo(hx + 12, hy - 4); ctx.fill();
    ctx.fillStyle = F ? '#d6e3f7' : '#3a2f36';
    ctx.beginPath(); ctx.moveTo(hx + 4, hy - 9); ctx.lineTo(hx + 8, hy - 17); ctx.lineTo(hx + 10, hy - 8); ctx.fill();

    // olhos amendoados
    const ab = this.pisca > 0 ? 0.15 : 1;
    const corOlho = F ? '#2f4572' : '#f4f0e2';
    if (!F) { glow(ctx, '#fff6d8', hx + 3, hy - 1, 7, 0.45); glow(ctx, '#fff6d8', hx + 10.5, hy - 1.5, 6, 0.4); }
    ctx.fillStyle = corOlho;
    ctx.beginPath(); ctx.ellipse(hx + 3, hy - 1, 3.4, 1.6 * ab, -0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 10.5, hy - 1.5, 2.7, 1.4 * ab, -0.2, 0, TAU); ctx.fill();

    // bigodes
    ctx.strokeStyle = F ? 'rgba(120,150,200,0.8)' : 'rgba(240,235,225,0.7)';
    ctx.lineWidth = 0.7;
    const bx = hx + 13, by = hy + 4;
    ctx.beginPath();
    ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 8, by - 4, bx + 16, by - 3);
    ctx.moveTo(bx, by + 1); ctx.quadraticCurveTo(bx + 9, by, bx + 17, by + 2);
    ctx.moveTo(bx - 1, by + 2); ctx.quadraticCurveTo(bx + 7, by + 4, bx + 13, by + 7);
    ctx.moveTo(hx - 7, hy + 2); ctx.quadraticCurveTo(hx - 13, hy + 1, hx - 18, hy + 3);
    ctx.stroke();
    ctx.restore();
  }
}
