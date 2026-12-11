/**
 * Ponto de entrada da página de currículo (`curriculo.html`).
 * Ordem explícita: base comum → currículo → animações.
 */

import { iniciarAnimacoes } from './animacoes.js';
import { iniciarComum } from './comum.js';
import { iniciarCurriculo } from './curriculo.js';

function iniciar() {
  iniciarComum();
  iniciarCurriculo();
  iniciarAnimacoes();
}

if (document.readyState !== 'loading') {
  iniciar();
} else {
  document.addEventListener('DOMContentLoaded', iniciar);
}
