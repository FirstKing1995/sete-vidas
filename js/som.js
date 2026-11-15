'use strict';
// Som procedural (Web Audio): ambiente por mundo e efeitos
const Som = {
  ctx: null, mudo: lerSalvo('setevidas.mudo', false), master: null, eco: null, ruidoBuf: null, amb: null,

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain();
    this.master.gain.value = this.mudo ? 0 : 0.7;
    this.master.connect(c.destination);
    // eco simples
    const d = c.createDelay(1); d.delayTime.value = 0.31;
    const fb = c.createGain(); fb.gain.value = 0.38;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const wet = c.createGain(); wet.gain.value = 0.35;
    d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(this.master);
    this.eco = d;
    const len = c.sampleRate * 2;
    this.ruidoBuf = c.createBuffer(1, len, c.sampleRate);
    const ch = this.ruidoBuf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
  },

  alternar() {
    this.mudo = !this.mudo;
    salvar('setevidas.mudo', this.mudo);
    if (this.master) this.master.gain.setTargetAtTime(this.mudo ? 0 : 0.7, this.ctx.currentTime, 0.05);
  },

  tom(f, dur, tipo, vol, f2, eco, atraso) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (atraso || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    if (eco) g.connect(this.eco);
    o.start(t); o.stop(t + dur + 0.05);
  },

  ruido(dur, vol, freq, tipo, freq2) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.ruidoBuf;
    const f = c.createBiquadFilter(); f.type = tipo || 'bandpass'; f.frequency.setValueAtTime(freq || 1000, t);
    if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  },

  pulo(fantasma) {
    if (fantasma) this.tom(520, 0.25, 'sine', 0.08, 880, true);
    else this.ruido(0.12, 0.12, 900, 'bandpass', 2200);
  },
  puloDuplo() { this.tom(660, 0.3, 'triangle', 0.07, 1320, true); },
  pouso() { this.ruido(0.07, 0.06, 400, 'lowpass'); },
  comer() { this.tom(740, 0.08, 'square', 0.05, 990); this.tom(990, 0.12, 'square', 0.04, 1320, false, 0.07); },
  luz() {
    const notas = [880, 1046.5, 1174.7, 1318.5, 1568];
    const n = notas[(Math.random() * notas.length) | 0];
    this.tom(n, 0.9, 'sine', 0.09, null, true);
    this.tom(n * 2, 0.4, 'sine', 0.03, null, true);
  },
  tropeco() { this.ruido(0.18, 0.18, 300, 'lowpass'); this.tom(180, 0.15, 'triangle', 0.08, 90); },
  latido() { this.tom(320, 0.09, 'sawtooth', 0.05, 180); this.tom(300, 0.1, 'sawtooth', 0.05, 160, false, 0.14); },
  buzina() { this.tom(392, 0.35, 'square', 0.04); this.tom(466, 0.35, 'square', 0.03); },
  dano() { this.tom(200, 0.4, 'sawtooth', 0.06, 70, true); this.ruido(0.3, 0.1, 500, 'lowpass', 120); },
  morte() {
    this.ruido(0.6, 0.25, 600, 'lowpass', 80);
    this.tom(130, 1.2, 'sine', 0.18, 50);
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => this.tom(f, 1.6, 'sine', 0.05, null, true, 0.5 + i * 0.12));
  },
  apagar() { [784, 659.3, 523.3, 392].forEach((f, i) => this.tom(f, 0.9, 'triangle', 0.06, null, true, i * 0.15)); },
  passagem() { [392, 493.9, 587.3, 784].forEach((f, i) => this.tom(f, 2.2, 'sine', 0.06, null, true, i * 0.09)); },
  miado() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(520, t);
    o.frequency.linearRampToValueAtTime(760, t + 0.18);
    o.frequency.linearRampToValueAtTime(430, t + 0.62);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 6;
    f.frequency.setValueAtTime(900, t);
    f.frequency.linearRampToValueAtTime(1800, t + 0.2);
    f.frequency.linearRampToValueAtTime(1000, t + 0.6);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.66);
    o.connect(f); f.connect(g); g.connect(this.master); g.connect(this.eco);
    o.start(t); o.stop(t + 0.7);
  },

  // ambiente contínuo: 'vivo' (vento e chuva fina + bordão grave) ou 'fantasma' (acordes etéreos)
  ambiente(modo) {
    if (!this.ctx || (this.amb && this.amb.modo === modo)) return;
    const c = this.ctx, t = c.currentTime;
    if (this.amb) {
      const velho = this.amb;
      velho.g.gain.setTargetAtTime(0.0001, t, 0.6);
      setTimeout(() => velho.nos.forEach((n) => { try { n.stop(); } catch (e) {} }), 3000);
    }
    const g = c.createGain(); g.gain.value = 0.0001; g.connect(this.master);
    const nos = [];
    if (modo === 'vivo') {
      const s = c.createBufferSource(); s.buffer = this.ruidoBuf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
      const gn = c.createGain(); gn.gain.value = 0.16;
      s.connect(f); f.connect(gn); gn.connect(g); s.start(); nos.push(s);
      [55, 82.4, 110].forEach((fr, i) => {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
        const go = c.createGain(); go.gain.value = 0.05 / (i + 1);
        const lfo = c.createOscillator(); lfo.frequency.value = 0.07 + i * 0.05;
        const lg = c.createGain(); lg.gain.value = 0.02 / (i + 1);
        lfo.connect(lg); lg.connect(go.gain);
        o.connect(go); go.connect(g); o.start(); lfo.start(); nos.push(o, lfo);
      });
    } else {
      [220, 277.2, 329.6, 415.3, 493.9].forEach((fr, i) => {
        const o = c.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = fr;
        o.detune.value = (Math.random() - 0.5) * 12;
        const go = c.createGain(); go.gain.value = 0.018;
        const lfo = c.createOscillator(); lfo.frequency.value = 0.05 + i * 0.037;
        const lg = c.createGain(); lg.gain.value = 0.016;
        lfo.connect(lg); lg.connect(go.gain);
        o.connect(go); go.connect(g); go.connect(this.eco); o.start(); lfo.start(); nos.push(o, lfo);
      });
    }
    g.gain.setTargetAtTime(1, t + 0.2, 1.2);
    this.amb = { modo, g, nos };
  },
};
