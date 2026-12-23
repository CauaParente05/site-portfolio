/**
 * Animações de interação disparadas pelo ponteiro: inclinação 3D da foto
 * e selos do hero, capas com reflexo, holofote nos certificados, botões
 * magnéticos, ondas de clique e limpeza imediata ao ativar o modo reduzido.
 */

import { criarMola, ehMouseFino, estaReduzido } from './animacoes-ambiente.js';

/**
 * Ativa inclinação 3D com reflexo na foto do hero e paralaxe nos selos flutuantes.
 *
 * @returns {void}
 */
export function iniciarFotoViva() {
  const foto = document.querySelector('.hero-foto');
  if (!foto || !ehMouseFino()) return;

  const hero = foto.closest('.hero');
  const moldura = foto.querySelector('.foto-moldura');
  if (!hero || !moldura) return;

  const inclinar = criarMola(
    ({ rx, ry }) => {
      moldura.style.transform = rx || ry ? `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)` : '';
    },
    { rx: 0, ry: 0 },
    { rigidez: 0.12, amortecimento: 0.72 },
  );

  foto.addEventListener('pointermove', (evento) => {
    if (estaReduzido() || evento.pointerType === 'touch') return;
    const r = foto.getBoundingClientRect();
    const px = (evento.clientX - r.left) / r.width;
    const py = (evento.clientY - r.top) / r.height;
    moldura.style.setProperty('--gx', `${px * 100}%`);
    moldura.style.setProperty('--gy', `${py * 100}%`);
    moldura.classList.add('ativa');
    inclinar({ rx: (0.5 - py) * 12, ry: (px - 0.5) * 14 });
  });
  foto.addEventListener('pointerleave', () => {
    moldura.classList.remove('ativa');
    inclinar({ rx: 0, ry: 0 });
  });

  const selos = [...foto.querySelectorAll('.selo-flutuante')].map((selo, indice) => ({
    profundidade: [-22, 28, -14][indice] ?? 12,
    mover: criarMola(
      ({ x, y }) => {
        selo.style.translate = x || y ? `${x}px ${y}px` : '';
      },
      { x: 0, y: 0 },
      { rigidez: 0.06, amortecimento: 0.8 },
    ),
  }));

  hero.addEventListener('pointermove', (evento) => {
    if (estaReduzido() || evento.pointerType === 'touch') return;
    const r = hero.getBoundingClientRect();
    const nx = (evento.clientX - r.left) / r.width - 0.5;
    const ny = (evento.clientY - r.top) / r.height - 0.5;
    selos.forEach((selo) => selo.mover({ x: nx * selo.profundidade, y: ny * selo.profundidade }));
  });
  hero.addEventListener('pointerleave', () => {
    selos.forEach((selo) => selo.mover({ x: 0, y: 0 }));
  });
}

/**
 * Ativa inclinação 3D com reflexo nas capas de projetos e holofote nos certificados.
 *
 * @returns {void}
 */
export function iniciarCartoesVivos() {
  if (!ehMouseFino()) return;

  const molas = new WeakMap();
  let ativo = null;

  const molaDe = (elemento) => {
    if (!molas.has(elemento)) {
      molas.set(
        elemento,
        criarMola(
          ({ rx, ry }) => {
            elemento.style.transform =
              rx || ry ? `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg)` : '';
          },
          { rx: 0, ry: 0 },
          { rigidez: 0.1, amortecimento: 0.74 },
        ),
      );
    }
    return molas.get(elemento);
  };

  const soltar = () => {
    if (!ativo) return;
    molaDe(ativo)({ rx: 0, ry: 0 });
    ativo.classList.remove('ativa');
    ativo = null;
  };

  document.addEventListener(
    'pointermove',
    (evento) => {
      if (estaReduzido() || evento.pointerType === 'touch') return;
      const cert = evento.target.closest?.('.cert');
      if (cert) {
        const r = cert.getBoundingClientRect();
        cert.style.setProperty('--mx', `${evento.clientX - r.left}px`);
        cert.style.setProperty('--my', `${evento.clientY - r.top}px`);
      }

      const capa = evento.target.closest?.('.projeto-capa, .capa-tipografica');
      if (ativo && ativo !== capa) soltar();
      if (!capa) return;

      const r = capa.getBoundingClientRect();
      const px = (evento.clientX - r.left) / r.width;
      const py = (evento.clientY - r.top) / r.height;
      capa.style.setProperty('--gx', `${px * 100}%`);
      capa.style.setProperty('--gy', `${py * 100}%`);
      capa.classList.add('ativa');
      ativo = capa;
      molaDe(capa)({ rx: (0.5 - py) * 7, ry: (px - 0.5) * 9 });
    },
    { passive: true },
  );

  document.documentElement.addEventListener('mouseleave', soltar);
}

/**
 * Adiciona atração magnética suave aos botões principais `.botao`.
 *
 * @returns {void}
 */
export function iniciarBotoesMagneticos() {
  if (!ehMouseFino()) return;

  document.querySelectorAll('.botao').forEach((botao) => {
    let x = 0;
    let y = 0;
    const mover = criarMola(
      (valor) => {
        x = valor.x;
        y = valor.y;
        botao.style.translate = x || y ? `${x}px ${y}px` : '';
      },
      { x: 0, y: 0 },
      { rigidez: 0.15, amortecimento: 0.7 },
    );

    botao.addEventListener('pointermove', (evento) => {
      if (estaReduzido() || evento.pointerType === 'touch') return;
      const r = botao.getBoundingClientRect();
      const cx = r.left - x + r.width / 2;
      const cy = r.top - y + r.height / 2;
      mover({ x: (evento.clientX - cx) * 0.22, y: (evento.clientY - cy) * 0.35 });
    });
    botao.addEventListener('pointerleave', () => mover({ x: 0, y: 0 }));
  });
}

/**
 * Cria o efeito de onda (`.onda`) ao clicar em botões e chips interativos.
 *
 * @returns {void}
 */
export function iniciarOndasDeClique() {
  document.addEventListener('pointerdown', (evento) => {
    if (estaReduzido()) return;
    const alvo = evento.target.closest('.botao, .botao-projeto:not(.privado), .chip, .botao-copiar');
    if (!alvo) return;

    const r = alvo.getBoundingClientRect();
    const tamanho = Math.max(r.width, r.height) * 1.2;
    const onda = document.createElement('span');
    onda.className = 'onda';
    onda.style.cssText = `width:${tamanho}px;height:${tamanho}px;left:${evento.clientX - r.left - tamanho / 2}px;top:${evento.clientY - r.top - tamanho / 2}px`;
    alvo.appendChild(onda);
    onda.addEventListener('animationend', () => onda.remove());
  });
}

/**
 * Limpa imediatamente `transform`, `translate` e `opacity` inline quando o
 * visitante ativa o modo de movimento reduzido.
 *
 * @returns {void}
 */
export function iniciarLimpezaAoReduzir() {
  document.addEventListener('mudancamovimento', () => {
    if (!estaReduzido()) return;
    document.querySelectorAll('.onda').forEach((onda) => onda.remove());
    document.querySelector('.aurora-cursor')?.classList.remove('ativa');
    document.querySelectorAll('.foto-moldura, .projeto-capa, .capa-tipografica').forEach((elemento) => {
      elemento.classList.remove('ativa');
      elemento.style.transform = '';
    });
    document
      .querySelectorAll('.botao, .selo-flutuante, .hero-foto, .hero-grade > div, #constelacao')
      .forEach((elemento) => {
        elemento.style.translate = '';
      });
    const texto = document.querySelector('.hero-grade > div:first-child');
    if (texto) texto.style.opacity = '';
  });
}
