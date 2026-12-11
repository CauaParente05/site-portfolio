/**
 * Renderização de certificados na página inicial (destaques), indicadores numéricos
 * e página completa de certificados com filtro por tipo sincronizado na URL.
 */

import { CERTIFICADOS, TIPOS_CERTIFICADO } from '../dados/certificados.js';
import { calcularMetricasCertificados } from './metricas.js';
import { dataCertificado, escapar, formatarHoras, icone, linkSeguro } from './utils.js';

const porDataCert = (a, b) => b.data.localeCompare(a.data);

function criarCertificado(certificado, nivelTitulo = 'h3') {
  const externo = `${icone('i-externo', 'icone externo')}<span class="sr-only"> (abre em nova aba)</span>`;

  const verificacao = certificado.verificar
    ? `<a class="botao-projeto" href="${linkSeguro(certificado.verificar, { apenasHttps: true })}" target="_blank" rel="noopener noreferrer">${icone('i-selo')}Verificar${externo}</a>`
    : `<span class="cert-sob-pedido">${icone('i-cadeado')}Disponível sob solicitação</span>`;

  const trilha = certificado.cursos
    ? `
        <details class="cert-trilha">
            <summary>Ver os ${certificado.cursos.length} cursos da trilha</summary>
            <ul>${certificado.cursos
              .map(
                (curso) => `
                <li>
                    <a href="${linkSeguro(curso.verificar, { apenasHttps: true })}" target="_blank" rel="noopener noreferrer">${escapar(curso.titulo)}<span class="sr-only"> (abre em nova aba)</span></a>
                    <span>${escapar(formatarHoras(curso.horas))} · ${escapar(dataCertificado(curso.data))}</span>
                </li>`,
              )
              .join('')}
            </ul>
        </details>`
    : '';

  return `
        <li class="cert entrada" data-tipo="${escapar(certificado.tipo)}">
            <time class="cert-data" datetime="${escapar(certificado.data)}">${escapar(dataCertificado(certificado.data))}</time>
            <div class="cert-corpo">
                <${nivelTitulo}>${escapar(certificado.titulo)}</${nivelTitulo}>
                <p class="cert-emissor">${escapar(certificado.emissor)} <span>· ${escapar(TIPOS_CERTIFICADO[certificado.tipo])}</span></p>
                <p class="cert-detalhe">${escapar(certificado.detalhe)}</p>
                ${trilha}
            </div>
            <span class="cert-horas">${certificado.horas ? `<span class="sr-only">Carga horária: </span>${escapar(formatarHoras(certificado.horas))}` : '—'}</span>
            <div class="cert-acao">${verificacao}</div>
        </li>`;
}

/**
 * Atualiza os contadores de certificados, horas totais e instituições emissoras
 * usando a regra única de `calcularMetricasCertificados` (RN09).
 *
 * @returns {void}
 */
export function preencherNumerosCertificados() {
  const metricas = calcularMetricasCertificados(CERTIFICADOS);
  const valores = {
    certificados: metricas.certificados,
    horas: metricas.horasInteiras,
    emissores: metricas.emissores,
  };

  document.querySelectorAll('[data-numero]').forEach((elemento) => {
    if (elemento.dataset.numero in valores) {
      elemento.textContent = String(valores[elemento.dataset.numero]);
    }
  });
}

/**
 * Renderiza a lista de certificados em destaque na página inicial.
 *
 * @returns {void}
 */
export function iniciarCertificadosInicio() {
  const alvo = document.getElementById('certificados-destaque');
  if (!alvo) return;
  alvo.innerHTML = CERTIFICADOS.filter((certificado) => certificado.destaque)
    .map((certificado) => criarCertificado(certificado, 'h3'))
    .join('');
}

/**
 * Inicializa a página de certificados com chips de filtro por tipo, contagem
 * em tempo real e sincronização do parâmetro `?tipo=` na URL.
 *
 * @returns {void}
 */
export function iniciarPaginaCertificados() {
  const lista = document.getElementById('lista-certificados');
  if (!lista) return;

  const grupo = document.getElementById('filtro-tipo');
  const status = document.getElementById('status-certificados');

  const contar = (tipo) =>
    CERTIFICADOS.filter((certificado) => tipo === 'todos' || certificado.tipo === tipo).length;

  grupo.innerHTML = ['todos', ...Object.keys(TIPOS_CERTIFICADO)]
    .map(
      (tipo) =>
        `<button type="button" class="chip" data-valor="${tipo}" aria-pressed="false">${tipo === 'todos' ? 'Todos' : escapar(TIPOS_CERTIFICADO[tipo])} <span class="contador">${contar(tipo)}</span></button>`,
    )
    .join('');

  const pedido = new URLSearchParams(window.location.search).get('tipo');
  let tipoAtual = pedido && Object.hasOwn(TIPOS_CERTIFICADO, pedido) ? pedido : 'todos';

  function renderizar() {
    const resultado = CERTIFICADOS.filter(
      (certificado) => tipoAtual === 'todos' || certificado.tipo === tipoAtual,
    ).sort(porDataCert);

    lista.innerHTML = resultado.map((certificado) => criarCertificado(certificado, 'h2')).join('');
    grupo.querySelectorAll('.chip').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.valor === tipoAtual));
    });
    status.innerHTML =
      tipoAtual === 'todos'
        ? `Mostrando todos os <strong>${resultado.length}</strong> registros, do mais recente ao mais antigo`
        : `Mostrando <strong>${resultado.length}</strong> de ${CERTIFICADOS.length} registros em ${escapar((Object.hasOwn(TIPOS_CERTIFICADO, tipoAtual) ? TIPOS_CERTIFICADO[tipoAtual] : '').toLowerCase())}`;
    window.history.replaceState(
      null,
      '',
      tipoAtual === 'todos' ? window.location.pathname : `?tipo=${tipoAtual}`,
    );
  }

  grupo.addEventListener('click', (evento) => {
    const chip = evento.target.closest('.chip');
    if (!chip) return;
    tipoAtual = chip.dataset.valor;
    renderizar();
  });

  renderizar();
}
