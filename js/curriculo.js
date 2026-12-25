/**
 * Renderização e interações da página de currículo (`curriculo.html`),
 * mantendo sincronia com os catálogos centralizados e acionando impressão/PDF
 * sem handlers inline (F2, RN04, RN05, RN11, RNF03).
 */

import { avisar } from './comum.js';

let iniciado = false;

function acionarImpressao() {
  if (typeof window.print === 'function') {
    window.print();
    return;
  }
  avisar('Use Ctrl+P ou ⌘P para imprimir ou salvar em PDF.', 'i-teclado');
}

/**
 * Liga o botão de impressão ao currículo já gerado pelo build de forma idempotente (F2, RN04, RN11, RNF03).
 *
 * @returns {void}
 */
export function iniciarCurriculo() {
  if (iniciado) return;
  iniciado = true;

  document.querySelectorAll('#cv-imprimir, [data-cv-imprimir]').forEach((botao) => {
    botao.addEventListener('click', acionarImpressao);
  });
}
