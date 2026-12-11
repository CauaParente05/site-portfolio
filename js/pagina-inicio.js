/**
 * Ponto de entrada da página inicial (`index.html`).
 * Garante ordem explícita de inicialização: base comum → destaques e métricas
 * de projetos → métricas e destaques de certificados → demos → estudo de caso → animações.
 */

import { iniciarAnimacoes } from './animacoes.js';
import { iniciarCertificadosInicio, preencherNumerosCertificados } from './certificados.js';
import { iniciarComum } from './comum.js';
import { iniciarDemos } from './demos.js';
import { iniciarEstudoCaso } from './estudo-caso.js';
import { iniciarInicio } from './projetos.js';

function iniciar() {
  iniciarComum();
  iniciarInicio();
  preencherNumerosCertificados();
  iniciarCertificadosInicio();
  iniciarDemos();
  iniciarEstudoCaso();
  iniciarAnimacoes();
}

if (document.readyState !== 'loading') {
  iniciar();
} else {
  document.addEventListener('DOMContentLoaded', iniciar);
}
