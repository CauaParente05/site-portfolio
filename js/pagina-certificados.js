/**
 * Ponto de entrada da página de certificados (`certificados.html`).
 * Ordem explícita: base comum → métricas → filtro/lista de certificados → animações.
 */

import { iniciarAnimacoes } from './animacoes.js';
import { iniciarPaginaCertificados, preencherNumerosCertificados } from './certificados.js';
import { iniciarComum } from './comum.js';

function iniciar() {
  iniciarComum();
  preencherNumerosCertificados();
  iniciarPaginaCertificados();
  iniciarAnimacoes();
}

if (document.readyState !== 'loading') {
  iniciar();
} else {
  document.addEventListener('DOMContentLoaded', iniciar);
}
