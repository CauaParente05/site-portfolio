import { estaReduzido } from './animacoes-ambiente.js';

/**
 * Move continuamente as faixas de tecnologias `.faixa` reagindo à velocidade
 * e direção da rolagem, pausando no hover e no modo reduzido.
 *
 * @returns {void}
 */
export function iniciarFaixasVivas() {
  const faixa = document.querySelector('.faixa');
  if (!faixa) return;

  const trilhos = [...faixa.querySelectorAll('.faixa-trilho')];
  faixa.classList.add('viva');
  const posicoes = trilhos.map(() => 0);
  let larguras = [];
  let visivel = false;
  let quadroPendente = null;
  let ultimoY = window.scrollY;
  let ultimoT = performance.now();
  let impulso = 0;
  let sentido = 1;
  let fator = 1;
  let fatorAlvo = 1;

  const medir = () => {
    larguras = trilhos.map((trilho) => trilho.scrollWidth / 2);
  };
  medir();
  document.fonts?.ready.then(medir);
  window.addEventListener('resize', medir);
  faixa.addEventListener('pointerenter', () => {
    fatorAlvo = 0;
  });
  faixa.addEventListener('pointerleave', () => {
    fatorAlvo = 1;
  });

  function quadro(agora) {
    const dt = Math.min(64, agora - ultimoT) / 1000;
    ultimoT = agora;
    const dy = window.scrollY - ultimoY;
    ultimoY = window.scrollY;
    if (dy) sentido = dy > 0 ? 1 : -1;

    impulso += (Math.min(Math.abs(dy) / Math.max(dt, 0.001), 3000) * 0.35 - impulso) * 0.08;
    fator += (fatorAlvo - fator) * 0.08;

    trilhos.forEach((trilho, indice) => {
      const base = indice === 0 ? 40 : 28;
      const direcao = (trilho.classList.contains('reverso') ? -1 : 1) * sentido;
      posicoes[indice] -= (base + impulso) * fator * direcao * dt;
      const largura = larguras[indice] || 1;
      posicoes[indice] = ((posicoes[indice] % largura) - largura) % largura;
      trilho.style.transform = `translate3d(${posicoes[indice]}px, 0, 0)`;
    });
    quadroPendente = requestAnimationFrame(quadro);
  }

  function sincronizar() {
    if (!visivel || document.hidden || estaReduzido()) {
      cancelAnimationFrame(quadroPendente);
      quadroPendente = null;
      if (estaReduzido()) trilhos.forEach((trilho) => { trilho.style.transform = ''; });
      return;
    }
    if (quadroPendente !== null) return;
    // No modo estático a segunda cópia fica oculta e muda a largura do trilho.
    medir();
    ultimoT = performance.now();
    ultimoY = window.scrollY;
    quadroPendente = requestAnimationFrame(quadro);
  }

  new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
    sincronizar();
  }).observe(faixa);
  document.addEventListener('visibilitychange', sincronizar);
  document.addEventListener('mudancamovimento', sincronizar);
}
