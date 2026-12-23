/**
 * Animações de entrada e rolagem: títulos palavra por palavra, rótulos
 * decodificados, digitação no hero e ficha `whoami`,
 * contadores numéricos e revelação das capas em destaque.
 */

import { estaReduzido } from './animacoes-ambiente.js';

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
        let temporizador;
        const concluir = () => {
          clearTimeout(temporizador);
          visual.textContent = final;
          document.removeEventListener('mudancamovimento', concluir);
        };
        document.addEventListener('mudancamovimento', concluir);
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
          if (quadro < total) temporizador = setTimeout(passo, 32);
          else concluir();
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

  const passo = () => {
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
      clearTimeout(temporizador);
      temporizador = null;
      indice = 0;
      letra = frases[0].length;
      apagando = true;
      digitado.textContent = frases[0];
    } else if (temporizador === null) {
      temporizador = setTimeout(passo, 2600);
    }
  };

  document.addEventListener('mudancamovimento', sincronizarMovimento);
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

  return new Promise((resolver) => {
    let indice = 0;
    let letra = 0;
    let temporizador;
    const concluir = () => {
      clearTimeout(temporizador);
      document.removeEventListener('mudancamovimento', concluir);
      for (const { dd, texto, visivel } of alvos) {
        dd.classList.remove('digitando-agora');
        visivel.textContent = texto;
      }
      resolver();
    };
    const passo = () => {
      const { dd, texto, visivel } = alvos[indice];
      dd.classList.add('digitando-agora');
      visivel.textContent = texto.slice(0, ++letra);
      if (letra < texto.length) {
        temporizador = setTimeout(passo, 18 + Math.random() * 28);
        return;
      }
      dd.classList.remove('digitando-agora');
      letra = 0;
      indice++;
      if (indice === alvos.length) concluir();
      else temporizador = setTimeout(passo, 120);
    };
    document.addEventListener('mudancamovimento', concluir);
    temporizador = setTimeout(passo, 1300);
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
        let pendente;
        const concluir = () => {
          cancelAnimationFrame(pendente);
          elemento.textContent = String(alvo);
          document.removeEventListener('mudancamovimento', concluir);
        };
        const quadro = (agora) => {
          const t = Math.max(0, (agora - inicio) / duracao);
          if (t >= 1) return concluir();
          elemento.textContent = String(Math.round(alvo * (1 - Math.pow(1 - t, 4))));
          pendente = requestAnimationFrame(quadro);
        };
        document.addEventListener('mudancamovimento', concluir);
        pendente = requestAnimationFrame(quadro);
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
        const capa = entrada.target.querySelector('.revelar-midia');
        if (estaReduzido()) capa?.classList.add('sem-entrada');
        capa?.classList.add('visivel');
        observador.unobserve(entrada.target);
      });
    },
    { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
  );

  capas.forEach((capa) => {
    if (capa.parentElement) observador.observe(capa.parentElement);
  });
}
