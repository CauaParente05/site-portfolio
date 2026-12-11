/**
 * Ponto de entrada da página de projetos (`portfolio.html`).
 * Ordem explícita: base comum → catálogo/filtros de projetos → demos → animações.
 */

import { iniciarAnimacoes } from './animacoes.js';
import { iniciarComum } from './comum.js';
import { iniciarDemos } from './demos.js';
import { iniciarPortfolio } from './projetos.js';

function iniciar() {
  iniciarComum();
  iniciarPortfolio();
  iniciarDemos();
  iniciarAnimacoes();
}

if (document.readyState !== 'loading') {
  iniciar();
} else {
  document.addEventListener('DOMContentLoaded', iniciar);
}
