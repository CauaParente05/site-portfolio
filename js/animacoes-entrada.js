/**
 * Animações de entrada e rolagem: títulos palavra por palavra, rótulos
 * decodificados, digitação no hero e ficha `whoami`, faixas de tecnologias,
 * contadores numéricos e revelação das capas em destaque.
 */

import { estaReduzido } from './animacoes-ambiente.js';

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

function dividirEmPalavras(titulo) {
  const textoCompleto = titulo.textContent.replace(/\s+/g, ' ').trim();
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  let indice = 0;

  function criarPalavra(conteudo) {
    const caixa = document.createElement('span');
    caixa.className = 'palavra';
    const interno = document.createElement('span');
    interno.style.setProperty('--atraso', `${Math.round(75 * Math.pow(indice, 0.8))}ms`);
    indice += 1;
    interno.append(conteudo);
    caixa.append(interno);
    return caixa;
  }

  function percorrer(no, embrulhar) {
    no.childNodes.forEach((filho) => {
      if (filho.nodeType === Node.TEXT_NODE) {
        filho.textContent.split(/(\s+)/).forEach((parte) => {
          if (!parte) return;
          if (/^\s+$/.test(parte)) {
            visual.append(' ');
            return;
          }
          visual.append(criarPalavra(embrulhar(document.createTextNode(parte))));
        });
      } else if (filho.nodeType === Node.ELEMENT_NODE) {
        percorrer(filho, (noInterno) => {
          const copia = document.createElement(filho.tagName);
          if (filho.className) copia.className = filho.className;
          copia.append(noInterno);
          return embrulhar(copia);
        });
      }
    });
  }

  percorrer(titulo, (no) => no);

  // Leitores de tela recebem a frase completa, sem os spans decorativos por palavra.
  const leitor = Object.assign(document.createElement('span'), {
    className: 'sr-only',
    textContent: textoCompleto,
  });
  titulo.replaceChildren(leitor, visual);
  titulo.classList.add('dividido');
}

/**
 * Divide os títulos principais em palavras e anima sua entrada ao entrar na viewport.
 *
 * @returns {void}
 */
export function iniciarTitulosAnimados() {
  const titulos = document.querySelectorAll('.titulo-secao, .pagina-topo h1, .contato-titulo, .erro h1');
  if (!titulos.length) return;

  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add('em-cena');
        observador.unobserve(entrada.target);
      });
    },
    { threshold: 0.25 },
  );

  titulos.forEach((titulo) => {
    dividirEmPalavras(titulo);
    observador.observe(titulo);
  });
}

/**
 * Aplica o efeito de decodificação de caracteres nos rótulos de seção e migalhas.
 *
 * @returns {void}
 */
export function iniciarRotulosDecodificados() {
  const simbolos = '!<>-_\\/[]{}=+*^?#01';
  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        observador.unobserve(entrada.target);
        if (estaReduzido()) return;

        const { visual, final } = entrada.target.decodificar;
        let quadro = 0;
        const total = 18;
        const passo = () => {
          quadro += 1;
          visual.textContent = final
            .split('')
            .map((ch, idx) =>
              ch === ' ' || idx < (quadro / total) * final.length
                ? ch
                : simbolos[Math.floor(Math.random() * simbolos.length)],
            )
            .join('');
          if (quadro < total) setTimeout(passo, 32);
          else visual.textContent = final;
        };
        passo();
      });
    },
    { threshold: 1 },
  );

  document.querySelectorAll('.rotulo, .migalhas > p').forEach((elemento) => {
    const no = [...elemento.childNodes]
      .reverse()
      .find((item) => item.nodeType === Node.TEXT_NODE && item.textContent.trim());
    if (!no) return;

    const final = no.textContent.trim();
    const leitor = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: final });
    const visual = Object.assign(document.createElement('span'), { textContent: final });
    visual.setAttribute('aria-hidden', 'true');
    no.replaceWith(leitor, visual);
    elemento.decodificar = { visual, final };
    observador.observe(elemento);
  });
}

/**
 * Alterna as frases digitadas no metadado do hero (`#digitado`).
 *
 * @returns {void}
 */
export function iniciarFrasesDigitadas() {
  const digitado = document.getElementById('digitado');
  if (!digitado?.dataset.frases) return;

  let frases;
  try {
    frases = JSON.parse(digitado.dataset.frases);
  } catch {
    // Atributo data-frases malformado mantém o texto estático inicial.
    return;
  }
  if (!Array.isArray(frases) || frases.length === 0) return;

  let indice = 0;
  let letra = frases[0].length;
  let apagando = true;
  let temporizador = null;

  const cancelar = () => {
    if (temporizador !== null) {
      clearTimeout(temporizador);
      temporizador = null;
    }
  };

  const passo = () => {
    if (estaReduzido()) {
      cancelar();
      indice = 0;
      letra = frases[0].length;
      apagando = true;
      digitado.textContent = frases[0];
      return;
    }
    const frase = frases[indice];
    letra += apagando ? -1 : 1;
    digitado.textContent = frase.slice(0, letra);
    let intervalo = apagando ? 30 : 65;
    if (!apagando && letra === frase.length) {
      apagando = true;
      intervalo = 2200;
    } else if (apagando && letra === 0) {
      apagando = false;
      indice = (indice + 1) % frases.length;
      intervalo = 350;
    }
    temporizador = setTimeout(passo, intervalo);
  };

  const sincronizarMovimento = () => {
    if (estaReduzido()) {
      cancelar();
      indice = 0;
      letra = frases[0].length;
      apagando = true;
      digitado.textContent = frases[0];
    } else if (temporizador === null) {
      temporizador = setTimeout(passo, 2600);
    }
  };

  // Reage imediatamente à alternância do modo de movimento reduzido (RNF02).
  new MutationObserver(sincronizarMovimento).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-movimento'],
  });
  sincronizarMovimento();
}

/**
 * Digita progressivamente os campos da ficha `whoami` após a entrada do hero.
 *
 * @returns {Promise<void>} Promessa concluída ao término da digitação.
 */
export async function iniciarFichaDigitada() {
  const valores = [...document.querySelectorAll('.ficha dd')];
  if (!valores.length || estaReduzido()) return;

  const alvos = valores.map((dd) => {
    const texto = dd.textContent;
    dd.innerHTML = '<span class="sr-only"></span><span aria-hidden="true"></span>';
    dd.firstChild.textContent = texto;
    return { dd, texto, visivel: dd.lastChild };
  });

  await esperar(1300);
  for (const { dd, texto, visivel } of alvos) {
    dd.classList.add('digitando-agora');
    for (const letra of texto) {
      visivel.textContent += letra;
      await esperar(estaReduzido() ? 0 : 18 + Math.random() * 28);
    }
    dd.classList.remove('digitando-agora');
    await esperar(120);
  }
}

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
  let visivel = true;
  let rodando = false;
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
    if (!visivel || estaReduzido()) {
      rodando = false;
      if (estaReduzido()) {
        trilhos.forEach((trilho) => {
          trilho.style.transform = '';
        });
      }
      return;
    }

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
    requestAnimationFrame(quadro);
  }

  function iniciar() {
    if (rodando || !visivel || estaReduzido()) return;
    rodando = true;
    ultimoT = performance.now();
    ultimoY = window.scrollY;
    requestAnimationFrame(quadro);
  }

  new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
    iniciar();
  }).observe(faixa);
  new MutationObserver(iniciar).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-movimento'],
  });
}

/**
 * Anima a contagem dos indicadores `[data-contar]` quando entram na viewport.
 * Deve ser chamado após os módulos de dados preencherem os valores finais.
 *
 * @returns {void}
 */
export function iniciarContadores() {
  const elementos = document.querySelectorAll('[data-contar]');
  if (!elementos.length) return;

  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        observador.unobserve(entrada.target);

        const elemento = entrada.target;
        const alvo = Number.parseFloat(elemento.textContent);
        if (!alvo || estaReduzido()) return;

        const inicio = performance.now();
        const duracao = 1400;
        const quadro = (agora) => {
          const t = Math.min(1, (agora - inicio) / duracao);
          elemento.textContent = String(Math.round(alvo * (1 - Math.pow(1 - t, 4))));
          if (t < 1) requestAnimationFrame(quadro);
        };
        requestAnimationFrame(quadro);
      });
    },
    { threshold: 0.6 },
  );

  elementos.forEach((elemento) => observador.observe(elemento));
}

/**
 * Revela as capas `.revelar-midia` ao entrarem na viewport (observando o pai
 * para contornar o recorte de `clip-path`). Deve ser chamado após renderizar os destaques.
 *
 * @returns {void}
 */
export function iniciarCapasReveladas() {
  const capas = document.querySelectorAll('.revelar-midia');
  if (!capas.length) return;

  if (!('IntersectionObserver' in window)) {
    capas.forEach((capa) => capa.classList.add('visivel'));
    return;
  }

  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.querySelector('.revelar-midia')?.classList.add('visivel');
        observador.unobserve(entrada.target);
      });
    },
    { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
  );

  capas.forEach((capa) => {
    if (capa.parentElement) observador.observe(capa.parentElement);
  });
}
