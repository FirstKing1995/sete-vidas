'use strict';
// Sete Vidas: anúncio com prêmio (mais uma vida no fim) e versão completa do Brasa.
// Grátis: no fim do jogo, assistir um anúncio dá a oitava vida e o gato segue de onde parou (1 vez por partida, 3 por dia).
// Completo: a oitava vida sai sem anúncio, o gato ganha a aura dourada e as vidas do topo ficam douradas.
(function () {
  const COMPLETO = 'sete-vidas-completo', PRECO = 'R$ 9,99';
  Recompensa.iniciar({ jogo: 'setevidas', nome: 'Sete Vidas', completo: COMPLETO, preco: PRECO });

  const st = document.createElement('style');
  st.textContent =
    '.sv-ui{position:fixed;z-index:10;font:600 14px Karla,sans-serif;color:#efe9d6}' +
    '.sv-selo{top:max(14px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));padding:8px 14px;border-radius:999px;border:1px solid rgba(239,233,214,.45);background:rgba(8,10,8,.55);text-decoration:none;letter-spacing:.04em}' +
    '.sv-selo.tem{border-color:#f2c060;color:#f7d68a;background:rgba(40,28,6,.7)}' +
    '.sv-mais{left:50%;bottom:max(9%,calc(env(safe-area-inset-bottom) + 20px));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}' +
    '.sv-mais button{font:600 17px Karla,sans-serif;padding:12px 22px;border-radius:999px;border:1px solid #f2c060;background:#f2c060;color:#1b1406;cursor:pointer}' +
    '.sv-mais small{font-weight:400;font-size:12px;opacity:.75}' +
    '.sv-ui[hidden]{display:none}';
  document.head.appendChild(st);

  const selo = document.createElement('a');
  selo.className = 'sv-ui sv-selo'; selo.target = '_blank'; selo.rel = 'noopener';
  const mais = document.createElement('div');
  mais.className = 'sv-ui sv-mais';
  mais.innerHTML = '<button type="button"></button><small></small>';
  document.body.append(selo, mais);
  const btMais = mais.querySelector('button'), dica = mais.querySelector('small');
  ['pointerdown', 'pointerup'].forEach((ev) => { selo.addEventListener(ev, (e) => e.stopPropagation()); mais.addEventListener(ev, (e) => e.stopPropagation()); });

  function pintarSelo() {
    const tem = Recompensa.premium();
    selo.classList.toggle('tem', tem);
    selo.textContent = tem ? 'Versão completa' : 'Versão completa: sem anúncios';
    if (tem) selo.removeAttribute('href'); else selo.href = Recompensa.lojaCompleto();
  }
  Recompensa.aoMudar(pintarSelo); pintarSelo();

  // a oitava vida: o gato atravessa para o outro lado com uma vida e segue a mesma partida
  function continuar() {
    J.continuou = true; J.vidas = 1; J.novoRecorde = false; J.mortes = Math.max(1, J.mortes);
    mais.hidden = true;
    irParaOutroLado(V.VW / 2, 300);
  }
  btMais.onclick = function () {
    if (J.estado !== 'fim' || J.continuou) return;
    if (Recompensa.premium()) { continuar(); return; }
    btMais.disabled = true;
    Recompensa.assistir({ id: 'vida', limite: 3, titulo: 'Mais uma vida', botao: 'Continuar com mais uma vida' })
      .then((ok) => { btMais.disabled = false; if (ok && J.estado === 'fim') continuar(); });
  };

  // mostra o selo só nas telas paradas e o botão de mais uma vida só no fim
  let antes = '';
  function vigiar() {
    const e = J.estado, parado = e === 'titulo' || e === 'fim';
    selo.hidden = !parado;
    const prem = Recompensa.premium(), resta = Recompensa.resta('vida', 3);
    const pode = e === 'fim' && J.timer > 1.2 && !J.continuou && (prem || resta > 0);
    if (pode && antes !== 'pode') {
      btMais.textContent = prem ? 'Continuar com a oitava vida' : 'Assistir anúncio e ganhar mais uma vida';
      dica.textContent = prem ? 'Versão completa: sem anúncio' : 'Continue de onde parou. ' + resta + (resta === 1 ? ' vez' : ' vezes') + ' hoje.';
    }
    mais.hidden = !pode;
    antes = pode ? 'pode' : '';
    requestAnimationFrame(vigiar);
  }
  vigiar();
})();

// enquanto o anúncio cobre a tela, as teclas não chegam ao jogo (espaço não recomeça a partida)
document.addEventListener('keydown', (e) => { if (document.querySelector('.rc-veu')) e.stopPropagation(); }, true);
