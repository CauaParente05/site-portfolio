/**
 * Animações de ambiente e utilitários compartilhados de movimento:
 * verificação de modo reduzido/ponteiro fino, física de mola amortecida,
 * constelação em canvas no hero e camada de luz `.aurora`.
 */

const raiz = () => document.documentElement;

/**
 * Informa se o modo de movimento reduzido está ativo no documento.
 *
 * @returns {boolean} `true` quando `html[data-movimento="reduzido"]`.
 */
export function estaReduzido() {
  return raiz().dataset.movimento === 'reduzido';
}

/**
 * Verifica se o dispositivo atual possui ponteiro fino com suporte a hover.
 *
 * @returns {boolean} `true` em dispositivos com mouse/trackpad fino.
 */
export function ehMouseFino() {
  try {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  } catch {
    // Em ambientes sem matchMedia, desativa efeitos dependentes de cursor fino.
    return false;
  }
}

/**
 * Cria um controlador de mola amortecida que interpola propriedades numéricas
 * até o alvo definido e para automaticamente ao assentar.
 *
 * @param {(estado: Record<string, number>) => void} aplicar Callback chamado a cada quadro com os valores atuais.
 * @param {Record<string, number>} inicio Valores numéricos iniciais da mola.
 * @param {{ rigidez?: number, amortecimento?: number }} [opcoes={}] Parâmetros físicos da mola.
 * @returns {(novoAlvo: Record<string, number>) => void} Função que define o novo estado-alvo.
 */
export function criarMola(aplicar, inicio, { rigidez = 0.1, amortecimento = 0.75 } = {}) {
  const atual = { ...inicio };
  const alvo = { ...inicio };
  const velocidade = {};
  for (const chave in inicio) {
    velocidade[chave] = 0;
  }
  let quadro = null;

  function cancelar() {
    cancelAnimationFrame(quadro);
    quadro = null;
    Object.assign(atual, inicio);
    Object.assign(alvo, inicio);
    for (const chave in velocidade) velocidade[chave] = 0;
    document.removeEventListener('mudancamovimento', cancelar);
  }

  function passo() {
    let mexendo = false;
    for (const chave in alvo) {
      velocidade[chave] = (velocidade[chave] + (alvo[chave] - atual[chave]) * rigidez) * amortecimento;
      atual[chave] += velocidade[chave];
      if (Math.abs(velocidade[chave]) > 0.01 || Math.abs(alvo[chave] - atual[chave]) > 0.01) {
        mexendo = true;
      } else {
        atual[chave] = alvo[chave];
      }
    }
    aplicar(atual);
    if (mexendo) {
      quadro = requestAnimationFrame(passo);
    } else {
      quadro = null;
      document.removeEventListener('mudancamovimento', cancelar);
    }
  }

  return (novoAlvo) => {
    if (estaReduzido()) return;
    Object.assign(alvo, novoAlvo);
    if (quadro === null) {
      document.addEventListener('mudancamovimento', cancelar);
      quadro = requestAnimationFrame(passo);
    }
  };
}

/**
 * Inicia a constelação em canvas `#constelacao` no topo da página inicial.
 * Pausa automaticamente fora da tela, em aba oculta ou no modo reduzido.
 *
 * @returns {void}
 */
export function iniciarConstelacao() {
  const canvas = document.getElementById('constelacao');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const elementoRaiz = raiz();
  const mouse = { x: -9999, y: -9999 };
  let largura = 0;
  let altura = 0;
  let pontos = [];
  let visivel = false;
  let quadro = null;

  const corAcento = () => {
    const hex = getComputedStyle(elementoRaiz).getPropertyValue('--acento').trim().replace('#', '') || '9d78ff';
    const completo = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    const numero = Number.parseInt(completo, 16);
    return `${(numero >> 16) & 255}, ${(numero >> 8) & 255}, ${numero & 255}`;
  };

  let rgb = corAcento();

  function desenhar(mover) {
    const agora = performance.now() / 1000;
    ctx.clearRect(0, 0, largura, altura);
    const alcance = 130;
    ctx.lineWidth = 1;

    for (let i = 0; i < pontos.length; i += 1) {
      const p = pontos[i];
      const dxm = mouse.x - p.x;
      const dym = mouse.y - p.y;
      const dm = Math.hypot(dxm, dym) || 1;

      if (mover) {
        if (dm < 200) {
          p.vx += (dxm / dm) * 0.012;
          p.vy += (dym / dm) * 0.012;
        }
        p.vx *= 0.99;
        p.vy *= 0.99;
        if (Math.hypot(p.vx, p.vy) < 0.12) {
          p.vx += (Math.random() - 0.5) * 0.05;
          p.vy += (Math.random() - 0.5) * 0.05;
        }
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > largura) p.vx *= -1;
        if (p.y < 0 || p.y > altura) p.vy *= -1;
      }

      for (let j = i + 1; j < pontos.length; j += 1) {
        const q = pontos[j];
        const distancia = Math.hypot(p.x - q.x, p.y - q.y);
        if (distancia < alcance) {
          ctx.strokeStyle = `rgba(${rgb}, ${(1 - distancia / alcance) * 0.22})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }

      if (mover && dm < 180) {
        ctx.strokeStyle = `rgba(${rgb}, ${(1 - dm / 180) * 0.5})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }

      const brilho = mover ? 0.45 + Math.sin(agora * 1.6 + p.fase) * 0.3 : 0.6;
      ctx.fillStyle = `rgba(${rgb}, ${brilho})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function dimensionar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    largura = canvas.clientWidth;
    altura = canvas.clientHeight;
    canvas.width = largura * dpr;
    canvas.height = altura * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const quantidade = Math.min(75, Math.floor((largura * altura) / 15000));
    pontos = Array.from({ length: quantidade }, () => ({
      x: Math.random() * largura,
      y: Math.random() * altura,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.2 + 0.6,
      fase: Math.random() * Math.PI * 2,
    }));
    desenhar(false);
  }

  function laco() {
    desenhar(true);
    quadro = requestAnimationFrame(laco);
  }

  function sincronizar() {
    if (!visivel || document.hidden || estaReduzido()) {
      cancelAnimationFrame(quadro);
      quadro = null;
    } else if (quadro === null) {
      quadro = requestAnimationFrame(laco);
    }
  }

  const hero = canvas.parentElement;
  hero.addEventListener('pointermove', (evento) => {
    if (estaReduzido() || evento.pointerType === 'touch') return;
    const retangulo = canvas.getBoundingClientRect();
    mouse.x = evento.clientX - retangulo.left;
    mouse.y = evento.clientY - retangulo.top;
  });
  hero.addEventListener('pointerleave', () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });

  new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
    sincronizar();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sincronizar);
  document.addEventListener('mudancamovimento', () => {
    sincronizar();
    if (estaReduzido()) desenhar(false);
  });
  new MutationObserver(() => {
    rgb = corAcento();
    desenhar(false);
  }).observe(elementoRaiz, { attributes: true, attributeFilter: ['data-tema'] });

  let temporizadorResize;
  window.addEventListener('resize', () => {
    clearTimeout(temporizadorResize);
    temporizadorResize = setTimeout(dimensionar, 150);
  });

  dimensionar();
}

/**
 * Injeta a camada de luz `.aurora` ao fundo e conecta a mancha que segue o cursor
 * com mola suave em dispositivos com ponteiro fino.
 *
 * @returns {void}
 */
export function iniciarAurora() {
  if (document.querySelector('.aurora')) return;

  const camada = document.createElement('div');
  camada.className = 'aurora';
  camada.setAttribute('aria-hidden', 'true');
  camada.innerHTML = '<i></i><i></i><i></i><i class="aurora-cursor"></i>';
  document.body.prepend(camada);
  if (!ehMouseFino()) return;

  const luz = camada.querySelector('.aurora-cursor');
  let metade = luz.offsetWidth / 2;
  const medir = () => { metade = luz.offsetWidth / 2; };
  window.addEventListener('resize', medir);
  document.addEventListener('mudancamovimento', medir);

  const mover = criarMola(
    ({ x, y }) => {
      luz.style.translate = `${x}px ${y}px`;
    },
    { x: window.innerWidth / 2 - metade, y: window.innerHeight / 2 - metade },
    { rigidez: 0.04, amortecimento: 0.82 },
  );

  window.addEventListener(
    'pointermove',
    (evento) => {
      if (estaReduzido() || evento.pointerType === 'touch') return;
      luz.classList.add('ativa');
      mover({ x: evento.clientX - metade, y: evento.clientY - metade });
    },
    { passive: true },
  );
  raiz().addEventListener('mouseleave', () => luz.classList.remove('ativa'));
}

/**
 * Aplica parallax suave entre texto, foto e constelação no `.hero` em telas largas.
 *
 * @returns {void}
 */
export function iniciarParallaxTopo() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const texto = hero.querySelector('.hero-grade > div:first-child');
  const foto = hero.querySelector('.hero-foto');
  const ceu = document.getElementById('constelacao');
  const ehLargo = () => {
    try {
      return window.matchMedia('(min-width: 981px)').matches;
    } catch {
      // Fallback baseado na largura da viewport quando matchMedia falha.
      return window.innerWidth >= 981;
    }
  };

  let pendente = false;
  const aplicar = () => {
    pendente = false;
    const y = window.scrollY;
    if (estaReduzido() || !ehLargo()) {
      [texto, foto, ceu].forEach((elemento) => {
        if (elemento) elemento.style.translate = '';
      });
      if (texto) texto.style.opacity = '';
      return;
    }
    if (y > window.innerHeight * 1.3) return;
    if (texto) {
      texto.style.translate = `0 ${y * 0.16}px`;
      texto.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * 0.9)));
    }
    if (foto) foto.style.translate = `0 ${y * 0.06}px`;
    if (ceu) ceu.style.translate = `0 ${y * 0.3}px`;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!pendente) {
        pendente = true;
        requestAnimationFrame(aplicar);
      }
    },
    { passive: true },
  );
}
