/**
 * Diálogo global de Estudo de Caso com deep-link `?projeto=<slug>`, handoff para
 * demonstrações (`js/demos.js`), cópia de link canônico com fallback acessível
 * e gerenciamento completo de foco e teclado (F1, RN02, RN03, RN11, RNF02).
 */

import { CATEGORIAS, PROJETOS } from '../dados/projetos.js';
import { abrirDemoPorSlug } from './demos.js';
import {
  atualizarParametroProjeto,
  buscarEstudoDeCasoPorSlug,
  montarUrlCanonicaEstudoCaso,
  obterAcoesEstudoCaso,
  obterSlugProjeto,
} from './estudo-caso-logica.js';
import { criarPapel, ICONE_DEMO } from './projetos.js';
import { escapar, formatarData, icone } from './utils.js';

const DURACAO_FEEDBACK_COPIA_MS = 2200;

const SECOES_ESTUDO = [
  { numero: '01', titulo: 'Problema', chave: 'problema', opcional: false },
  { numero: '02', titulo: 'Meu papel', chave: 'meuPapel', opcional: false },
  { numero: '03', titulo: 'Arquitetura e decisões', chave: 'arquitetura', opcional: false },
  { numero: '04', titulo: 'Desafios e aprendizados', chave: 'desafios', opcional: false },
  { numero: '05', titulo: 'Resultados', chave: 'resultados', opcional: true },
];

let dialogo = null;
let metaEl = null;
let tituloEl = null;
let contextoEl = null;
let corpoEl = null;
let acoesEl = null;
let botaoCopiarEl = null;
let fallbackEl = null;
let inputManualEl = null;
let statusEl = null;

let slugAtual = '';
let gatilhoOriginal = null;
let suspensoParaDemo = false;
let sessaoDialogo = 0;
let sessaoCopia = 0;
let temporizadorCopia = null;
let iniciado = false;

function renderizarParagrafos(texto) {
  const paragrafos = String(texto ?? '')
    .split(/\n{2,}/)
    .map((trecho) => trecho.trim())
    .filter(Boolean);

  return paragrafos.map((trecho) => `<p class="estudo-texto">${escapar(trecho)}</p>`).join('');
}

function renderizarCorpo(projeto) {
  const estudo = projeto.estudoDeCaso;
  const blocos = SECOES_ESTUDO.filter((secao) => {
    if (!secao.opcional) return true;
    return typeof estudo[secao.chave] === 'string' && estudo[secao.chave].trim().length > 0;
  }).map(
    (secao) => `
      <section class="estudo-secao">
        <h3 class="estudo-secao-titulo">
          <span class="estudo-indice" aria-hidden="true">${secao.numero}</span>
          <span>${escapar(secao.titulo)}</span>
        </h3>
        ${renderizarParagrafos(estudo[secao.chave])}
      </section>`,
  );

  const tags = Array.isArray(projeto.tags) ? projeto.tags : [];
  const itensTags = tags.map((tag) => `<li>${escapar(tag)}</li>`).join('');
  blocos.push(`
    <section class="estudo-stack">
      <h3>Stack utilizada</h3>
      <ul class="tags" aria-label="Stack utilizada">${itensTags}</ul>
    </section>`);

  return blocos.join('');
}

function renderizarAcoes(projeto, slugProjeto) {
  const acoes = obterAcoesEstudoCaso(projeto);
  const externo = `${icone('i-externo', 'icone externo')}<span class="sr-only"> (abre em nova aba)</span>`;
  const itens = [];

  if (acoes.demoPrincipal) {
    const idIcone = ICONE_DEMO[acoes.demoPrincipal.tipo] ?? 'i-play';
    const rotulo = acoes.demoPrincipal.rotulo || 'Ver demonstração';
    itens.push(
      `<button type="button" class="botao-projeto" data-estudo-demo="${slugProjeto}">${icone(idIcone)}${escapar(rotulo)}</button>`,
    );
  }

  if (acoes.demoExternaUrl) {
    const classeSecundaria = acoes.demoPrincipal ? ' secundario' : '';
    itens.push(
      `<a class="botao-projeto${classeSecundaria}" href="${acoes.demoExternaUrl}" target="_blank" rel="noopener noreferrer">${icone('i-play')}${escapar(projeto.demoTexto || 'Ver online')}${externo}</a>`,
    );
  }

  if (acoes.codigoUrl) {
    itens.push(
      `<a class="botao-projeto secundario" href="${acoes.codigoUrl}" target="_blank" rel="noopener noreferrer">${icone('i-github', 'icone icone-cheio')}${escapar(acoes.codigoTexto)}${externo}</a>`,
    );
  } else if (acoes.ehPrivado) {
    // RN03: projeto privado nunca renderiza link de repositório.
    itens.push(
      `<span class="botao-projeto privado" title="Repositório privado da organização">${icone('i-cadeado')}Código privado</span>`,
    );
  }

  return itens.join('');
}

function restaurarBotaoCopiar() {
  if (!botaoCopiarEl) return;
  botaoCopiarEl.classList.remove('copiado');
  botaoCopiarEl.querySelector('use')?.setAttribute('href', '#i-copiar');
  const rotulo = botaoCopiarEl.querySelector('.rotulo-copiar');
  if (rotulo) rotulo.textContent = 'Copiar link';
}

function limparEstadoCopia() {
  sessaoCopia += 1;
  clearTimeout(temporizadorCopia);
  temporizadorCopia = null;
  restaurarBotaoCopiar();
  if (fallbackEl) fallbackEl.hidden = true;
  if (inputManualEl) inputManualEl.value = '';
  if (statusEl) statusEl.textContent = '';
}

function mostrarCopiaConfirmada() {
  clearTimeout(temporizadorCopia);
  if (fallbackEl) fallbackEl.hidden = true;
  if (botaoCopiarEl) {
    botaoCopiarEl.classList.add('copiado');
    botaoCopiarEl.querySelector('use')?.setAttribute('href', '#i-check');
    const rotulo = botaoCopiarEl.querySelector('.rotulo-copiar');
    if (rotulo) rotulo.textContent = 'Link copiado!';
  }
  if (statusEl) statusEl.textContent = 'Link do estudo de caso copiado';
  temporizadorCopia = setTimeout(() => {
    temporizadorCopia = null;
    restaurarBotaoCopiar();
  }, DURACAO_FEEDBACK_COPIA_MS);
}

function mostrarFallbackCopia(url) {
  clearTimeout(temporizadorCopia);
  temporizadorCopia = null;
  restaurarBotaoCopiar();
  if (fallbackEl && inputManualEl) {
    fallbackEl.hidden = false;
    inputManualEl.value = url;
    inputManualEl.focus();
    inputManualEl.select();
  }
  if (statusEl) statusEl.textContent = 'Copie o link manualmente';
}

async function copiarLinkEstudo() {
  if (!slugAtual || !dialogo?.open) return;
  const slugNoClique = slugAtual;
  const url = montarUrlCanonicaEstudoCaso(slugNoClique, window.location.href);
  if (!url) return;

  const sessao = ++sessaoCopia;

  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error('Clipboard API indisponível');
    }
    await navigator.clipboard.writeText(url);
    if (sessao !== sessaoCopia || !dialogo?.open || slugAtual !== slugNoClique) return;
    mostrarCopiaConfirmada();
  } catch {
    if (sessao !== sessaoCopia || !dialogo?.open || slugAtual !== slugNoClique) return;
    // Fallback manual acessível quando a área de transferência é bloqueada ou ausente.
    mostrarFallbackCopia(url);
  }
}

function devolverFoco(gatilhoRetorno, slugFechado) {
  if (document.querySelector('dialog[open]')) return;
  if (gatilhoRetorno?.isConnected) {
    gatilhoRetorno.focus();
    return;
  }

  if (slugFechado) {
    const botaoAtual = document.querySelector(`[data-estudo="${slugFechado}"]`);
    if (botaoAtual instanceof HTMLElement) {
      botaoAtual.focus();
      return;
    }
  }

  const conteudo = document.getElementById('conteudo');
  if (conteudo) {
    if (!conteudo.hasAttribute('tabindex')) conteudo.setAttribute('tabindex', '-1');
    conteudo.focus();
  }
}

function encerrarEstudo({ restaurarFoco = true } = {}) {
  const slugFechado = slugAtual;
  const gatilhoRetorno = gatilhoOriginal;
  slugAtual = '';
  gatilhoOriginal = null;
  const queryLimpa = atualizarParametroProjeto(window.location.search, null);
  window.history.replaceState(null, '', `${window.location.pathname}${queryLimpa}${window.location.hash}`);
  if (restaurarFoco) devolverFoco(gatilhoRetorno, slugFechado);
}

function reabrirAposDemo(sessaoEsperada, { interrompido = false } = {}) {
  if (sessaoEsperada !== sessaoDialogo || !dialogo || !slugAtual) return;
  if (interrompido || document.querySelector('dialog[open]')) {
    encerrarEstudo({ restaurarFoco: false });
    return;
  }
  document.body.classList.add('estudo-aberto');
  if (!dialogo.open) dialogo.showModal();
  const botaoDemo = dialogo.querySelector('[data-estudo-demo]');
  (botaoDemo ?? dialogo.querySelector('[data-fechar]'))?.focus();
}

function abrirDemoDoEstudo() {
  if (!dialogo || !slugAtual) return;
  const projeto = buscarEstudoDeCasoPorSlug(PROJETOS, slugAtual);
  if (!Array.isArray(projeto?.demos) || projeto.demos.length === 0) return;

  const slugParaDemo = slugAtual;
  const sessaoNoHandoff = sessaoDialogo;
  suspensoParaDemo = true;
  dialogo.close();

  const abriu = abrirDemoPorSlug(slugParaDemo, {
    aoFechar: (estado) => reabrirAposDemo(sessaoNoHandoff, estado),
  });
  if (!abriu) reabrirAposDemo(sessaoNoHandoff);
}

function criarDialogo() {
  dialogo = document.createElement('dialog');
  dialogo.className = 'dialogo dialogo-estudo';
  dialogo.setAttribute('aria-labelledby', 'estudo-titulo');
  dialogo.setAttribute('aria-describedby', 'estudo-contexto');
  dialogo.innerHTML = `
    <div class="dialogo-cabeca estudo-cabeca">
      <div class="estudo-cabeca-texto">
        <div class="estudo-meta"></div>
        <h2 id="estudo-titulo"></h2>
        <p id="estudo-contexto" class="estudo-contexto"></p>
      </div>
      <button type="button" class="botao-icone estudo-fechar" data-fechar aria-label="Fechar estudo de caso" data-dica="Fechar (Esc)">${icone('i-fechar')}</button>
    </div>
    <div class="estudo-corpo" role="region" aria-label="Conteúdo do estudo de caso" tabindex="0"></div>
    <div class="estudo-rodape">
      <div class="estudo-rodape-linha">
        <div class="estudo-acoes"></div>
        <button type="button" class="botao-projeto secundario estudo-copiar" data-copiar-link>
          ${icone('i-copiar')}<span class="rotulo-copiar">Copiar link</span>
        </button>
      </div>
      <div class="estudo-fallback-link" hidden>
        <label for="estudo-url-manual">Copiar link manualmente</label>
        <input id="estudo-url-manual" type="text" readonly>
      </div>
      <div class="estudo-status sr-only" role="status" aria-live="polite"></div>
    </div>`;

  document.body.appendChild(dialogo);
  metaEl = dialogo.querySelector('.estudo-meta');
  tituloEl = dialogo.querySelector('#estudo-titulo');
  contextoEl = dialogo.querySelector('#estudo-contexto');
  corpoEl = dialogo.querySelector('.estudo-corpo');
  acoesEl = dialogo.querySelector('.estudo-acoes');
  botaoCopiarEl = dialogo.querySelector('[data-copiar-link]');
  fallbackEl = dialogo.querySelector('.estudo-fallback-link');
  inputManualEl = dialogo.querySelector('#estudo-url-manual');
  statusEl = dialogo.querySelector('.estudo-status');

  dialogo.querySelector('[data-fechar]').addEventListener('click', () => dialogo.close());
  botaoCopiarEl.addEventListener('click', copiarLinkEstudo);

  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) {
      dialogo.close();
      return;
    }
    if (evento.target.closest('[data-estudo-demo]')) {
      abrirDemoDoEstudo();
    }
  });

  dialogo.addEventListener('close', () => {
    // Evento `close` de `<dialog>` é enfileirado assincronamente: ignora se já foi reaberto.
    if (dialogo.open) return;

    limparEstadoCopia();
    document.body.classList.remove('estudo-aberto');

    if (suspensoParaDemo) {
      suspensoParaDemo = false;
      return;
    }

    encerrarEstudo({ restaurarFoco: true });
  });
}

function preencherDialogo(projeto, slugProjeto) {
  const partesMeta = [];
  const nomeCategoria = CATEGORIAS[projeto.categoria];
  if (nomeCategoria) partesMeta.push(`<span>${escapar(nomeCategoria)}</span>`);
  const dataFormatada = formatarData(projeto.data);
  if (dataFormatada) partesMeta.push(`<span>${escapar(dataFormatada)}</span>`);
  partesMeta.push(criarPapel(projeto));

  metaEl.innerHTML = partesMeta.join('<span class="estudo-sep" aria-hidden="true">·</span>');
  tituloEl.textContent = projeto.titulo ?? '';
  contextoEl.textContent = projeto.contexto ?? '';
  corpoEl.innerHTML = renderizarCorpo(projeto);
  corpoEl.scrollTop = 0;
  acoesEl.innerHTML = renderizarAcoes(projeto, slugProjeto);
}

/**
 * Abre o diálogo de Estudo de Caso para o projeto identificado pelo slug,
 * sincronizando `?projeto=<slug>` na URL (preservando filtros coexistentes)
 * e gerenciando foco acessível (RN02, RN03, RN11, RNF02).
 *
 * @param {string} slugProjeto Slug ou título normalizável do projeto.
 * @param {HTMLElement | null} [gatilho=null] Elemento que disparou a abertura para retorno de foco.
 * @returns {boolean} `true` quando o estudo de caso é aberto; `false` para slug inválido ou sem estudo.
 */
export function abrirEstudoCasoPorSlug(slugProjeto, gatilho = null) {
  const projeto = buscarEstudoDeCasoPorSlug(PROJETOS, slugProjeto);
  if (!projeto) return false;

  if (!dialogo) criarDialogo();

  // Invalida callbacks pendentes de handoff antes de fechar diálogos concorrentes.
  sessaoDialogo += 1;
  document.querySelectorAll('dialog[open]').forEach((outro) => {
    if (outro !== dialogo) outro.close();
  });

  const slugCanonic = obterSlugProjeto(projeto);
  slugAtual = slugCanonic;
  if (gatilho instanceof HTMLElement) {
    gatilhoOriginal = gatilho;
  } else if (!dialogo.open) {
    gatilhoOriginal = null;
  }
  suspensoParaDemo = false;

  limparEstadoCopia();
  preencherDialogo(projeto, slugCanonic);

  const novaQuery = atualizarParametroProjeto(window.location.search, slugCanonic);
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${novaQuery}${window.location.hash}`,
  );

  document.body.classList.add('estudo-aberto');
  if (!dialogo.open) dialogo.showModal();
  dialogo.querySelector('[data-fechar]')?.focus();
  return true;
}

/**
 * Inicializa o listener delegado para gatilhos `[data-estudo]` e processa
 * deep-links `?projeto=<slug>` presentes na URL de entrada com fallback
 * silencioso quando inválidos (RN02). Idempotente.
 *
 * @returns {void}
 */
export function iniciarEstudoCaso() {
  if (iniciado) return;
  iniciado = true;

  document.addEventListener('click', (evento) => {
    const gatilho = evento.target.closest('[data-estudo]');
    if (!gatilho) return;
    abrirEstudoCasoPorSlug(gatilho.dataset.estudo, gatilho);
  });

  const slugInicial = new URLSearchParams(window.location.search).get('projeto');
  if (slugInicial) {
    abrirEstudoCasoPorSlug(slugInicial);
  }
}
