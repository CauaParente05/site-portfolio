/**
 * Ponto de entrada das páginas editoriais simples (`biografia.html` e `404.html`).
 * Ordem explícita: base comum → animações.
 */

import { iniciarAnimacoes } from './animacoes.js';
import { iniciarComum } from './comum.js';

function iniciar() {
  iniciarComum();
  iniciarAnimacoes();
}

if (document.readyState !== 'loading') {
  iniciar();
} else {
  document.addEventListener('DOMContentLoaded', iniciar);
}
