/**
 * Renderização e filtragem de projetos na página inicial (destaques e indicadores)
 * e na página de portfólio (busca, filtros, ordenação e sincronia com a URL).
 */

import { CATEGORIAS, PROJETOS } from '../dados/projetos.js';
import {
  mesclarFiltrosPreservandoProjeto,
  obterSlugProjeto,
  validarEstudoDeCaso,
} from './estudo-caso-logica.js';
import { calcularMetricasProjetos } from './metricas.js';
import { escapar, formatarData, icone, linkSeguro, montarUrlTag, normalizar, slug } from './utils.js';

export const ICONE_DEMO = {
  jogo: 'i-controle',
  site: 'i-controle',
  video: 'i-play',
  terminal: 'i-terminal',
  imagem: 'i-imagem',
};

const SELO_DEMO = {
  jogo: 'Jogável no navegador',
  site: 'Jogável no navegador',
  video: 'Vídeo',
  terminal: 'Execução real',
  imagem: 'Imagem',
};

const porData = (a, b) => b.data.localeCompare(a.data) || a.titulo.localeCompare(b.titulo, 'pt-BR');

// Capa clicável no topo do card: imagem da demonstração ou prévia de terminal.
function criarCapa(projeto, demo, carregamento = 'lazy') {
  const idDemo = slug(projeto.titulo);
  const rotulo = `${demo.rotulo}: ${projeto.titulo}`;
  const acao = `<button type="button" class="capa-acao" data-demo="${idDemo}" aria-label="${escapar(rotulo)}">${icone(ICONE_DEMO[demo.tipo])}${escapar(demo.rotulo)}</button>`;
  const selo = `<span class="capa-selo">${escapar(SELO_DEMO[demo.tipo])}</span>`;

  if (demo.capa) {
    return `<div class="projeto-capa" data-demo="${idDemo}">
            <img src="${linkSeguro(demo.capa)}" alt="" loading="${carregamento}" decoding="async">${selo}${acao}</div>`;
  }

  const linhas = (demo.previa ?? [])
    .map((linha) =>
      linha.startsWith('$ ')
        ? `<span class="p">$</span> <span class="c">${escapar(linha.slice(2))}</span>`
        : escapar(linha),
    )
    .join('\n');

  return `<div class="projeto-capa capa-terminal" data-demo="${idDemo}">
        <span class="mini-barra" aria-hidden="true"><i></i><i></i><i></i></span>
        <code aria-hidden="true">${linhas}<b class="cursor"></b></code>${selo}${acao}</div>`;
}

// Projetos sem demonstração recebem capa tipográfica para manter o ritmo visual da grade.
function criarCapaTipografica(projeto) {
  const rodape = projeto.privado ? 'Código privado' : CATEGORIAS[projeto.categoria];
  return `<div class="capa-tipografica" aria-hidden="true">
        <span>${projeto.tags.slice(0, 3).map(escapar).join(' · ')}</span>
        <strong>${escapar(projeto.titulo)}</strong>
        <span>${escapar(rodape)}</span></div>`;
}

/**
 * Gera o selo HTML do papel de participação do autor em um projeto
 * (`Autor`, `Colaborador` ou `Open source`).
 *
 * @param {{ opensource?: boolean, papel?: string }} projeto Objeto do projeto.
 * @returns {string} Marcação HTML segura do selo de papel.
 */
export function criarPapel(projeto) {
  if (projeto.opensource) {
    return `<span class="projeto-papel opensource">${icone('i-merge')}Open source</span>`;
  }
  if (projeto.papel === 'colaborador') {
    return `<span class="projeto-papel colaborador">${icone('i-pessoas')}Colaborador</span>`;
  }
  return `<span class="projeto-papel">${icone('i-usuario')}Autor</span>`;
}

function criarLinks(projeto) {
  const externo = `${icone('i-externo', 'icone externo')}<span class="sr-only"> (abre em nova aba)</span>`;
  const demo = projeto.demos?.[0];
  const links = [];

  if (demo) {
    links.push(
      `<button type="button" class="botao-projeto" data-demo="${slug(projeto.titulo)}">${icone(ICONE_DEMO[demo.tipo])}${escapar(demo.rotulo)}</button>`,
    );
  }
  if (projeto.demo) {
    // Com demonstração embutida, o link externo assume estilo secundário.
    links.push(
      `<a class="botao-projeto${demo ? ' secundario' : ''}" href="${linkSeguro(projeto.demo)}" target="_blank" rel="noopener noreferrer">${icone('i-play')}${escapar(projeto.demoTexto || 'Ver online')}${externo}</a>`,
    );
  }
  if (validarEstudoDeCaso(projeto.estudoDeCaso).valido) {
    links.push(
      `<button type="button" class="botao-projeto${demo || projeto.demo ? ' secundario' : ''}" data-estudo="${obterSlugProjeto(projeto)}" aria-haspopup="dialog" aria-label="Ler estudo de caso: ${escapar(projeto.titulo)}">${icone('i-camadas')}Estudo de caso</button>`,
    );
  }
  links.push(
    projeto.privado
      ? `<span class="botao-projeto privado" title="Repositório privado da organização">${icone('i-cadeado')}Código privado</span>`
      : `<a class="botao-projeto secundario" href="${linkSeguro(projeto.repo)}" target="_blank" rel="noopener noreferrer">${icone('i-github', 'icone icone-cheio')}${escapar(projeto.repoTexto || 'Código')}${externo}</a>`,
  );

  return links.join('');
}

function criarTags(projeto, termoAtivo = '') {
  const termoNormalizado = normalizar(termoAtivo.trim());
  const itens = projeto.tags
    .map((tag) => {
      const url = montarUrlTag(tag);
      const tagEscapada = escapar(tag);
      if (!url) return `<li><span>${tagEscapada}</span></li>`;
      const ehAtiva = Boolean(termoNormalizado && termoNormalizado === normalizar(tag));
      return `<li class="tag-item"><a class="tag-link${ehAtiva ? ' ativa' : ''}" href="${url}" data-tag="${tagEscapada}" aria-label="Filtrar projetos por ${tagEscapada}"${ehAtiva ? ' aria-current="true"' : ''}>${tagEscapada}</a></li>`;
    })
    .join('');

  return `<ul class="tags" aria-label="Tecnologias">${itens}</ul>`;
}

function criarCard(projeto, nivelTitulo = 'h3', termoAtivo = '') {
  const demo = projeto.demos?.[0];
  const idProjeto = slug(projeto.titulo);
  return `
        <li class="entrada">
            <article class="projeto" aria-labelledby="proj-${idProjeto}">
                ${demo ? criarCapa(projeto, demo) : criarCapaTipografica(projeto)}
                <div class="projeto-meta">
                    <span>${escapar(CATEGORIAS[projeto.categoria])}</span>
                    ${criarPapel(projeto)}
                </div>
                <${nivelTitulo} id="proj-${idProjeto}">${escapar(projeto.titulo)}</${nivelTitulo}>
                <p class="projeto-contexto">${escapar(projeto.contexto)}</p>
                <p class="projeto-descricao">${escapar(projeto.descricao)}</p>
                ${criarTags(projeto, termoAtivo)}
                <div class="projeto-rodape">
                    <div class="projeto-links">${criarLinks(projeto)}</div>
                    <span class="projeto-data" title="Última atividade">${escapar(formatarData(projeto.data))}</span>
                </div>
            </article>
        </li>`;
}

// Destaques da página inicial: capa ampla e texto lateral alternando colunas.
function criarDestaque(projeto, indice, total) {
  const demo = projeto.demos?.[0];
  const idDestaque = slug(projeto.titulo);
  const formatarNumero = (valor) => String(valor).padStart(2, '0');
  return `
        <li class="destaque">
            <div class="destaque-midia revelar-midia">${demo ? criarCapa(projeto, demo) : criarCapaTipografica(projeto)}</div>
            <article class="destaque-info" aria-labelledby="dest-${idDestaque}">
                <span class="destaque-indice" aria-hidden="true"><b>${formatarNumero(indice + 1)}</b> / ${formatarNumero(total)}</span>
                <div class="projeto-meta">
                    <span>${escapar(CATEGORIAS[projeto.categoria])}</span>
                    <span>${escapar(formatarData(projeto.data))}</span>
                </div>
                <h3 id="dest-${idDestaque}">${escapar(projeto.titulo)}</h3>
                <p class="projeto-contexto">${escapar(projeto.contexto)}</p>
                <p class="projeto-descricao">${escapar(projeto.descricao)}</p>
                ${criarTags(projeto)}
                <div class="projeto-links">${criarLinks(projeto)}</div>
            </article>
        </li>`;
}

/**
 * Renderiza os projetos em destaque e atualiza os indicadores numéricos
 * da página inicial usando `calcularMetricasProjetos` (RN08).
 *
 * @returns {void}
 */
export function iniciarInicio() {
  const destaques = document.getElementById('destaques');
  if (destaques) {
    const lista = PROJETOS.filter((projeto) => projeto.destaque).sort(porData);
    destaques.innerHTML = lista.map((projeto, indice) => criarDestaque(projeto, indice, lista.length)).join('');
  }

  const metricas = calcularMetricasProjetos(PROJETOS);
  const valores = {
    total: metricas.total,
    equipe: metricas.equipe,
    linguagens: metricas.linguagens,
    sistemas: metricas.sistemas,
  };

  document.querySelectorAll('[data-numero]').forEach((elemento) => {
    if (elemento.dataset.numero in valores) {
      elemento.textContent = String(valores[elemento.dataset.numero]);
    }
  });
  document.querySelectorAll('[data-total-projetos]').forEach((elemento) => {
    elemento.textContent = String(metricas.total);
  });
}

/**
 * Inicializa a página de portfólio com chips de categoria, busca com debounce,
 * filtros por área/participação/demo, ordenação e sincronização com a URL.
 *
 * @returns {void}
 */
export function iniciarPortfolio() {
  const lista = document.getElementById('lista-projetos');
  if (!lista) return;

  const busca = document.getElementById('busca');
  const ordem = document.getElementById('ordem');
  const status = document.getElementById('status-resultado');
  const limpar = document.getElementById('limpar-filtros');
  const vazio = document.getElementById('vazio');
  const grupoCategoria = document.getElementById('filtro-categoria');
  const grupoPapel = document.getElementById('filtro-papel');
  const botaoDemo = document.getElementById('filtro-demo');

  const contar = (categoria) =>
    PROJETOS.filter((projeto) => categoria === 'todas' || projeto.categoria === categoria).length;

  grupoCategoria.insertAdjacentHTML(
    'beforeend',
    ['todas', ...Object.keys(CATEGORIAS)]
      .map(
        (categoria) =>
          `<button type="button" class="chip" data-valor="${categoria}" aria-pressed="false">${categoria === 'todas' ? 'Todas' : escapar(CATEGORIAS[categoria])} <span class="contador">${contar(categoria)}</span></button>`,
      )
      .join(''),
  );

  const parametros = new URLSearchParams(window.location.search);
  const categoriaParam = parametros.get('categoria');
  const estado = {
    q: parametros.get('q') || '',
    categoria: categoriaParam && Object.hasOwn(CATEGORIAS, categoriaParam) ? categoriaParam : 'todas',
    papel: ['autor', 'colaborador'].includes(parametros.get('papel')) ? parametros.get('papel') : 'todos',
    ordem: parametros.get('ordem') === 'az' ? 'az' : 'recentes',
    demo: parametros.get('demo') === '1',
  };

  const metricas = calcularMetricasProjetos(PROJETOS);
  const contadorDemo = botaoDemo.querySelector('.contador');
  if (contadorDemo) contadorDemo.textContent = String(metricas.comDemo);
  botaoDemo.addEventListener('click', () => {
    estado.demo = !estado.demo;
    renderizar();
  });

  busca.value = estado.q;
  ordem.value = estado.ordem;

  const marcarChips = (grupo, valor) => {
    grupo.querySelectorAll('.chip').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.valor === valor));
    });
  };

  const atualizarURL = () => {
    const queryMesclada = mesclarFiltrosPreservandoProjeto(estado, window.location.search);
    window.history.replaceState(null, '', `${window.location.pathname}${queryMesclada}`);
  };

  function renderizar() {
    const termoAtivo = estado.q.trim();
    const termo = normalizar(termoAtivo);
    let resultado = PROJETOS.filter((projeto) => {
      if (estado.categoria !== 'todas' && projeto.categoria !== estado.categoria) return false;
      if (estado.papel !== 'todos' && projeto.papel !== estado.papel) return false;
      if (estado.demo && !(Array.isArray(projeto.demos) && projeto.demos.length > 0)) return false;
      if (!termo) return true;
      const alvo = normalizar([projeto.titulo, projeto.descricao, projeto.contexto, ...projeto.tags].join(' '));
      return termo.split(/\s+/).every((parte) => alvo.includes(parte));
    });

    resultado = resultado.sort(
      estado.ordem === 'az' ? (a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR') : porData,
    );

    lista.innerHTML = resultado.map((projeto) => criarCard(projeto, 'h2', termoAtivo)).join('');
    vazio.hidden = resultado.length > 0;

    const filtrado = Boolean(
      estado.q || estado.categoria !== 'todas' || estado.papel !== 'todos' || estado.demo,
    );
    botaoDemo.setAttribute('aria-pressed', String(estado.demo));
    limpar.hidden = !filtrado;
    status.innerHTML = filtrado
      ? `Mostrando <strong>${resultado.length}</strong> de ${PROJETOS.length} projetos`
      : `Mostrando todos os <strong>${PROJETOS.length}</strong> projetos`;

    marcarChips(grupoCategoria, estado.categoria);
    marcarChips(grupoPapel, estado.papel);
    atualizarURL();
  }

  grupoCategoria.addEventListener('click', (evento) => {
    const chip = evento.target.closest('.chip');
    if (!chip) return;
    estado.categoria = chip.dataset.valor;
    renderizar();
  });

  grupoPapel.addEventListener('click', (evento) => {
    const chip = evento.target.closest('.chip');
    if (!chip) return;
    estado.papel = chip.dataset.valor;
    renderizar();
  });

  let temporizadorBusca;
  busca.addEventListener('input', () => {
    clearTimeout(temporizadorBusca);
    temporizadorBusca = setTimeout(() => {
      estado.q = busca.value;
      renderizar();
    }, 150);
  });
  busca.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && busca.value) {
      evento.stopPropagation();
      busca.value = '';
      estado.q = '';
      renderizar();
    }
  });

  ordem.addEventListener('change', () => {
    estado.ordem = ordem.value;
    renderizar();
  });

  const definirBuscaLimpa = (termo) => {
    clearTimeout(temporizadorBusca);
    estado.q = termo;
    estado.categoria = 'todas';
    estado.papel = 'todos';
    estado.demo = false;
    busca.value = termo;
    renderizar();
  };

  const limparTudo = () => {
    definirBuscaLimpa('');
    busca.focus();
  };
  limpar.addEventListener('click', limparTudo);
  document.getElementById('limpar-vazio')?.addEventListener('click', limparTudo);

  const aplicarFiltroTag = (tag) => {
    const tagLimpa = typeof tag === 'string' ? tag.trim() : '';
    if (!tagLimpa) return;

    const focoEstavaNaLista = lista.contains(document.activeElement);
    definirBuscaLimpa(tagLimpa);

    if (focoEstavaNaLista) {
      status.setAttribute('tabindex', '-1');
      status.focus({ preventScroll: true });
    }
    if (status.getBoundingClientRect().top < 0) {
      const movimento = document.documentElement.dataset.movimento;
      const reduzido =
        movimento === 'reduzido' ||
        (movimento !== 'completo' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      (lista.closest('.secao-lista') ?? status).scrollIntoView({
        behavior: reduzido ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  // RN07: clique simples em tag filtra in-place sem recarregar; cliques modificados preservam nova aba.
  lista.addEventListener('click', (evento) => {
    if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) {
      return;
    }
    const linkTag = evento.target.closest('a[data-tag]');
    if (!linkTag || !lista.contains(linkTag)) return;
    evento.preventDefault();
    aplicarFiltroTag(linkTag.dataset.tag);
  });

  // Integração com a Paleta de Comandos (F3, RN07): filtra in-place quando já está em portfolio.html.
  document.addEventListener('portfolio:filtrar-tag', (evento) => {
    const tag = typeof evento.detail?.tag === 'string' ? evento.detail.tag.trim() : '';
    if (!tag) return;
    evento.preventDefault();
    aplicarFiltroTag(tag);
  });

  renderizar();
}
