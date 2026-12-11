/**
 * Renderização e interações da página de currículo (`curriculo.html`),
 * mantendo sincronia com os catálogos centralizados e acionando impressão/PDF
 * sem handlers inline (F2, RN04, RN05, RN11, RNF03).
 */

import { CERTIFICADOS } from '../dados/certificados.js';
import { PERFIL } from '../dados/perfil.js';
import { PROJETOS } from '../dados/projetos.js';
import { avisar } from './comum.js';
import {
  montarDadosCurriculo,
  renderizarCabecalhoCurriculoHtml,
  renderizarCorpoCurriculoHtml,
} from './curriculo-logica.js';

let iniciado = false;

function acionarImpressao() {
  if (typeof window.print === 'function') {
    window.print();
    return;
  }
  avisar('Use Ctrl+P ou ⌘P para imprimir ou salvar em PDF.', 'i-teclado');
}

/**
 * Inicializa a página de currículo: atualiza `#cv-cabecalho` e `#cv-corpo` a partir
 * dos dados canônicos (`PERFIL`, `PROJETOS`, `CERTIFICADOS`) e liga o botão de
 * impressão/PDF de forma idempotente (F2, RN04, RN11, RNF03).
 *
 * @returns {void}
 */
export function iniciarCurriculo() {
  if (iniciado) return;
  iniciado = true;

  const cabecalho = document.getElementById('cv-cabecalho');
  const corpo = document.getElementById('cv-corpo');
  if (cabecalho || corpo) {
    const dadosCurriculo = montarDadosCurriculo({
      perfil: PERFIL,
      projetos: PROJETOS,
      certificados: CERTIFICADOS,
    });
    if (cabecalho) {
      cabecalho.innerHTML = renderizarCabecalhoCurriculoHtml(dadosCurriculo);
    }
    if (corpo) {
      corpo.innerHTML = renderizarCorpoCurriculoHtml(dadosCurriculo);
    }
  }

  document.querySelectorAll('#cv-imprimir, [data-cv-imprimir]').forEach((botao) => {
    botao.addEventListener('click', acionarImpressao);
  });
}
