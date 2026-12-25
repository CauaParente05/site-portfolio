/**
 * Ponto de entrada da página de projetos (`portfolio.html`).
 * Ordem explícita: base comum → catálogo/filtros de projetos → demos → estudo de caso → animações.
 */

import { iniciarAnimacoes } from './animacoes.js';
import { iniciarComum } from './comum.js';
import { iniciarDemos } from './demos.js';
import { iniciarEstudoCaso } from './estudo-caso.js';
import { iniciarPortfolio } from './projetos.js';

function iniciar() {
  // O catálogo pode pintar com a fonte do sistema enquanto a folha externa chega.
  document.getElementById('fontes-catalogo').media = 'all';
  iniciarComum();
  iniciarPortfolio();
  document.querySelector('.filtros').hidden = false;
  iniciarDemos();
  iniciarEstudoCaso();
  iniciarAnimacoes();
}

if (document.readyState !== 'loading') {
  iniciar();
} else {
  document.addEventListener('DOMContentLoaded', iniciar);
}
