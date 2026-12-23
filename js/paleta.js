/**
 * Componente UI acessível da Paleta de Comandos global (`Ctrl+K` / `⌘K`):
 * busca instantânea agrupada, navegação integral por teclado (`↑`/`↓`/`Home`/`End`/`Enter`/`Esc`),
 * execução de comandos/rotas/estudos/demos e coordenação segura de foco entre diálogos
 * (F3, RN06, RN07, RN11, RNF02, RNF07).
 */

import { PERFIL } from '../dados/perfil.js';
import {
  agruparResultadosPaleta,
  buscarNaPaleta,
  calcularProximoIndice,
  criarIndicePaleta,
} from './paleta-logica.js';
import { escapar, icone, linkSeguro } from './utils.js';

const DIRECOES_TECLADO = Object.freeze({
  ArrowDown: 'baixo',
  ArrowUp: 'cima',
  Home: 'inicio',
  End: 'fim',
});

let indice = null;
let dialogo = null;
let entradaEl = null;
let botaoLimparEl = null;
let listaEl = null;
let vazioEl = null;
let statusEl = null;
let opcoesRenderizadas = [];
let indiceAtivo = -1;
let gatilhoOriginal = null;
let handoffDialogo = false;
let sessaoDialogo = 0;
let iniciado = false;
let acoesRegistradas = {};

function ehPlataformaApple() {
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
}

function navegarSeguro(urlBruta) {
  if (typeof urlBruta !== 'string') return;
  const limpa = urlBruta.trim();
  if (!limpa || linkSeguro(limpa) === '#') return;
  fecharPaleta();
  window.location.assign(limpa);
}

async function copiarEmailPerfil() {
  if (typeof acoesRegistradas.copiarEmail === 'function') {
    await acoesRegistradas.copiarEmail();
    return;
  }
  const email = PERFIL?.contato?.email ?? '';
  if (!email) return;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard API indisponível');
    await navigator.clipboard.writeText(email);
    acoesRegistradas.avisar?.('E-mail copiado para a área de transferência');
  } catch {
    // Sem permissão de área de transferência, exibe o e-mail para cópia manual.
    acoesRegistradas.avisar?.(`Copie manualmente: ${email}`, 'i-email');
  }
}

function renderizarOpcaoHtml(item, indiceLinear) {
  const subtitulo = item.subtitulo ? `<span class="paleta-item-subtitulo">${escapar(item.subtitulo)}</span>` : '';
  const atalho = item.atalho
    ? `<span class="paleta-item-meta"><kbd class="paleta-item-atalho">${escapar(item.atalho)}</kbd></span>`
    : '';
  return `<div id="paleta-opcao-${indiceLinear}" class="paleta-item" role="option" aria-selected="false" data-paleta-indice="${indiceLinear}">
    <span class="paleta-item-icone" aria-hidden="true">${icone(item.icone || 'i-seta')}</span>
    <span class="paleta-item-corpo"><span class="paleta-item-titulo">${escapar(item.titulo)}</span>${subtitulo}</span>
    ${atalho}
  </div>`;
}

function atualizarSelecao(novoIndice, { rolar = false } = {}) {
  if (!listaEl || !entradaEl) return;
  if (indiceAtivo >= 0) {
    listaEl.querySelector(`#paleta-opcao-${indiceAtivo}`)?.setAttribute('aria-selected', 'false');
  }
  if (novoIndice >= 0 && novoIndice < opcoesRenderizadas.length) {
    indiceAtivo = novoIndice;
    const idOpcao = `paleta-opcao-${indiceAtivo}`;
    const opcaoEl = listaEl.querySelector(`#${idOpcao}`);
    opcaoEl?.setAttribute('aria-selected', 'true');
    entradaEl.setAttribute('aria-activedescendant', idOpcao);
    if (rolar) opcaoEl?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    return;
  }
  indiceAtivo = -1;
  entradaEl.removeAttribute('aria-activedescendant');
}

function atualizarStatus(total, consultaVazia) {
  if (!statusEl) return;
  if (total === 0) {
    statusEl.textContent = 'Nenhum resultado encontrado';
  } else if (consultaVazia) {
    statusEl.textContent = `Sugestões: ${total} ${total === 1 ? 'item' : 'itens'}`;
  } else {
    statusEl.textContent = `${total} ${total === 1 ? 'resultado encontrado' : 'resultados encontrados'}`;
  }
}

function renderizarResultados(consultaBruta) {
  if (!listaEl || !vazioEl || !entradaEl || !botaoLimparEl) return;
  indice ??= criarIndicePaleta({ movimento: document.documentElement.dataset.movimento });
  const texto = String(consultaBruta ?? '');
  const consultaVazia = texto.trim().length === 0;
  botaoLimparEl.hidden = texto.length === 0;

  const grupos = agruparResultadosPaleta(buscarNaPaleta(indice, texto), { consultaVazia });
  opcoesRenderizadas = [];
  indiceAtivo = -1;

  if (grupos.length === 0) {
    listaEl.innerHTML = '';
    listaEl.hidden = true;
    vazioEl.hidden = false;
    entradaEl.setAttribute('aria-expanded', 'false');
    entradaEl.removeAttribute('aria-activedescendant');
    atualizarStatus(0, consultaVazia);
    return;
  }

  let cursor = 0;
  listaEl.innerHTML = grupos
    .map((grupo) => {
      const idGrupo = `paleta-grupo-${escapar(grupo.categoria)}`;
      const opcoesHtml = grupo.itens
        .map((item) => {
          opcoesRenderizadas.push(item);
          return renderizarOpcaoHtml(item, cursor++);
        })
        .join('');
      return `<div class="paleta-grupo" role="group" aria-labelledby="${idGrupo}">
        <div id="${idGrupo}" class="paleta-grupo-titulo" role="presentation">${escapar(grupo.rotulo)}</div>
        ${opcoesHtml}
      </div>`;
    })
    .join('');

  listaEl.hidden = false;
  vazioEl.hidden = true;
  entradaEl.setAttribute('aria-expanded', 'true');
  atualizarSelecao(0, { rolar: false });
  atualizarStatus(opcoesRenderizadas.length, consultaVazia);
}

function limparConsulta() {
  if (!entradaEl) return;
  entradaEl.value = '';
  renderizarResultados('');
  entradaEl.focus();
}

async function abrirDialogoDinamico(caminhoModulo, nomeFuncao, slugDestino) {
  const sessao = sessaoDialogo;
  handoffDialogo = true;
  fecharPaleta();
  try {
    const modulo = await import(caminhoModulo);
    if (sessao !== sessaoDialogo || document.querySelector('dialog[open]')) return true;
    return Boolean(modulo[nomeFuncao]?.(slugDestino));
  } catch {
    // Fallback para navegação direta quando o import dinâmico falha.
    return false;
  }
}

async function executarComando(comando) {
  if (comando === 'abrirAtalhos') handoffDialogo = true;
  fecharPaleta();
  if (comando === 'alternarTema') acoesRegistradas.alternarTema?.();
  else if (comando === 'alternarMovimento') acoesRegistradas.alternarMovimento?.();
  else if (comando === 'copiarEmail') await copiarEmailPerfil();
  else if (comando === 'abrirAtalhos') acoesRegistradas.abrirAtalhos?.();
}

async function executarItem(item) {
  const acao = item?.acao;
  if (!acao) return;

  if (acao.tipo === 'comando') {
    await executarComando(acao.comando);
    return;
  }
  if (acao.tipo === 'tecnologia') {
    if (document.getElementById('lista-projetos') && document.getElementById('busca')) {
      fecharPaleta();
      const eventoFiltro = new CustomEvent('portfolio:filtrar-tag', {
        detail: { tag: acao.tag },
        bubbles: true,
        cancelable: true,
      });
      if (!document.dispatchEvent(eventoFiltro)) return;
    }
    navegarSeguro(acao.url);
    return;
  }

  const paginaComProjetos = Boolean(
    document.getElementById('destaques') || document.getElementById('lista-projetos'),
  );
  if (acao.tipo === 'projeto') {
    const podeAbrirAqui =
      acao.temEstudoDeCaso && (Boolean(document.querySelector('[data-estudo]')) || paginaComProjetos);
    if (podeAbrirAqui && (await abrirDialogoDinamico('./estudo-caso.js', 'abrirEstudoCasoPorSlug', acao.slug))) {
      return;
    }
    navegarSeguro(acao.url);
    return;
  }
  if (acao.tipo === 'demo') {
    if (paginaComProjetos && (await abrirDialogoDinamico('./demos.js', 'abrirDemoPorSlug', acao.slug))) return;
    navegarSeguro(acao.url);
    return;
  }
  if (acao.tipo === 'navegar' || acao.tipo === 'certificado') navegarSeguro(acao.url);
}

function tratarTecladoEntrada(evento) {
  if (evento.key === 'Escape') {
    evento.preventDefault();
    fecharPaleta();
    return;
  }
  const direcao = DIRECOES_TECLADO[evento.key];
  if (direcao) {
    evento.preventDefault();
    atualizarSelecao(calcularProximoIndice(indiceAtivo, direcao, opcoesRenderizadas.length), { rolar: true });
    return;
  }
  if (evento.key === 'Enter') {
    evento.preventDefault();
    if (indiceAtivo >= 0 && opcoesRenderizadas[indiceAtivo]) executarItem(opcoesRenderizadas[indiceAtivo]);
  }
}

function garantirDialogo() {
  if (dialogo && document.body.contains(dialogo)) return dialogo;

  dialogo = document.createElement('dialog');
  dialogo.id = 'paleta';
  dialogo.className = 'dialogo dialogo-paleta';
  dialogo.setAttribute('aria-labelledby', 'paleta-titulo');
  dialogo.innerHTML = `
    <h2 id="paleta-titulo" class="sr-only">Paleta de comandos e busca global</h2>
    <div class="paleta-cabeca">
      ${icone('i-busca', 'icone paleta-icone-busca')}
      <label for="paleta-entrada" class="sr-only">Buscar projetos, tecnologias, certificados ou ações</label>
      <input id="paleta-entrada" class="paleta-entrada" type="text" inputmode="search" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="paleta-lista" placeholder="Buscar projetos, tecnologias, certificados ou ações…" autocomplete="off" spellcheck="false" enterkeyhint="go">
      <button type="button" class="paleta-limpar" aria-label="Limpar busca" hidden>Limpar</button>
      <button type="button" class="botao-icone paleta-fechar" data-fechar aria-label="Fechar paleta de comandos" data-dica="Fechar (Esc)">${icone('i-fechar')}</button>
    </div>
    <div id="paleta-lista" class="paleta-lista" role="listbox" aria-label="Resultados da paleta de comandos"></div>
    <div class="paleta-vazio" hidden>
      <p class="paleta-vazio-titulo">Nenhum resultado encontrado</p>
      <p class="paleta-vazio-texto">Tente buscar por outra tecnologia, projeto, certificado ou ação rápida.</p>
      <button type="button" class="paleta-limpar-vazio">Limpar busca</button>
    </div>
    <div class="paleta-rodape">
      <span class="paleta-dicas" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> navegar · <kbd>Enter</kbd> abrir · <kbd>Esc</kbd> fechar</span>
      <p id="paleta-status" role="status" aria-live="polite"></p>
    </div>`;

  document.body.appendChild(dialogo);
  entradaEl = dialogo.querySelector('#paleta-entrada');
  botaoLimparEl = dialogo.querySelector('.paleta-limpar');
  listaEl = dialogo.querySelector('#paleta-lista');
  vazioEl = dialogo.querySelector('.paleta-vazio');
  statusEl = dialogo.querySelector('#paleta-status');

  entradaEl.addEventListener('input', () => renderizarResultados(entradaEl.value));
  entradaEl.addEventListener('keydown', tratarTecladoEntrada);
  botaoLimparEl.addEventListener('click', limparConsulta);
  dialogo.querySelector('.paleta-limpar-vazio').addEventListener('click', limparConsulta);
  dialogo.querySelector('[data-fechar]').addEventListener('click', fecharPaleta);

  listaEl.addEventListener('pointermove', (evento) => {
    if (evento.pointerType !== 'mouse') return;
    const opcao = evento.target.closest('[data-paleta-indice]');
    const idx = opcao ? Number(opcao.dataset.paletaIndice) : -1;
    if (Number.isInteger(idx) && idx >= 0 && idx !== indiceAtivo) atualizarSelecao(idx, { rolar: false });
  });
  listaEl.addEventListener('mousedown', (evento) => {
    if (evento.target.closest('[data-paleta-indice]')) evento.preventDefault();
  });
  listaEl.addEventListener('click', (evento) => {
    const opcao = evento.target.closest('[data-paleta-indice]');
    const idx = opcao ? Number(opcao.dataset.paletaIndice) : -1;
    if (Number.isInteger(idx) && opcoesRenderizadas[idx]) executarItem(opcoesRenderizadas[idx]);
  });

  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) fecharPaleta();
  });
  dialogo.addEventListener('close', () => {
    // Evento `close` de `<dialog>` é assíncrono: ignora se já foi reaberto.
    if (dialogo.open) return;
    document.body.classList.remove('paleta-aberta');
    const eraHandoff = handoffDialogo;
    const retorno = gatilhoOriginal;
    handoffDialogo = false;
    gatilhoOriginal = null;
    if (eraHandoff || document.querySelector('dialog[open]')) return;
    if (retorno?.isConnected && !retorno.closest('dialog:not([open])')) {
      retorno.focus();
      return;
    }
    document.getElementById('botao-paleta')?.focus();
  });

  return dialogo;
}

/**
 * Abre o diálogo da Paleta de Comandos, fechando menu mobile ou qualquer outro
 * `<dialog>` aberto para evitar empilhamento e movendo foco imediato ao campo
 * de busca (F3, RN06, RNF02).
 *
 * @param {HTMLElement | null} [gatilho=null] Elemento que disparou a abertura para retorno de foco.
 * @returns {void}
 */
export function abrirPaleta(gatilho = null) {
  garantirDialogo();
  sessaoDialogo += 1;
  handoffDialogo = false;

  const candidato = gatilho instanceof HTMLElement ? gatilho : document.activeElement;
  gatilhoOriginal = candidato instanceof HTMLElement && !candidato.closest('dialog, #menu.aberto') ? candidato : null;

  acoesRegistradas.fecharMenu?.();
  document.querySelectorAll('dialog[open]').forEach((outro) => {
    if (outro !== dialogo) outro.close('interrompido');
  });

  entradaEl.value = '';
  renderizarResultados('');
  document.body.classList.add('paleta-aberta');
  if (!dialogo.open) dialogo.showModal();
  entradaEl.focus();
  listaEl.scrollTop = 0;
}

/**
 * Fecha o diálogo da Paleta de Comandos quando estiver aberto (F3, RNF02).
 *
 * @returns {void}
 */
export function fecharPaleta() {
  if (dialogo?.open) dialogo.close();
}

/**
 * Inicializa a Paleta de Comandos global: cria o diálogo associado a `#paleta`,
 * adapta o rótulo do atalho para macOS/Apple, vincula gatilhos clicáveis e
 * registra o atalho global `Ctrl+K` / `⌘K`. Idempotente (F3, RN06, RNF02).
 *
 * @param {{ alternarTema?: () => void, alternarMovimento?: () => void, abrirAtalhos?: () => void, fecharMenu?: () => void, avisar?: (mensagem: string, iconeId?: string, duracao?: number) => void, copiarEmail?: () => Promise<void> | void }} [acoes={}] Callbacks globais fornecidos por `js/comum.js`.
 * @returns {void}
 */
export function iniciarPaleta(acoes = {}) {
  acoesRegistradas = { ...acoesRegistradas, ...(acoes ?? {}) };
  if (iniciado) return;
  iniciado = true;

  garantirDialogo();
  document.addEventListener('mudancamovimento', () => {
    indice = null;
    if (dialogo.open) renderizarResultados(entradaEl.value);
  });
  if (ehPlataformaApple()) {
    const botaoTopo = document.getElementById('botao-paleta');
    const atalhoEl = botaoTopo?.querySelector('.paleta-atalho');
    if (atalhoEl) atalhoEl.textContent = '⌘K';
    if (botaoTopo) botaoTopo.dataset.dica = 'Comandos (⌘K)';
  }

  document.addEventListener('click', (evento) => {
    const gatilho = evento.target.closest('#botao-paleta, [data-abrir-paleta]');
    if (gatilho) abrirPaleta(gatilho instanceof HTMLElement ? gatilho : null);
  });

  document.addEventListener('keydown', (evento) => {
    if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && !evento.shiftKey && evento.key.toLowerCase() === 'k') {
      evento.preventDefault();
      if (dialogo?.open) fecharPaleta();
      else abrirPaleta(document.activeElement instanceof HTMLElement ? document.activeElement : null);
    }
  });
}
