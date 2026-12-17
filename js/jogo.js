'use strict';
// 7 Vidas: estados, física, travessia entre os mundos, HUD e telas
const cv = document.getElementById('jogo');
const ctx = cv.getContext('2d');
const V = { S: 1, OY: 0, VW: 960, W: 960, H: 540 };
let grao = null, padraoGrao = null;

function redimensionar() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  cv.width = Math.floor(innerWidth * dpr);
  cv.height = Math.floor(innerHeight * dpr);
  V.W = cv.width; V.H = cv.height;
  V.S = Math.min(cv.height / VH, cv.width / 720);
  V.VW = cv.width / V.S;
  V.OY = Math.max(0, (cv.height - VH * V.S) / 2);
  limparCacheCamadas();
  padraoGrao = null;
}
addEventListener('resize', redimensionar);
redimensionar();

const ORDINAIS = ['Primeira', 'Segunda', 'Terceira', 'Quarta', 'Quinta', 'Sexta', 'Sétima'];
const MORTES = {
  queda: 'Caiu entre os telhados',
  cao: 'O cão foi mais rápido',
  carro: 'Os faróis chegaram antes',
  fome: 'A fome venceu',
};

const gato = new Gato();
const J = {
  estado: 'titulo', vidas: 7, mortes: 0, mundo: null, antigo: null,
  fome: 100, lume: 100, retorno: 0, alvo: 12, dist: 0, distVida: 0,
  ratos: 0, luzes: 0, banner: null, trans: null, timer: 0, hitstop: 0, tremor: 0,
  recorde: lerSalvo('setevidas.recorde', 0), pausado: false, causa: '',
};
J.mundo = new Mundo('nevoa', 1);

// ---------------- Entrada ----------------
const IN = { segurando: false, buffer: 0 };
function apertar() {
  Som.init();
  if (J.estado === 'titulo') { iniciar(); return; }
  if (J.estado === 'fim') { if (J.timer > 1.2) { J.estado = 'titulo'; J.mundo = new Mundo('nevoa', 1); gato.reset(0, 430); } return; }
  if (J.pausado) { J.pausado = false; return; }
  IN.segurando = true; IN.buffer = 0.13;
}
function soltar() { IN.segurando = false; }
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(e.code)) { e.preventDefault(); apertar(); }
  else if (e.code === 'KeyP' || e.code === 'Escape') { if (J.estado === 'vivo' || J.estado === 'fantasma') J.pausado = !J.pausado; }
  else if (e.code === 'KeyM') { Som.init(); Som.alternar(); }
});
addEventListener('keyup', (e) => { if (['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(e.code)) soltar(); });
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); apertar(); });
addEventListener('pointerup', soltar);
addEventListener('pointercancel', soltar);
addEventListener('blur', () => { soltar(); if (J.estado === 'vivo' || J.estado === 'fantasma') J.pausado = true; });

// ---------------- Fluxo ----------------
const vidaAtual = () => 8 - J.vidas; // 1..7

function iniciar() {
  Object.assign(J, { vidas: 7, mortes: 0, dist: 0, ratos: 0, luzes: 0, pausado: false, continuou: false });
  nascer(new Mundo(VIVOS[0], 1), null);
}

function nascer(mundo, origem) {
  J.mundo = mundo; J.estado = 'vivo';
  J.fome = 100; J.distVida = 0;
  gato.reset(0, mundo.lastY);
  gato.inv = 1.4;
  mundo.cam = gato.x - V.VW * 0.3;
  const n = vidaAtual();
  J.banner = { t: 0, dur: 3.6, titulo: J.vidas === 1 ? 'Última vida' : `${ORDINAIS[n - 1]} vida`, sub: n === 1 ? 'Cace ratos para não passar fome. Pule entre os telhados.' : mundo.B.nome };
  Som.ambiente('vivo');
}

function irParaOutroLado(sx, sy) {
  const bk = FANTASMAS[(J.mortes - 1) % 2];
  const m = new Mundo(bk, vidaAtual());
  J.antigo = J.mundo; J.mundo = m;
  J.lume = 100; J.retorno = 0; J.alvo = 9 + vidaAtual() * 2;
  gato.reset(0, m.lastY);
  gato.chao = false; gato.pulos = 1;
  m.cam = gato.x - V.VW * 0.3;
  J.trans = { t: 0, dur: 1.8, cx: sx, cy: sy, cor: '#ffffff', y0: sy, y1: m.lastY };
  J.estado = 'travessia'; J.destino = 'fantasma';
  J.banner = { t: -1.2, dur: 4.6, titulo: 'O outro lado', sub: `Recolha ${J.alvo} luzes para abrir a passagem. Restam ${J.vidas} ${J.vidas === 1 ? 'vida' : 'vidas'}.`, sub2: 'Segure no ar para planar. Pulo duplo liberado.' };
  Som.ambiente('fantasma');
}

function renascer() {
  const p = J.mundo.portal;
  const sx = p.x - J.mundo.cam, sy = p.y;
  const bk = VIVOS[(vidaAtual() - 1) % 2];
  const m = new Mundo(bk, vidaAtual());
  J.antigo = J.mundo;
  nascer(m);
  J.trans = { t: 0, dur: 1.6, cx: sx, cy: sy, cor: '#0c0b0f', y0: gato.y, y1: gato.y };
  J.estado = 'travessia'; J.destino = 'vivo';
  J.banner.t = -1.0;
  Som.passagem(); setTimeout(() => Som.miado(), 900);
}

function morrer(causa) {
  if (J.estado !== 'vivo' || gato.inv > 0 && causa !== 'queda' && causa !== 'fome') return;
  J.vidas--; J.mortes++;
  J.causa = MORTES[causa];
  J.estado = 'morte'; J.timer = 0; J.hitstop = 0.12; J.tremor = 0.35;
  const sx = gato.x, sy = Math.min(gato.y, VH - 20);
  J.mundo.explodir(sx, sy - 24, 26, { tipo: 'tinta', img: gato.tinta, vmin: 30, vmax: 200, rmin: 6, rmax: 14, vida: 1.3, sobe: 40, arrasto: 2.2 });
  J.mundoMorteY = sy - J.mundo.cam * 0;
  Som.morte();
  J.banner = { t: 0, dur: 2.2, titulo: J.causa, sub: J.vidas > 0 ? '' : '' };
}

function apagarLume(motivo) {
  if (J.estado !== 'fantasma') return;
  J.vidas--; J.mortes++;
  J.estado = 'apagar'; J.timer = 0;
  J.mundo.explodir(gato.x, gato.y - 24, 30, { tipo: 'luz', cor: J.mundo.B.luz, vmin: 20, vmax: 160, rmin: 3, rmax: 7, vida: 1.4, sobe: 60 });
  Som.apagar();
  J.banner = { t: 0, dur: 2.4, titulo: 'O lume se apagou', sub: J.vidas > 0 ? `Mais uma vida perdida. Restam ${J.vidas}.` : '' };
}

function fimDeJogo() {
  J.estado = 'fim'; J.timer = 0;
  const m = Math.floor(J.dist / 40);
  J.novoRecorde = m > J.recorde;
  if (J.novoRecorde) { J.recorde = m; salvar('setevidas.recorde', m); }
  J.banner = null;
}

// ---------------- Física ----------------
const HW = 13;
function colidir(m, px, py) {
  gato.chao = false;
  let bateu = null;
  for (const p of m.plats) {
    if (gato.x + HW < p.x || gato.x - HW > p.x + p.w) {
      // parede: o gato vinha da esquerda e o pé está abaixo do topo
      if (p.parede && px + 18 <= p.x + 1 && gato.x + 18 > p.x && gato.y > p.y + 6 && gato.y - 34 < p.y + VH) {
        gato.x = p.x - 18; gato.vx = 0; bateu = p;
      }
      continue;
    }
    if (gato.vy >= 0 && py <= p.y + 2 && gato.y >= p.y) {
      if (!gato.chaoAntes && gato.vy > 300) { gato.sq = Math.min(1, gato.vy / 900); Som.pouso(); m.explodir(gato.x, p.y - 4, 7, { tipo: 'luz', cor: m.B.neblina, vmin: 30, vmax: 90, rmin: 2, rmax: 4, vida: 0.5, sobe: 30 }); }
      gato.y = p.y; gato.vy = 0; gato.chao = true; gato.pulos = 0; gato.coyote = 0.1;
    } else if (p.parede && gato.y > p.y + 6 && px + 18 <= p.x + 1) {
      gato.x = p.x - 18; gato.vx = 0; bateu = p;
    }
  }
  gato.chaoAntes = gato.chao;
  return bateu;
}

function atualizarVivo(dt) {
  const m = J.mundo, n = vidaAtual();
  const alvoV = 290 + (n - 1) * 22 + Math.min(140, J.distVida / 70);
  m.velRef = alvoV;
  gato.vx = Math.min(alvoV, gato.vx + 520 * dt);
  const px = gato.x, py = gato.y;
  gato.x += gato.vx * dt;
  let g = 2200;
  if (IN.segurando && gato.vy < 0 && gato.tPulo < 0.22) g *= 0.5;
  gato.vy = Math.min(gato.vy + g * dt, 1400);
  gato.y += gato.vy * dt;
  gato.tPulo += dt;
  gato.coyote -= dt;
  const bateu = colidir(m, px, py);
  if (bateu && bateu.tipo === 'caixa' && !bateu.tocada) { bateu.tocada = true; J.fome -= 8; Som.tropeco(); J.tremor = 0.12; }
  if (IN.buffer > 0 && (gato.chao || gato.coyote > 0)) {
    gato.vy = -720; gato.chao = false; gato.coyote = 0; gato.tPulo = 0; IN.buffer = 0;
    Som.pulo(false);
    m.explodir(gato.x - 6, gato.y - 2, 4, { tipo: 'p', cor: rgba(m.B.neblina, 0.6), vmin: 20, vmax: 60, rmin: 2, rmax: 3, vida: 0.4 });
  }
  if (gato.chao && Math.random() < dt * 9) m.parts.push({ x: gato.x - 14, y: gato.y - 3, vx: -gato.vx * 0.15, vy: -rand(10, 30), vida: 0.45, max: 0.45, r: rand(2, 3.5), tipo: 'luz', cor: m.B.neblina });
  J.distVida += gato.vx * dt; J.dist += gato.vx * dt;
  J.fome -= (3 + n * 0.25) * dt;

  // itens
  for (const i of m.itens) {
    if (i.pego) continue;
    if (i.tipo === 'rato') {
      const d = i.x - gato.x;
      if (d < 280 && d > -20) i.vx = 140; else if (d >= 280) i.vx = 0;
      i.x = Math.min(i.max, i.x + i.vx * dt);
      if (i.x >= i.max) i.vx = 0;
      if (Math.abs(i.x - (gato.x + 18)) < 22 && Math.abs(i.y - gato.y) < 30) {
        i.pego = true; J.fome = Math.min(100, J.fome + 28); J.ratos++; Som.comer();
        m.explodir(i.x, i.y - 6, 6, { tipo: 'p', cor: '#d9d2c4', vmin: 30, vmax: 90, rmin: 2, rmax: 3, vida: 0.5 });
      }
    } else if (i.tipo === 'peixe') {
      if (Math.abs(i.x - (gato.x + 10)) < 24 && Math.abs(i.y - (gato.y - 22)) < 30) {
        i.pego = true; J.fome = Math.min(100, J.fome + 14); Som.comer();
        m.explodir(i.x, i.y, 6, { tipo: 'p', cor: '#efe6d2', vmin: 30, vmax: 90, rmin: 2, rmax: 3, vida: 0.5 });
      }
    }
  }
  // inimigos
  const gx0 = gato.x - 16, gx1 = gato.x + 24, gy0 = gato.y - 34, gy1 = gato.y - 4;
  for (const e of m.inimigos) {
    let hx0, hx1, hy0, hy1;
    if (e.tipo === 'cao') {
      e.x += e.vx * dt; e.fase += dt * 12;
      if (e.x < e.min) { e.x = e.min; e.vx = Math.abs(e.vx); }
      if (e.x > e.max) { e.x = e.max; e.vx = -Math.abs(e.vx); }
      if (!e.latiu && e.x - gato.x < 420) { e.latiu = true; Som.latido(); }
      hx0 = e.x - 6; hx1 = e.x + 56; hy0 = e.y - 40; hy1 = e.y;
      if (gx1 > hx0 && gx0 < hx1 && gy1 > hy0 && gy0 < hy1) return morrer('cao');
    } else if (e.tipo === 'carro') {
      if (!e.ativo && e.x - gato.x < 1150) { e.ativo = true; Som.buzina(); }
      if (e.ativo) {
        e.x -= 520 * dt; e.roda -= dt * 14;
        if (e.x + 124 < e.plat.x) { e.vy += 1800 * dt; e.y += e.vy * dt; }
      }
      hx0 = e.x + 4; hx1 = e.x + 120; hy0 = e.y - 44; hy1 = e.y;
      if (gx1 > hx0 && gx0 < hx1 && gy1 > hy0 && gy0 < hy1) return morrer('carro');
    }
  }
  if (gato.y > VH + 60) return morrer('queda');
  if (J.fome <= 0) { J.fome = 0; return morrer('fome'); }
}

function atualizarFantasma(dt) {
  const m = J.mundo, n = vidaAtual();
  const alvoV = 245 + n * 10;
  m.velRef = alvoV;
  gato.vx = Math.min(alvoV, gato.vx + 400 * dt);
  const px = gato.x, py = gato.y;
  gato.x += gato.vx * dt;
  gato.vy = Math.min(gato.vy + 1500 * dt, 900);
  gato.planando = false;
  if (IN.segurando && gato.vy > 0 && !gato.chao) { gato.vy = Math.min(gato.vy, 95); gato.planando = true; }
  gato.y += gato.vy * dt;
  gato.coyote -= dt;
  colidir(m, px, py);
  if (IN.buffer > 0) {
    if (gato.chao || gato.coyote > 0) {
      gato.vy = -620; gato.chao = false; gato.coyote = 0; gato.pulos = 1; IN.buffer = 0; Som.pulo(true);
    } else if (gato.pulos < 2) {
      gato.vy = -560; gato.pulos = 2; IN.buffer = 0; Som.puloDuplo();
      m.explodir(gato.x, gato.y - 10, 10, { tipo: 'luz', cor: m.B.luz, vmin: 30, vmax: 110, rmin: 2, rmax: 4, vida: 0.6 });
    }
  }
  if (gato.planando && Math.random() < 0.5) m.parts.push({ x: gato.x - 30, y: gato.y - 20 + rand(-8, 8), vx: -40, vy: rand(-10, 10), vida: 0.7, max: 0.7, r: 2.5, tipo: 'luz', cor: m.B.luz });
  J.dist += gato.vx * dt;
  J.lume -= (4.2 + n * 0.2) * dt;
  gato.inv = Math.max(0, gato.inv);

  const cx = gato.x + 6, cy = gato.y - 24;
  for (const i of m.itens) {
    if (i.pego || i.tipo !== 'luz') continue;
    const iy = i.y + Math.sin(m.t * 2 + i.fase) * 6;
    if (Math.hypot(i.x - cx, iy - cy) < 32) {
      i.pego = true; J.luzes++; J.retorno++; J.lume = Math.min(100, J.lume + 13); Som.luz();
      m.explodir(i.x, iy, 8, { tipo: 'luz', cor: m.B.luz, vmin: 30, vmax: 120, rmin: 2, rmax: 4, vida: 0.6 });
    }
  }
  for (const e of m.inimigos) {
    if (e.tipo !== 'sombra') continue;
    e.fase += dt; e.x += e.vx * dt; e.y = e.y0 + Math.sin(e.fase * 1.6) * e.amp;
    if (gato.inv <= 0 && Math.hypot(e.x - cx, e.y - cy) < 34) {
      J.lume -= 30; gato.inv = 1.2; gato.vy = -380; J.tremor = 0.25; Som.dano();
      m.explodir(cx, cy, 10, { tipo: 'tinta', img: [makeFluff(m.B.sombra, 32, 3, false)], vmin: 40, vmax: 140, rmin: 4, rmax: 8, vida: 0.7 });
    }
  }
  // passagem
  if (J.retorno >= J.alvo && !m.portal) {
    const p = m.platAbaixo(gato.x + 700);
    const px2 = p ? Math.max(p.x + 80, gato.x + 700) : gato.x + 700;
    m.portal = { x: px2, y: (p ? p.y : 380) - 95, r: 54, abre: 0 };
    m.inimigos = m.inimigos.filter((e) => e.x < gato.x);
    J.banner = { t: 0, dur: 2.6, titulo: 'A passagem se abriu', sub: 'Siga em frente.' };
    Som.passagem();
  }
  if (m.portal) {
    m.portal.abre = Math.min(1, m.portal.abre + dt * 1.5);
    if (Math.hypot(m.portal.x - cx, m.portal.y - cy) < m.portal.r) return renascer();
    if (gato.x > m.portal.x + 300) m.portal.x = gato.x + 500; // passou direto: a passagem espera adiante
  }
  if (gato.y > VH + 80) {
    J.lume -= 22; Som.dano();
    const p = m.platAbaixo(gato.x);
    gato.x = p ? Math.max(gato.x, p.x + 30) : gato.x;
    gato.y = (p ? p.y : 380) - 150; gato.vy = 0; gato.pulos = 1; gato.inv = 1;
    J.tremor = 0.2;
  }
  gato.inv -= dt;
  if (J.lume <= 0) { J.lume = 0; apagarLume(); }
}

// ---------------- Loop ----------------
let tAnt = performance.now(), T = 0;
function quadro(agora) {
  let dt = Math.min(1 / 30, (agora - tAnt) / 1000);
  tAnt = agora; T += dt;
  if (J.pausado) dt = 0;
  atualizar(dt);
  desenhar();
  requestAnimationFrame(quadro);
}

function atualizar(dt) {
  const m = J.mundo;
  IN.buffer -= dt;
  if (J.banner) { J.banner.t += dt; if (J.banner.t > J.banner.dur) J.banner = null; }
  J.tremor = Math.max(0, J.tremor - dt);
  if (J.hitstop > 0) { J.hitstop -= dt; return; }
  m.t += dt;
  const F = m.fantasma;

  if (J.estado === 'titulo') {
    m.drift += dt * 40; gato.vx = 0; gato.chao = true;
    gato.animar(dt, m.t, false);
  } else if (J.estado === 'vivo' || J.estado === 'fantasma') {
    if (J.estado === 'vivo') atualizarVivo(dt); else atualizarFantasma(dt);
    gato.inv -= J.estado === 'vivo' ? dt : 0;
    gato.animar(dt, m.t, F);
    if (J.estado === 'vivo' || J.estado === 'fantasma') {
      J.mundo.cam = lerp(J.mundo.cam, gato.x - V.VW * 0.3, Math.min(1, dt * 10));
    }
  } else if (J.estado === 'morte') {
    J.timer += dt;
    if (J.timer > 1.3) { if (J.vidas > 0) irParaOutroLado(gato.x - m.cam, clamp(gato.y - 24, 120, 470)); else fimDeJogo(); }
  } else if (J.estado === 'apagar') {
    J.timer += dt;
    if (J.timer > 1.6) {
      if (J.vidas > 0) {
        const sx = gato.x - m.cam, sy = clamp(gato.y - 24, 120, 470);
        irParaOutroLado(sx, sy);
        J.banner = { t: -1.2, dur: 4, titulo: 'Mais uma travessia', sub: `Recolha ${J.alvo} luzes. Restam ${J.vidas} ${J.vidas === 1 ? 'vida' : 'vidas'}.` };
      } else fimDeJogo();
    }
  } else if (J.estado === 'travessia') {
    const tr = J.trans;
    tr.t += dt;
    const k = easeIO(clamp(tr.t / tr.dur, 0, 1));
    if (J.destino === 'fantasma') { gato.y = lerp(tr.y0, tr.y1 - 40, k); gato.vy = 0; }
    gato.animar(dt, m.t, J.destino === 'fantasma');
    if (J.antigo) J.antigo.atualizarAmb(dt, V.VW);
    if (tr.t >= tr.dur) { J.estado = J.destino; J.trans = null; J.antigo = null; gato.vy = 0; }
  } else if (J.estado === 'fim') {
    J.timer += dt; m.drift += dt * 20;
  }
  m.atualizarAmb(dt, V.VW);
  m.gerarAte(m.cam + V.VW + 700);
  m.limpar(m.cam - 700);
}

// ---------------- Desenho ----------------
function desenharMundo(m, comGato, alphaGato) {
  m.desenharFundo(ctx, V);
  ctx.setTransform(V.S, 0, 0, V.S, 0, V.OY);
  m.desenharAmb(ctx, V, false);
  ctx.translate(-Math.round(m.cam * V.S) / V.S, 0);
  m.desenharPlats(ctx, V);
  m.desenharObjetos(ctx, V);
  if (comGato) {
    const F = m.fantasma;
    const pisca = gato.inv > 0 && J.estado !== 'travessia' && Math.floor(T * 12) % 2 === 0;
    const ouro = !F && window.Recompensa && Recompensa.premium(); // versão completa: aura dourada
    gato.desenhar(ctx, gato.x, gato.y, m.t, { fantasma: F, sentado: J.estado === 'titulo', contorno: m.B.contorno, aura: ouro ? '#ffc451' : m.B.aura, auraA: ouro ? 0.5 : m.B.auraA, alpha: (pisca ? 0.45 : F ? 0.94 : 1) * (alphaGato == null ? 1 : alphaGato) });
  }
  m.desenharParts(ctx, V);
  ctx.setTransform(V.S, 0, 0, V.S, 0, V.OY);
  m.desenharAmb(ctx, V, true);
  m.desenharFrente(ctx, V);
}

function desenhar() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, V.W, V.H);
  const m = J.mundo;
  ctx.save();
  if (J.tremor > 0) ctx.translate(rand(-1, 1) * J.tremor * 22, rand(-1, 1) * J.tremor * 22);

  const gatoVisivel = J.estado !== 'morte' && J.estado !== 'apagar' && J.estado !== 'fim';
  if (J.estado === 'travessia' && J.antigo) {
    desenharMundo(J.antigo, false);
    const tr = J.trans, k = easeIO(clamp(tr.t / tr.dur, 0, 1));
    const maxR = Math.hypot(V.VW, VH) * 1.1;
    const r = k * maxR;
    ctx.save();
    ctx.setTransform(V.S, 0, 0, V.S, 0, V.OY);
    ctx.beginPath(); ctx.arc(tr.cx, tr.cy, Math.max(1, r), 0, TAU); ctx.clip();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    desenharMundo(m, true, clamp(k * 2 - 0.3, 0, 1));
    ctx.restore();
    ctx.setTransform(V.S, 0, 0, V.S, 0, V.OY);
    ctx.strokeStyle = tr.cor; ctx.globalAlpha = 1 - k * 0.6;
    ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(tr.cx, tr.cy, r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tr.cx, tr.cy, r + 18, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    desenharMundo(m, gatoVisivel);
  }
  ctx.restore();

  // grão de papel e vinheta
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!padraoGrao) { grao = grao || makeGrain(); padraoGrao = ctx.createPattern(grao, 'repeat'); }
  ctx.globalAlpha = m.fantasma ? 0.5 : 0.65;
  ctx.fillStyle = padraoGrao; ctx.fillRect(0, 0, V.W, V.H);
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(V.W / 2, V.H / 2, V.H * 0.35, V.W / 2, V.H / 2, Math.hypot(V.W, V.H) * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, m.fantasma && m.B.astro === 'sol' ? 'rgba(80,10,25,0.4)' : 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, V.W, V.H);

  ctx.setTransform(V.S, 0, 0, V.S, 0, V.OY);
  if (J.estado === 'titulo') telaTitulo();
  else if (J.estado === 'fim') telaFim();
  else hud();
  if (J.banner) desenharBanner();
  if (J.pausado) telaPausa();
  if (V.H > V.W * 1.15) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, VH - 40, V.VW, 40);
    texto('Gire o celular para jogar na horizontal', V.VW / 2, VH - 15, 13, '#efe9d6', 'center', 'Karla');
  }
}

function texto(s, x, y, tam, cor, al, fam, peso) {
  ctx.font = `${peso || ''} ${tam}px ${fam === 'Karla' ? '"Karla", sans-serif' : '"Cormorant Garamond", Georgia, serif'}`;
  ctx.textAlign = al || 'left'; ctx.fillStyle = cor; ctx.fillText(s, x, y);
}

function cabecaGato(x, y, cheia, cor) {
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 2); ctx.lineTo(x - 7, y - 13); ctx.lineTo(x - 2, y - 7);
  ctx.lineTo(x + 2, y - 7); ctx.lineTo(x + 7, y - 13); ctx.lineTo(x + 8, y - 2);
  ctx.arc(x, y, 8.2, 0, Math.PI);
  ctx.closePath();
  if (cheia) { ctx.fillStyle = cor; ctx.fill(); }
  else { ctx.strokeStyle = rgba(cor, 0.45); ctx.lineWidth = 1.2; ctx.stroke(); }
}

function barra(x, y, w, v, cor, rot) {
  const B = J.mundo.B;
  texto(rot, x, y - 6, 11, rgba(B.hud, 0.85), 'left', 'Karla', 600);
  ctx.fillStyle = rgba(B.hud, 0.18); ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = cor; ctx.fillRect(x, y, w * clamp(v, 0, 1), 5);
}

function hud() {
  const m = J.mundo, B = m.B;
  const cor = B.hud;
  const corVida = window.Recompensa && Recompensa.premium() ? '#f2c060' : cor;
  for (let i = 0; i < 7; i++) cabecaGato(30 + i * 26, 32, i < J.vidas, corVida);
  if (!m.fantasma) {
    const baixa = J.fome < 25 && Math.floor(T * 4) % 2 === 0;
    barra(22, 70, 190, J.fome / 100, baixa ? '#ff6b4a' : B.janela, 'FOME');
  } else {
    barra(22, 70, 190, J.lume / 100, B.luz === '#fff7e8' ? '#7b1f2c' : B.luz, 'LUME');
    barra(22, 104, 190, J.retorno / J.alvo, B.luz === '#fff7e8' ? '#3d0c16' : '#ffffff', `LUZES  ${Math.min(J.retorno, J.alvo)} / ${J.alvo}`);
  }
  const metros = Math.floor(J.dist / 40);
  texto(`${metros.toLocaleString('pt-BR')} m`, V.VW - 24, 40, 30, cor, 'right', 'serif', 600);
  texto(`recorde ${Math.max(J.recorde, metros).toLocaleString('pt-BR')} m`, V.VW - 24, 60, 12, rgba(cor, 0.7), 'right', 'Karla');
}

// véu de tinta atrás dos textos para ler sobre as pinturas
function veu(cx, cy, rx, ry, claro, a) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(rx / 100, ry / 100);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 100);
  const c = claro ? '255,246,236' : '8,10,12';
  g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.6, `rgba(${c},${a * 0.6})`); g.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 100, 0, TAU); ctx.fill();
  ctx.restore();
}

function desenharBanner() {
  const b = J.banner;
  if (b.t < 0) return;
  const a = Math.min(1, b.t / 0.4, (b.dur - b.t) / 0.6);
  const cor = J.mundo.B.hud;
  ctx.globalAlpha = clamp(a, 0, 1);
  const y = J.estado === 'fim' ? 120 : 175;
  const claro = hex2rgb(cor).reduce((p, v) => p + v, 0) < 380;
  veu(V.VW / 2, y + 10, 380, 85, claro, 0.55);
  texto(b.titulo, V.VW / 2, y, 46, cor, 'center', 'serif', 600);
  if (b.sub) texto(b.sub, V.VW / 2, y + 32, 16, rgba(cor, 0.9), 'center', 'Karla');
  if (b.sub2) texto(b.sub2, V.VW / 2, y + 54, 13, rgba(cor, 0.75), 'center', 'Karla');
  ctx.globalAlpha = 1;
}

function telaTitulo() {
  const m = J.mundo;
  gato.x = m.cam + V.VW * 0.3; gato.y = m.plats[0].y;
  const cor = '#efe9d6';
  veu(V.VW / 2, 190, 430, 170, false, 0.6);
  texto('SETE VIDAS', V.VW / 2, 150, 86, cor, 'center', 'serif', 600);
  texto('Um gato preto, sete vidas e o outro lado entre cada uma.', V.VW / 2, 188, 18, rgba(cor, 0.9), 'center', 'serif', 'italic 500');
  for (let i = 0; i < 7; i++) cabecaGato(V.VW / 2 - 78 + i * 26, 228, true, cor);
  const a = 0.55 + Math.sin(T * 3) * 0.35;
  ctx.globalAlpha = a;
  texto(matchMedia('(pointer: coarse)').matches ? 'Toque para começar' : 'Pressione espaço para começar', V.VW / 2, 300, 20, cor, 'center', 'Karla', 600);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(6,8,6,0.65)'; ctx.fillRect(0, VH - 46, V.VW, 46);
  texto('Pular: espaço, W, seta para cima ou toque.  Segure para ir mais alto.  P pausa.  M som.', V.VW / 2, VH - 24, 12, rgba(cor, 0.7), 'center', 'Karla');
  if (J.recorde > 0) texto(`Recorde: ${J.recorde.toLocaleString('pt-BR')} m`, V.VW / 2, 330, 13, rgba(cor, 0.7), 'center', 'Karla');
}

function telaFim() {
  const a = clamp(J.timer / 1.2, 0, 1);
  ctx.fillStyle = `rgba(8,8,10,${0.8 * a})`;
  ctx.fillRect(0, -V.OY / V.S, V.VW, V.H / V.S);
  ctx.globalAlpha = a;
  const cor = '#efe9d6';
  texto('As sete vidas acabaram', V.VW / 2, 150, 50, cor, 'center', 'serif', 600);
  for (let i = 0; i < 7; i++) cabecaGato(V.VW / 2 - 78 + i * 26, 190, false, cor);
  const metros = Math.floor(J.dist / 40);
  texto(`${metros.toLocaleString('pt-BR')} metros percorridos`, V.VW / 2, 250, 24, cor, 'center', 'serif', 500);
  texto(`${J.ratos} ${J.ratos === 1 ? 'rato caçado' : 'ratos caçados'}  ·  ${J.luzes} ${J.luzes === 1 ? 'luz recolhida' : 'luzes recolhidas'}`, V.VW / 2, 280, 15, rgba(cor, 0.85), 'center', 'Karla');
  if (J.novoRecorde) texto('Novo recorde', V.VW / 2, 310, 15, '#ffb347', 'center', 'Karla', 600);
  else texto(`Recorde: ${J.recorde.toLocaleString('pt-BR')} m`, V.VW / 2, 310, 14, rgba(cor, 0.7), 'center', 'Karla');
  if (J.timer > 1.2) {
    ctx.globalAlpha = 0.55 + Math.sin(T * 3) * 0.35;
    texto('Pressione espaço ou toque na tela para recomeçar do início', V.VW / 2, 350, 17, cor, 'center', 'Karla', 600);
  }
  ctx.globalAlpha = 1;
}

function telaPausa() {
  ctx.fillStyle = 'rgba(5,6,5,0.55)';
  ctx.fillRect(0, -V.OY / V.S, V.VW, V.H / V.S);
  texto('Pausa', V.VW / 2, 250, 54, '#efe9d6', 'center', 'serif', 600);
  texto('Pressione P ou toque para continuar', V.VW / 2, 285, 15, 'rgba(239,233,214,0.85)', 'center', 'Karla');
}

// estado de teste exposto para depuração no console
window.__setevidas = { J, gato, IN };
const _fontes = document.fonts ? Promise.race([Promise.all(['600 40px "Cormorant Garamond"', '500 20px "Cormorant Garamond"', 'italic 500 20px "Cormorant Garamond"', '400 14px "Karla"', '600 14px "Karla"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
_fontes.catch(() => {}).then(() => requestAnimationFrame(quadro));
