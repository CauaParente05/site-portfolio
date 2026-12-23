/**
 * Orquestrador das animações de ambiente, entrada/rolagem e interação do site.
 * Deve ser inicializado após os módulos que renderizam destaques e contadores
 * para evitar dependência de `requestAnimationFrame` implícito.
 */

import { estaReduzido, iniciarAurora, iniciarConstelacao, iniciarParallaxTopo } from './animacoes-ambiente.js';
import {
  iniciarCapasReveladas,
  iniciarContadores,
  iniciarFichaDigitada,
  iniciarFrasesDigitadas,
  iniciarRotulosDecodificados,
  iniciarTitulosAnimados,
} from './animacoes-entrada.js';
import { iniciarFaixasVivas } from './animacoes-faixa.js';
import {
  iniciarBotoesMagneticos,
  iniciarCartoesVivos,
  iniciarFotoViva,
  iniciarLimpezaAoReduzir,
  iniciarOndasDeClique,
} from './animacoes-interacao.js';

let iniciado = false;

function protegerEntradas() {
  const concluir = () => {
    if (!estaReduzido()) return;
    document.documentElement.classList.add('topo-concluido');
    document.querySelectorAll('.entrada, .revelar-midia.visivel').forEach((elemento) => {
      elemento.classList.add('sem-entrada');
    });
  };
  concluir();
  document.addEventListener('mudancamovimento', concluir);
  document.addEventListener('focusin', ({ target }) => {
    const grupo = target.closest('[data-entrada], .entrada, .revelar-midia');
    if (!grupo) return;
    grupo.classList.add('sem-entrada');
    if (grupo.matches('.revelar-midia')) grupo.classList.add('visivel');
  });
}

/**
 * Inicializa todas as camadas de animação (ambiente, entrada, rolagem e interação)
 * respeitando `html[data-movimento="completo" | "reduzido"]`.
 *
 * @returns {void}
 */
export function iniciarAnimacoes() {
  if (iniciado) return;
  iniciado = true;

  protegerEntradas();
  iniciarAurora();
  iniciarConstelacao();
  iniciarTitulosAnimados();
  iniciarRotulosDecodificados();
  iniciarFrasesDigitadas();
  iniciarFichaDigitada();
  iniciarFaixasVivas();
  iniciarParallaxTopo();
  iniciarFotoViva();
  iniciarCartoesVivos();
  iniciarBotoesMagneticos();
  iniciarOndasDeClique();
  iniciarContadores();
  iniciarCapasReveladas();
  iniciarLimpezaAoReduzir();
}
