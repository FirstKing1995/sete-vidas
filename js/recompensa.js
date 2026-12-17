/* Brasa · anúncio com prêmio e versão completa, igual para todos os jogos grátis.
   Cada jogo leva uma CÓPIA deste arquivo (assim funciona sem internet). A original fica em
   brasa-plataforma/brasa/site/assets/js/recompensa.js; ao mudar aqui, copiar de novo para os jogos.

   Uso no jogo:
     Recompensa.iniciar({ jogo: 'first', nome: 'FIRST', completo: 'first-completo' });
     Recompensa.premium()                       -> true se a pessoa tem a versão completa na biblioteca do Brasa
     Recompensa.resta('volta', 3)               -> quantas vezes ainda pode hoje (premium: Infinity)
     Recompensa.assistir({ id: 'volta', limite: 3, titulo: 'Voltar mais uma vez', premio: 'Você volta na fogueira' })
       .then((ok) => { if (ok) darPremio(); });
     Recompensa.botaoCompleto(el)               -> põe no elemento um botão "Versão completa" (some se já tem)

   Quem mostra o anúncio:
     1) Google H5 Games Ads (adBreak tipo 'reward'), quando ADSENSE abaixo estiver preenchido e aprovado;
     2) se o Google não tiver anúncio para mostrar (ou ainda não estiver ligado): anúncio da casa,
        15 segundos mostrando outro jogo do Brasa ou a versão completa. O prêmio vem igual.
   Quem tem a versão completa não vê anúncio nenhum: o prêmio sai na hora. */
(function () {
  'use strict';
  // ---- preencher quando o AdSense aprovar o H5 Games Ads para obrasa.com.br ----
  var ADSENSE = '';            // ex.: 'ca-pub-0000000000000000'
  var ADSENSE_TESTE = true;    // true enquanto testa (data-adbreak-test="on"); false ao valer
  var API = 'https://script.google.com/macros/s/AKfycbwYKNFZ3p5aLAUWiOKdCXCmlkWLGzMvPu9st4gQgpfCldQqgx425UWtisZflOouFajLXg/exec';
  var LOJA = 'https://jogos.obrasa.com.br/';
  var IMG = 'https://jogos.obrasa.com.br/assets/img/jogos/';
  var CASA_SEG = 15, DIA = 864e5;
  // outros jogos do Brasa para o anúncio da casa (slug da imagem, nome, frase, endereço)
  var VITRINE = [
    ['gods', 'Gods', 'Você é Deus de um povo inteiro, da fogueira às cidades.', 'https://gods.obrasa.com.br/'],
    ['sina', 'FIRST', 'O primeiro homem, uma floresta que morde e uma vila para levantar.', 'https://first.obrasa.com.br/'],
    ['carteado', 'Carteado', 'Mãos de pôquer, curingas e pontos que explodem.', 'https://carteado.obrasa.com.br/'],
    ['ultima-conexao', 'Última Conexão', 'O celular de uma morta e seis suspeitos.', 'https://ultimaconexao.obrasa.com.br/'],
    ['aura', 'Aura', 'Tabuleiro de luz e território.', 'https://aura.obrasa.com.br/'],
    ['ouroboros', 'Protocolo Ouroboros', 'A cobrinha que atira a própria cauda.', 'https://ouroboros.obrasa.com.br/'],
    ['subsolo', 'Subsolo', 'Cave fundo, junte gemas e suba no ranking.', 'https://subsolo.obrasa.com.br/'],
    ['entre-nos', 'Entre Nós', 'Cartas de perguntas para jogar online com quem você gosta.', 'https://entrenos.obrasa.com.br/'],
    ['cozinha-selvagem', 'Cozinha Selvagem', 'Uma cozinha maluca para até 10 amigos.', 'https://cozinha.obrasa.com.br/'],
    ['fortuna', 'Fortuna', 'Role os dados, construa sua cidade e complete o álbum.', 'https://fortuna.obrasa.com.br/']
  ];

  var cfg = { jogo: 'jogo', nome: 'Este jogo', completo: '', preco: '' };
  var tem = false, abrindo = null;
  function ler(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function gravar(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* sem espaço */ } }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- versão completa: confere na biblioteca do Brasa sem travar o jogo ----------
  function conferir() {
    if (!cfg.completo) return;
    var CH = 'brasa_passe_' + cfg.completo, OK = CH + '_ok';
    var m = /[#&]brasa=([^&]+)/.exec(location.hash);
    if (m) {
      var novo = decodeURIComponent(m[1]);
      if (novo !== ler(CH)) gravar(OK, '');
      gravar(CH, novo);
      var resto = location.hash.replace(/[#&]brasa=[^&]+/, '').replace(/^&/, '#');
      try { history.replaceState(null, '', location.pathname + location.search + (resto && resto !== '#' ? resto : '')); } catch (e) { /* nada */ }
    }
    var passe = ler(CH), visto = Number(ler(OK)) || 0;
    if (!passe) { tem = false; return; }
    tem = Date.now() - visto < 7 * DIA; // sem internet, vale por 7 dias desde a última conferida
    if (Date.now() - visto < DIA) return;
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'gameAccess', product: cfg.completo, pass: passe }), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var d = res && res.ok ? res.data : null;
        if (d && d.access) { gravar(OK, String(Date.now())); tem = true; }
        else if (d) { gravar(CH, ''); gravar(OK, ''); tem = false; }
        avisar();
      }, function () { /* sem internet: fica como estava */ });
  }
  var ouvintes = [];
  function avisar() { ouvintes.forEach(function (f) { try { f(tem); } catch (e) { /* nada */ } }); }

  // ---------- Google H5 Games Ads ----------
  var google = false;
  function ligarGoogle() {
    if (!ADSENSE || google) return;
    var s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADSENSE;
    s.setAttribute('data-ad-client', ADSENSE);
    s.setAttribute('data-ad-frequency-hint', '30s');
    if (ADSENSE_TESTE) s.setAttribute('data-adbreak-test', 'on');
    document.head.appendChild(s);
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
    google = true;
  }
  function viaGoogle(id) {
    return new Promise(function (fim) {
      if (!google || typeof window.adBreak !== 'function') return fim('sem');
      var viu = false, mostrou = false, pronto = false;
      var corte = setTimeout(function () { if (!pronto) { pronto = true; fim('sem'); } }, 4000);
      window.adBreak({
        type: 'reward', name: id,
        beforeAd: function () { pausar(true); },
        afterAd: function () { pausar(false); },
        beforeReward: function (mostra) { clearTimeout(corte); mostrou = true; mostra(); },
        adViewed: function () { viu = true; },
        adDismissed: function () { viu = false; },
        adBreakDone: function () { clearTimeout(corte); if (pronto) return; pronto = true; fim(mostrou ? (viu ? 'ok' : 'cancelou') : 'sem'); }
      });
    });
  }
  // o jogo pode pedir para ser avisado quando o anúncio cobre a tela (para calar o som)
  var aoPausar = null;
  function pausar(sim) { if (aoPausar) try { aoPausar(sim); } catch (e) { /* nada */ } }

  // ---------- anúncio da casa ----------
  function estilo() {
    if (document.getElementById('rc-estilo')) return;
    var st = document.createElement('style'); st.id = 'rc-estilo';
    st.textContent =
      '.rc-veu{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:16px;background:rgba(8,5,3,.94);color:#f0e6d2;font:15px/1.45 system-ui,sans-serif;text-align:center}' +
      '.rc-caixa{width:min(440px,100%);max-height:100%;overflow:auto;display:flex;flex-direction:column;gap:12px;align-items:stretch}' +
      '.rc-topo{display:flex;justify-content:space-between;align-items:center;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#bba98c}' +
      '.rc-img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:6px;background:#1c140c}' +
      '.rc-caixa h2{margin:0;font-size:1.35rem;color:#f4c55a}.rc-caixa p{margin:0;color:#d8cbb4}' +
      '.rc-b{display:block;padding:12px 16px;border-radius:5px;font:700 15px system-ui,sans-serif;text-decoration:none;cursor:pointer;border:1px solid rgba(226,167,46,.5);background:none;color:#f4c55a}' +
      '.rc-b.cheio{background:#e2a72e;border-color:#e2a72e;color:#1a1206}.rc-b[disabled]{opacity:.45;cursor:default}' +
      '.rc-barra{height:4px;background:rgba(255,255,255,.12);border-radius:2px;overflow:hidden}.rc-barra i{display:block;height:100%;width:0;background:#e2a72e}' +
      '.rc-lado{display:flex;gap:8px}.rc-lado .rc-b{flex:1}';
    document.head.appendChild(st);
  }
  function viaCasa(o) {
    return new Promise(function (fim) {
      estilo(); pausar(true);
      var outros = VITRINE.filter(function (v) { return v[1] !== cfg.nome; });
      var mostraCompleto = cfg.completo && Math.random() < 0.4;
      var v = outros[Math.floor(Math.random() * outros.length)];
      var veu = document.createElement('div'); veu.className = 'rc-veu'; veu.setAttribute('role', 'dialog'); veu.setAttribute('aria-modal', 'true');
      var corpo = mostraCompleto
        ? '<h2>' + esc(cfg.nome) + ' completo</h2><p>Sem anúncios, com os prêmios na hora e bônus que só a versão completa tem' + (cfg.preco ? ', por ' + esc(cfg.preco) : '') + '.</p>' +
          '<a class="rc-b" target="_blank" rel="noopener" href="' + esc(lojaCompleto()) + '">Ver a versão completa</a>'
        : '<img class="rc-img" alt="" src="' + esc(IMG + v[0] + '/banner.webp') + '" onerror="this.remove()"><h2>' + esc(v[1]) + '</h2><p>' + esc(v[2]) + ' Grátis, no navegador.</p>' +
          '<a class="rc-b" target="_blank" rel="noopener" href="' + esc(v[3]) + '">Abrir ' + esc(v[1]) + ' em outra aba</a>';
      veu.innerHTML = '<div class="rc-caixa"><div class="rc-topo"><span>Anúncio do Brasa</span><span class="rc-t">' + CASA_SEG + ' s</span></div>' + corpo +
        '<div class="rc-barra"><i></i></div><div class="rc-lado"><button class="rc-b" data-x>Desistir</button><button class="rc-b cheio" data-ok disabled>' + esc(o.botao || 'Pegar o prêmio') + '</button></div></div>';
      document.body.appendChild(veu);
      var t0 = Date.now(), ok = veu.querySelector('[data-ok]'), seg = veu.querySelector('.rc-t'), barra = veu.querySelector('.rc-barra i');
      var tic = setInterval(function () {
        var p = Math.min(1, (Date.now() - t0) / (CASA_SEG * 1000));
        barra.style.width = (p * 100) + '%'; seg.textContent = Math.ceil(CASA_SEG * (1 - p)) + ' s';
        if (p >= 1) { clearInterval(tic); ok.disabled = false; seg.textContent = 'pronto'; ok.focus(); }
      }, 200);
      function fecha(r) { clearInterval(tic); veu.remove(); pausar(false); fim(r); }
      ok.onclick = function () { if (!ok.disabled) fecha('ok'); };
      veu.querySelector('[data-x]').onclick = function () { fecha('cancelou'); };
    });
  }
  function lojaCompleto() { return LOJA + '#/jogo/' + encodeURIComponent(cfg.completo); }

  // ---------- contagem por dia ----------
  function conta() { var c = {}; try { c = JSON.parse(ler('brasa_rc_' + cfg.jogo)) || {}; } catch (e) { c = {}; } if (c.dia !== hoje()) c = { dia: hoje() }; return c; }

  window.Recompensa = {
    iniciar: function (o) { for (var k in o) cfg[k] = o[k]; if (o.pausar) aoPausar = o.pausar; conferir(); ligarGoogle(); return this; },
    premium: function () { return tem; },
    aoMudar: function (f) { ouvintes.push(f); },
    resta: function (id, limite) { if (tem || !limite) return Infinity; return Math.max(0, limite - (conta()[id] || 0)); },
    // devolve uma promessa: true = deu o prêmio, false = desistiu ou acabou o limite do dia
    assistir: function (o) {
      o = o || {}; var id = o.id || 'premio';
      if (tem) return Promise.resolve(true);
      if (this.resta(id, o.limite) <= 0) return Promise.resolve(false);
      if (abrindo) return abrindo;
      abrindo = viaGoogle(id).then(function (r) { return r === 'sem' ? viaCasa(o) : r; }).then(function (r) {
        abrindo = null;
        if (r !== 'ok') return false;
        var c = conta(); c[id] = (c[id] || 0) + 1; gravar('brasa_rc_' + cfg.jogo, JSON.stringify(c));
        return true;
      }, function () { abrindo = null; return false; });
      return abrindo;
    },
    lojaCompleto: lojaCompleto,
    botaoCompleto: function (onde, texto) {
      if (!cfg.completo || !onde) return null;
      var a = document.createElement('a'); a.className = 'rc-completo'; a.target = '_blank'; a.rel = 'noopener'; a.href = lojaCompleto();
      a.textContent = texto || ('Versão completa: sem anúncios e com bônus');
      a.hidden = tem; ouvintes.push(function (t) { a.hidden = t; });
      onde.appendChild(a); return a;
    }
  };
})();
