/**
 * Motor puro de busca, indexação, agrupamento e navegação por teclado da
 * Paleta de Comandos (`Ctrl+K`) (F3, RN03, RN05, RN06, RN07, RN11).
 * Sem acesso a `window`, `document` nem `navigator`, executável direto em Node (`node:test`).
 */

import { CERTIFICADOS } from '../dados/certificados.js';
import { PERFIL } from '../dados/perfil.js';
import { CATEGORIAS, PROJETOS } from '../dados/projetos.js';
import { obterSlugProjeto, validarEstudoDeCaso } from './estudo-caso-logica.js';
import { acaoMovimento, linkSeguro, montarUrlTag, normalizar, slug } from './utils.js';

/**
 * Rótulos legíveis de cada categoria exibida na Paleta de Comandos (F3).
 *
 * @type {Readonly<{ acoes: string, projetos: string, tecnologias: string, certificados: string }>}
 */
export const CATEGORIAS_PALETA = Object.freeze({
  acoes: 'Ações rápidas',
  projetos: 'Projetos',
  tecnologias: 'Tecnologias',
  certificados: 'Certificados',
});

const ORDEM_CONSULTA_VAZIA = Object.freeze(['acoes', 'projetos']);
const ORDEM_CONSULTA_ATIVA = Object.freeze(['projetos', 'tecnologias', 'certificados', 'acoes']);
const CATEGORIAS_SUGERIDAS = new Set(ORDEM_CONSULTA_VAZIA);

const ICONE_POR_CATEGORIA_PROJETO = Object.freeze({
  web: 'i-globo',
  sistemas: 'i-terminal',
  jogos: 'i-controle',
  python: 'i-codigo',
});

const ehTextoPreenchido = (valor) => typeof valor === 'string' && valor.trim().length > 0;

function normalizarPalavrasChave(partes) {
  return partes
    .filter(ehTextoPreenchido)
    .map((parte) => normalizar(parte).trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ');
}

function criarItemPaleta(dados) {
  const titulo = dados.titulo.trim();
  return Object.freeze({
    id: dados.id,
    categoria: dados.categoria,
    titulo,
    subtitulo: typeof dados.subtitulo === 'string' ? dados.subtitulo.trim() : '',
    icone: dados.icone,
    atalho: ehTextoPreenchido(dados.atalho) ? dados.atalho.trim() : null,
    destaque: Boolean(dados.destaque),
    palavrasChave: normalizarPalavrasChave(dados.palavrasChave),
    tituloNormalizado: normalizar(titulo).trim(),
    acao: Object.freeze({ ...dados.acao }),
  });
}

function garantirIdUnico(idBase, idsUsados) {
  let candidato = idBase;
  for (let sufixo = 2; idsUsados.has(candidato); sufixo += 1) {
    candidato = `${idBase}-${sufixo}`;
  }
  idsUsados.add(candidato);
  return candidato;
}

function criarAcoesFixas(perfil, idsUsados, movimento) {
  const animacoes = acaoMovimento(movimento);
  const email = ehTextoPreenchido(perfil?.contato?.email) ? perfil.contato.email.trim() : '';
  const specs = [
    ['acao:tema', 'Alternar tema', 'Trocar entre tema escuro e claro', 'i-sol', 'T', true, ['escuro claro dark light aparencia cor'], { tipo: 'comando', comando: 'alternarTema' }],
    ['acao:movimento', animacoes.titulo, 'Efeitos e transições da página', animacoes.icone, 'A', true, ['alternar animacoes movimento reduzido transicoes acessibilidade'], { tipo: 'comando', comando: 'alternarMovimento' }],
    ['acao:email', 'Copiar e-mail', email, 'i-copiar', null, true, ['email contato mensagem', email], { tipo: 'comando', comando: 'copiarEmail' }],
    ['acao:curriculo', 'Abrir currículo', 'Versão imprimível pronta para salvar em PDF', 'i-imprimir', null, true, ['cv pdf imprimir resumo profissional'], { tipo: 'navegar', url: 'curriculo.html' }],
    ['acao:portfolio', 'Ver todos os projetos', 'Explorar portfólio completo com filtros', 'i-camadas', null, true, ['portfolio catalogo trabalhos'], { tipo: 'navegar', url: 'portfolio.html' }],
    ['acao:inicio', 'Ir para Início', 'Voltar para a página principal', 'i-seta', null, false, ['home pagina principal comeco'], { tipo: 'navegar', url: 'index.html' }],
    ['acao:certificados', 'Ver certificados', 'Cursos, eventos e certificações verificáveis', 'i-selo', null, false, ['cursos eventos idiomas verificacao'], { tipo: 'navegar', url: 'certificados.html' }],
    ['acao:biografia', 'Sobre mim', 'Trajetória, linha do tempo e interesses', 'i-usuario', null, false, ['biografia historia linha do tempo perfil'], { tipo: 'navegar', url: 'biografia.html' }],
    ['acao:atalhos', 'Atalhos de teclado', 'Ver todos os atalhos disponíveis no site', 'i-teclado', '?', false, ['ajuda comandos teclas'], { tipo: 'comando', comando: 'abrirAtalhos' }],
  ];

  return specs.map(([id, titulo, subtitulo, icone, atalho, destaque, extras, acao]) =>
    criarItemPaleta({
      id: garantirIdUnico(id, idsUsados),
      categoria: 'acoes',
      titulo,
      subtitulo,
      icone,
      atalho,
      destaque,
      palavrasChave: [titulo, ...extras],
      acao,
    }),
  );
}

function criarAcoesDemoJogavel(projetos, idsUsados) {
  const itens = [];

  for (const projeto of projetos) {
    if (!projeto || typeof projeto !== 'object' || !ehTextoPreenchido(projeto.titulo)) continue;
    const slugProjeto = obterSlugProjeto(projeto);
    if (!slugProjeto || !Array.isArray(projeto.demos)) continue;

    const demoJogavel = projeto.demos.find((d) => d && (d.tipo === 'jogo' || d.tipo === 'site'));
    const srcBruto = ehTextoPreenchido(demoJogavel?.src) ? demoJogavel.src.trim() : '';
    if (!demoJogavel || !srcBruto || linkSeguro(srcBruto) === '#') continue;

    const tituloProjeto = projeto.titulo.trim();
    const ehJogo = demoJogavel.tipo === 'jogo';
    itens.push(
      criarItemPaleta({
        id: garantirIdUnico(`acao:demo:${slugProjeto}`, idsUsados),
        categoria: 'acoes',
        titulo: `Jogar ${tituloProjeto}`,
        subtitulo: ehJogo ? 'Demo jogável em WebAssembly' : 'Demo interativa no navegador',
        icone: ehJogo ? 'i-controle' : 'i-play',
        atalho: null,
        destaque: false,
        palavrasChave: [
          'Jogar', 'demo interativa', demoJogavel.rotulo, tituloProjeto, slugProjeto,
          ...(Array.isArray(projeto.tags) ? projeto.tags : []),
        ],
        acao: { tipo: 'demo', slug: slugProjeto, url: srcBruto },
      }),
    );
  }

  return itens;
}

function indexarProjetos(projetos, idsUsados) {
  const itens = [];

  for (const projeto of projetos) {
    if (!projeto || typeof projeto !== 'object' || !ehTextoPreenchido(projeto.titulo)) continue;
    const slugProjeto = obterSlugProjeto(projeto);
    if (!slugProjeto) continue;

    const temEstudoDeCaso = validarEstudoDeCaso(projeto.estudoDeCaso).valido;
    const listaDemos = Array.isArray(projeto.demos)
      ? projeto.demos.filter((demo) => demo && typeof demo === 'object')
      : [];
    const demoExternaValida =
      ehTextoPreenchido(projeto.demo) && linkSeguro(projeto.demo, { apenasHttps: true }) !== '#';
    const temDemo = listaDemos.length > 0 || demoExternaValida;
    const categoriaLegivel = CATEGORIAS[projeto.categoria] ?? '';
    const rotulosDemos = listaDemos.map((demo) => demo.rotulo).filter(ehTextoPreenchido);
    const urlBase = temEstudoDeCaso
      ? `portfolio.html?projeto=${encodeURIComponent(slugProjeto)}`
      : (montarUrlTag(projeto.titulo) ?? 'portfolio.html');
    const urlSegura = linkSeguro(urlBase);

    // RN03: nunca indexar nem expor `projeto.repo`, preservando sigilo de projetos privados.
    itens.push(
      criarItemPaleta({
        id: garantirIdUnico(`projeto:${slugProjeto}`, idsUsados),
        categoria: 'projetos',
        titulo: projeto.titulo,
        subtitulo: ehTextoPreenchido(projeto.contexto) ? projeto.contexto : categoriaLegivel,
        icone: ICONE_POR_CATEGORIA_PROJETO[projeto.categoria] ?? 'i-camadas',
        atalho: null,
        destaque: Boolean(projeto.destaque),
        palavrasChave: [
          projeto.titulo, slugProjeto, projeto.descricao, projeto.contexto,
          categoriaLegivel, projeto.categoria,
          ...(Array.isArray(projeto.tags) ? projeto.tags : []),
          ...(temDemo ? ['demo', ...rotulosDemos] : []),
          ...(temEstudoDeCaso ? ['estudo de caso'] : []),
        ],
        acao: {
          tipo: 'projeto',
          slug: slugProjeto,
          temEstudoDeCaso,
          temDemo,
          url: urlSegura === '#' ? 'portfolio.html' : urlSegura,
        },
      }),
    );
  }

  return itens;
}

function indexarTecnologias(projetos, idsUsados) {
  const mapaTags = new Map();

  for (const projeto of projetos) {
    if (!projeto || !Array.isArray(projeto.tags)) continue;
    const chavesNoProjeto = new Set();

    for (const tagBruta of projeto.tags) {
      const url = montarUrlTag(tagBruta);
      if (!url) continue;

      const tagLimpa = tagBruta.trim();
      const chave = normalizar(tagLimpa);
      if (!chave || chavesNoProjeto.has(chave)) continue;

      chavesNoProjeto.add(chave);
      const registro = mapaTags.get(chave);
      if (registro) {
        registro.contagem += 1;
      } else {
        mapaTags.set(chave, { tag: tagLimpa, url, contagem: 1 });
      }
    }
  }

  return Array.from(mapaTags.entries())
    .sort(([, a], [, b]) => b.contagem - a.contagem || a.tag.localeCompare(b.tag, 'pt-BR'))
    .map(([chave, info]) => {
      const subtitulo = info.contagem === 1 ? '1 projeto' : `${info.contagem} projetos`;
      return criarItemPaleta({
        id: garantirIdUnico(`tecnologia:${chave}`, idsUsados),
        categoria: 'tecnologias',
        titulo: info.tag,
        subtitulo,
        icone: 'i-codigo',
        atalho: null,
        destaque: false,
        palavrasChave: [info.tag, 'tecnologia stack tag', subtitulo],
        acao: { tipo: 'tecnologia', tag: info.tag, url: info.url },
      });
    });
}

function indexarCertificados(certificados, idsUsados) {
  const itens = [];

  for (const certificado of certificados) {
    if (!certificado || typeof certificado !== 'object' || !ehTextoPreenchido(certificado.titulo)) {
      continue;
    }

    const emissores = Array.isArray(certificado.emissores)
      ? certificado.emissores.filter(ehTextoPreenchido)
      : [];
    const cursosTitulos = Array.isArray(certificado.cursos)
      ? certificado.cursos.map((curso) => curso?.titulo).filter(ehTextoPreenchido)
      : [];
    const subtitulo = ehTextoPreenchido(certificado.emissor)
      ? certificado.emissor
      : emissores.join(' · ');

    // RN05: indexa apenas metadados públicos permitidos, sem jamais expor caminhos locais.
    itens.push(
      criarItemPaleta({
        id: garantirIdUnico(`certificado:${slug(certificado.titulo) || 'item'}`, idsUsados),
        categoria: 'certificados',
        titulo: certificado.titulo,
        subtitulo,
        icone: 'i-selo',
        atalho: null,
        destaque: Boolean(certificado.destaque),
        palavrasChave: [
          certificado.titulo, certificado.emissor, ...emissores,
          certificado.detalhe, ...cursosTitulos, 'certificado',
        ],
        acao: { tipo: 'certificado', url: 'certificados.html' },
      }),
    );
  }

  return itens;
}

function calcularPontuacao(item, consultaNormalizada, tokens) {
  const titulo = item.tituloNormalizado;
  if (titulo === consultaNormalizada) return 400;
  if (titulo.startsWith(consultaNormalizada)) return 300;
  if (titulo.includes(consultaNormalizada)) return 200;
  if (tokens.length > 1 && tokens.every((token) => titulo.includes(token))) return 100;
  return 0;
}

/**
 * Constrói o índice unificado e imutável da Paleta de Comandos a partir dos
 * catálogos de projetos, certificados e dados do perfil (F3, RN03, RN05, RN06, RN07, RN11).
 *
 * @param {{ projetos?: object[], certificados?: object[], perfil?: object, movimento?: string }} [opcoes={}] Fontes e modo de movimento atual (padrão completo).
 * @returns {readonly object[]} Lista imutável de itens indexados prontos para busca.
 */
export function criarIndicePaleta(opcoes = {}) {
  const { projetos = PROJETOS, certificados = CERTIFICADOS, perfil = PERFIL } = opcoes ?? {};
  const listaProjetos = Array.isArray(projetos) ? projetos : [];
  const listaCertificados = Array.isArray(certificados) ? certificados : [];
  const idsUsados = new Set();

  return Object.freeze([
    ...criarAcoesFixas(perfil, idsUsados, opcoes?.movimento ?? 'completo'),
    ...criarAcoesDemoJogavel(listaProjetos, idsUsados),
    ...indexarProjetos(listaProjetos, idsUsados),
    ...indexarTecnologias(listaProjetos, idsUsados),
    ...indexarCertificados(listaCertificados, idsUsados),
  ]);
}

/**
 * Filtra e ranqueia itens do índice da Paleta de Comandos com busca normalizada
 * sem acentos/maiúsculas e suporte a múltiplos tokens; para consulta vazia,
 * devolve apenas as sugestões iniciais em destaque (F3, RN06).
 *
 * @param {readonly object[]} indice Índice produzido por `criarIndicePaleta`.
 * @param {unknown} consulta Texto digitado pelo visitante.
 * @returns {object[]} Lista ordenada de itens correspondentes (vazia quando não há match).
 */
export function buscarNaPaleta(indice, consulta) {
  if (!Array.isArray(indice)) return [];

  const textoBruto = typeof consulta === 'string' ? consulta.trim() : '';
  if (!textoBruto) {
    return indice.filter(
      (item) => item && item.destaque === true && CATEGORIAS_SUGERIDAS.has(item.categoria),
    );
  }

  const consultaNormalizada = normalizar(textoBruto).trim().replace(/\s+/g, ' ');
  const tokens = consultaNormalizada.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  return indice
    .filter(
      (item) =>
        item &&
        typeof item.palavrasChave === 'string' &&
        tokens.every((token) => item.palavrasChave.includes(token)),
    )
    .map((item, posicaoOriginal) => ({
      item,
      pontuacao: calcularPontuacao(item, consultaNormalizada, tokens),
      posicaoOriginal,
    }))
    .sort((a, b) => {
      if (b.pontuacao !== a.pontuacao) return b.pontuacao - a.pontuacao;
      if (a.item.destaque !== b.item.destaque) return a.item.destaque ? -1 : 1;
      return a.posicaoOriginal - b.posicaoOriginal;
    })
    .map((entrada) => entrada.item);
}

/**
 * Agrupa resultados da Paleta por categoria na ordem apropriada para estado
 * inicial (`['acoes', 'projetos']`) ou busca ativa
 * (`['projetos', 'tecnologias', 'certificados', 'acoes']`), omitindo grupos vazios (F3).
 *
 * @param {readonly object[]} itens Itens filtrados pela busca da paleta.
 * @param {{ consultaVazia?: boolean }} [opcoes={}] Define se a consulta atual está vazia.
 * @returns {Array<{ categoria: string, rotulo: string, itens: object[] }>} Grupos não vazios ordenados.
 */
export function agruparResultadosPaleta(itens, opcoes = {}) {
  if (!Array.isArray(itens) || itens.length === 0) return [];

  const { consultaVazia = false } = opcoes ?? {};
  const ordem = consultaVazia ? ORDEM_CONSULTA_VAZIA : ORDEM_CONSULTA_ATIVA;
  const mapa = new Map(ordem.map((categoria) => [categoria, []]));

  for (const item of itens) {
    const lista = mapa.get(item?.categoria);
    if (lista) lista.push(item);
  }

  return ordem
    .filter((categoria) => mapa.get(categoria).length > 0)
    .map((categoria) => ({
      categoria,
      rotulo: CATEGORIAS_PALETA[categoria],
      itens: mapa.get(categoria),
    }));
}

/**
 * Calcula o próximo índice ativo na lista linear de opções da Paleta de Comandos
 * para navegação por teclado (`baixo`, `cima`, `inicio`, `fim`), ciclando nas bordas (F3).
 *
 * @param {number} atual Índice ativo atual (ou `-1` quando nenhum item está selecionado).
 * @param {'baixo' | 'cima' | 'inicio' | 'fim'} direcao Direção de navegação solicitada.
 * @param {number} total Quantidade total de opções renderizadas.
 * @returns {number} Próximo índice válido ou `-1` quando `total <= 0`.
 */
export function calcularProximoIndice(atual, direcao, total) {
  if (typeof total !== 'number' || !Number.isInteger(total) || total <= 0) return -1;
  if (direcao === 'inicio') return 0;
  if (direcao === 'fim') return total - 1;

  const atualValido = Number.isInteger(atual) && atual >= 0 && atual < total;
  if (direcao === 'baixo') return atualValido ? (atual + 1) % total : 0;
  if (direcao === 'cima') return atualValido ? (atual - 1 + total) % total : total - 1;
  return atualValido ? atual : 0;
}
