/**
 * Orquestrador das animações de ambiente, entrada/rolagem e interação do site.
 * Deve ser inicializado após os módulos que renderizam destaques e contadores
 * para evitar dependência de `requestAnimationFrame` implícito.
 */

import { iniciarAurora, iniciarConstelacao, iniciarParallaxTopo } from './animacoes-ambiente.js';
import {
  iniciarCapasReveladas,
  iniciarContadores,
  iniciarFaixasVivas,
  iniciarFichaDigitada,
  iniciarFrasesDigitadas,
  iniciarRotulosDecodificados,
  iniciarTitulosAnimados,
} from './animacoes-entrada.js';
import {
  iniciarBotoesMagneticos,
  iniciarCartoesVivos,
  iniciarFotoViva,
  iniciarLimpezaAoReduzir,
  iniciarOndasDeClique,
} from './animacoes-interacao.js';

let iniciado = false;

/**
 * Inicializa todas as camadas de animação (ambiente, entrada, rolagem e interação)
 * respeitando `html[data-movimento="completo" | "reduzido"]`.
 *
 * @returns {void}
 */
export function iniciarAnimacoes() {
  if (iniciado) return;
  iniciado = true;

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
