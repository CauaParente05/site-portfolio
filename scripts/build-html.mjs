/**
 * Script de build estático que monta as páginas HTML na raiz a partir dos parciais
 * em `src/parciais/` e conteúdos em `src/paginas/`, injetando métricas exatas de
 * `dados/` e `js/metricas.js` em LF normalizado (RN08, RN09, RN12).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { PERFIL } from '../dados/perfil.js';
import {
  montarDadosCurriculo,
  renderizarCabecalhoCurriculoHtml,
  renderizarCorpoCurriculoHtml,
  renderizarSeloDisponibilidadeHtml,
} from '../js/curriculo-logica.js';
import { calcularTodasMetricas } from '../js/metricas.js';
import { renderizarDestaques, renderizarProjetos } from '../js/projetos.js';
import { renderizarCertificadosInicio } from '../js/certificados.js';
import { escapar } from '../js/utils.js';
import { ESTILOS_COMUNS, PAGINAS } from './paginas-config.mjs';
import {
  DATA_ULTIMA_ATUALIZACAO,
  montarArquivosSeo,
  renderizarMetaSeoHtml,
  validarMetadadosPagina,
} from './seo.mjs';

export { ESTILOS_COMUNS, PAGINAS };

const DIRETORIO_RAIZ_PADRAO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMENTARIO_GERADO =
  '<!-- Gerado por scripts/build-html.mjs a partir de src/ — edite os templates em src/ e rode npm run build. -->';
const REGEX_PLACEHOLDER_RESIDUAL = /\{\{[^{}]+\}\}/g;

const PLACEHOLDERS_ROTA_ATIVA = {
  inicio: 'ATIVO_INICIO',
  portfolio: 'ATIVO_PORTFOLIO',
  certificados: 'ATIVO_CERTIFICADOS',
  biografia: 'ATIVO_BIOGRAFIA',
  curriculo: 'ATIVO_CURRICULO',
};

/**
 * Normaliza quebras de linha CRLF (`\r\n`) e CR (`\r`) para LF (`\n`) (RN12).
 *
 * @param {string} texto Conteúdo textual de entrada.
 * @returns {string} Texto com todas as quebras de linha em LF.
 */
export function normalizarLF(texto) {
  return String(texto).replace(/\r\n?/g, '\n');
}

function lerTemplate(caminhoArquivo) {
  return normalizarLF(fs.readFileSync(caminhoArquivo, 'utf8')).trimEnd();
}

const CSS_COMUM = 'css/site.min.css';

// Mantenha a ordem da cascata e a pasta original para preservar os URLs relativos.
// Compacte apenas comentários e espaços fora de strings (inclusive SVGs em data URLs).
function montarCssComum(raiz) {
  const css = ESTILOS_COMUNS.map(arquivo => lerTemplate(path.join(raiz, arquivo))).join('\n');
  const tokens = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\*[^]*?\*\/|\s+/g;
  const compacto = css.replace(tokens, (token, literal) => literal ?? (token.startsWith('/*') ? '' : ' '));
  return '/* Gerado por npm run build. Edite as folhas em css/. */\n' + compacto.trim() + '\n';
}

function renderizarEstilos(estilos) {
  return estilos.map((href) => `<link rel="stylesheet" href="${href}">`).join('\n    ');
}

function renderizarScripts(scripts) {
  return scripts
    .map((item) => {
      if (typeof item === 'string') {
        return `    <script src="${item}"></script>`;
      }
      const atributoTipo = item.module ? ' type="module"' : '';
      return `    <script${atributoTipo} src="${item.src}"></script>`;
    })
    .join('\n');
}

function aplicarPlaceholders(template, valores) {
  let resultado = template;
  for (const [chave, valor] of Object.entries(valores)) {
    resultado = resultado.replaceAll(`{{${chave}}}`, String(valor));
  }
  return resultado;
}

function montarPaginaIndividual(pagina, contexto) {
  const { parciais, diretorioPaginas, perfil, numeros, dadosCurriculo, estilos, urlBase } = contexto;
  validarMetadadosPagina(pagina);
  const conteudoPagina = lerTemplate(path.join(diretorioPaginas, pagina.arquivoTemplate));
  const estilosPagina = [...estilos, ...(pagina.estilosExtra ?? [])];

  const valoresHead = {
    TITULO: escapar(pagina.titulo),
    DESCRICAO: escapar(pagina.descricao),
    SEO_META: renderizarMetaSeoHtml(pagina, { urlBase, perfil }),
    ESTILOS: renderizarEstilos(estilosPagina),
    // No catálogo a capa é o LCP. Deixe o CSS solicitar a fonte sem disputar o preload.
    PRELOAD_FONTE: pagina.rotaAtiva === 'portfolio'
      ? ''
      : '    <link rel="preload" href="assets/geist.woff2" as="font" type="font/woff2" crossorigin>\n',
    HEAD_EXTRA: pagina.headExtra ? `${normalizarLF(pagina.headExtra).trimEnd()}\n` : '',
  };

  const valoresCabecalho = { LINK_CONTATO: pagina.rotaAtiva === 'inicio' ? '#contato' : 'index.html#contato' };
  for (const [rota, chavePlaceholder] of Object.entries(PLACEHOLDERS_ROTA_ATIVA)) {
    valoresCabecalho[chavePlaceholder] = pagina.rotaAtiva === rota ? ' aria-current="page"' : '';
  }

  const valoresConteudo = {
    DESTAQUES: pagina.rotaAtiva === 'inicio' ? renderizarDestaques() : '',
    CERTIFICADOS_DESTAQUE: pagina.rotaAtiva === 'inicio' ? renderizarCertificadosInicio() : '',
    PROJETOS: pagina.rotaAtiva === 'portfolio' ? renderizarProjetos() : '',
    METRICA_PROJETOS_TOTAL: numeros.total,
    METRICA_PROJETOS_EQUIPE: numeros.equipe,
    METRICA_PROJETOS_COM_DEMO: numeros.comDemo,
    METRICA_CERTIFICADOS_TOTAL: numeros.certificados,
    METRICA_CERTIFICADOS_HORAS: numeros.horas,
    METRICA_CERTIFICADOS_EMISSORES: numeros.emissores,
    SELO_DISPONIBILIDADE_HERO: renderizarSeloDisponibilidadeHtml(perfil.disponibilidade, { atrasoMs: 310 }),
    SELO_DISPONIBILIDADE_CONTATO: renderizarSeloDisponibilidadeHtml(perfil.disponibilidade),
    PERFIL_EMAIL: escapar(perfil?.contato?.email ?? ''),
    CV_CABECALHO: renderizarCabecalhoCurriculoHtml(dadosCurriculo),
    CV_CORPO: renderizarCorpoCurriculoHtml(dadosCurriculo),
  };

  const head = aplicarPlaceholders(parciais.head, valoresHead);
  const cabecalho = aplicarPlaceholders(parciais.cabecalho, valoresCabecalho);
  const main = aplicarPlaceholders(conteudoPagina, valoresConteudo).replace(/[ \t]+$/gm, '');
  const rodape = aplicarPlaceholders(parciais.rodape, { ANO_RODAPE: perfil.anoRodape });
  const scripts = renderizarScripts(pagina.scripts);

  const html = normalizarLF(
    [
      '<!DOCTYPE html>',
      COMENTARIO_GERADO,
      '<html lang="pt-BR" data-tema="escuro">',
      head,
      '<body>',
      cabecalho,
      '',
      main,
      '',
      rodape,
      '',
      parciais.atalhos,
      '',
      scripts,
      '</body>',
      '</html>',
      '',
    ].join('\n')
  );

  const residuais = html.match(REGEX_PLACEHOLDER_RESIDUAL);
  if (residuais && residuais.length > 0) {
    const unicos = [...new Set(residuais)].join(', ');
    throw new Error(
      `build-html: placeholder(s) não substituído(s) em "${pagina.arquivoSaida}": ${unicos}`
    );
  }

  return html;
}

function validarUnicidadeMetadados(paginas) {
  const titulos = new Set();
  const descricoes = new Set();

  for (const pagina of paginas) {
    validarMetadadosPagina(pagina);
    if (pagina.indexavel === false) {
      continue;
    }

    const titulo = pagina.titulo.trim();
    const descricao = pagina.descricao.trim();
    if (titulos.has(titulo)) {
      throw new Error(`SEO inválido: título duplicado "${titulo}" em "${pagina.arquivoSaida}".`);
    }
    if (descricoes.has(descricao)) {
      throw new Error(`SEO inválido: descrição duplicada em "${pagina.arquivoSaida}".`);
    }
    titulos.add(titulo);
    descricoes.add(descricao);
  }
}

/**
 * Monta em memória o HTML final em LF de todas as rotas configuradas a partir dos
 * templates em `src/parciais/` e `src/paginas/`, injetando `PERFIL`, métricas e SEO (RN08, RN09, RN12, RNF05).
 *
 * @param {{ diretorioRaiz?: string, perfil?: typeof PERFIL, metricas?: ReturnType<typeof calcularTodasMetricas>, paginas?: typeof PAGINAS, estilos?: string[], urlBase?: string }} [opcoes={}] Opções de montagem.
 * @returns {Map<string, string>} Mapa `arquivoSaida -> html` normalizado em LF.
 * @throws {Error} Quando algum template está ausente, mantém placeholders `{{...}}` ou viola regras SEO.
 */
export function montarHtmlPaginas(opcoes = {}) {
  const {
    diretorioRaiz = DIRETORIO_RAIZ_PADRAO,
    perfil = PERFIL,
    metricas = calcularTodasMetricas(),
    paginas = PAGINAS,
    estilos = [CSS_COMUM],
    urlBase = perfil?.contato?.portfolio,
  } = opcoes;

  validarUnicidadeMetadados(paginas);

  const raiz = path.resolve(diretorioRaiz);
  const diretorioParciais = path.join(raiz, 'src', 'parciais');
  const diretorioPaginas = path.join(raiz, 'src', 'paginas');

  const parciais = {
    head: lerTemplate(path.join(diretorioParciais, 'head.html')),
    cabecalho: lerTemplate(path.join(diretorioParciais, 'cabecalho.html')),
    rodape: lerTemplate(path.join(diretorioParciais, 'rodape.html')),
    atalhos: lerTemplate(path.join(diretorioParciais, 'atalhos.html')),
  };

  const resultado = new Map();
  const dadosCurriculo = montarDadosCurriculo({ perfil, metricas });
  const contexto = {
    parciais,
    diretorioPaginas,
    perfil,
    numeros: metricas.numeros,
    dadosCurriculo,
    estilos,
    urlBase,
  };

  for (const pagina of paginas) {
    resultado.set(pagina.arquivoSaida, montarPaginaIndividual(pagina, contexto));
  }

  return resultado;
}

function montarArtefatosBuild(opcoes = {}) {
  const {
    diretorioRaiz = DIRETORIO_RAIZ_PADRAO,
    perfil = PERFIL,
    paginas = PAGINAS,
    urlBase = perfil?.contato?.portfolio,
    dataAtualizacao = DATA_ULTIMA_ATUALIZACAO,
  } = opcoes;

  const paginasGeradas = montarHtmlPaginas({ ...opcoes, diretorioRaiz, perfil, paginas, urlBase });
  const arquivosSeo = montarArquivosSeo({ paginas, urlBase, dataAtualizacao });
  const artefatos = new Map(paginasGeradas);

  for (const [arquivoSeo, conteudo] of arquivosSeo.entries()) {
    artefatos.set(arquivoSeo, normalizarLF(conteudo));
  }

  if (!opcoes.estilos || opcoes.estilos.includes(CSS_COMUM)) {
    artefatos.set(CSS_COMUM, montarCssComum(diretorioRaiz));
  }
  return artefatos;
}

/**
 * Gera e grava em disco (UTF-8 com LF) todas as páginas HTML, `robots.txt` e `sitemap.xml`
 * na raiz de saída (RN12, RNF05).
 *
 * @param {{ diretorioRaiz?: string, diretorioSaida?: string, perfil?: typeof PERFIL, metricas?: ReturnType<typeof calcularTodasMetricas>, paginas?: typeof PAGINAS, estilos?: string[], urlBase?: string, dataAtualizacao?: string }} [opcoes={}] Opções de build.
 * @returns {{ arquivosGerados: string[] }} Lista ordenada dos arquivos gravados.
 */
export function construirHtml(opcoes = {}) {
  const diretorioRaiz = path.resolve(opcoes.diretorioRaiz ?? DIRETORIO_RAIZ_PADRAO);
  const diretorioSaida = path.resolve(opcoes.diretorioSaida ?? diretorioRaiz);
  const artefatos = montarArtefatosBuild({ ...opcoes, diretorioRaiz });
  const arquivosGerados = [];

  for (const [arquivoSaida, conteudo] of artefatos.entries()) {
    const destino = path.join(diretorioSaida, arquivoSaida);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, normalizarLF(conteudo), 'utf8');
    arquivosGerados.push(arquivoSaida);
  }

  return { arquivosGerados };
}

/**
 * Compara os arquivos gerados em memória (6 HTMLs, CSS comum, `robots.txt` e `sitemap.xml`) com os arquivos em
 * disco (normalizados em LF) para detectar drift sem falsos positivos por CRLF (RN08, RN09, RN12, RNF05).
 *
 * @param {{ diretorioRaiz?: string, diretorioSaida?: string, perfil?: typeof PERFIL, metricas?: ReturnType<typeof calcularTodasMetricas>, paginas?: typeof PAGINAS, estilos?: string[], urlBase?: string, dataAtualizacao?: string }} [opcoes={}] Opções de verificação.
 * @returns {{ sincronizado: boolean, erros: string[], arquivosVerificados: number }} Resultado da auditoria de sincronia.
 */
export function verificarSincroniaHtml(opcoes = {}) {
  const diretorioRaiz = path.resolve(opcoes.diretorioRaiz ?? DIRETORIO_RAIZ_PADRAO);
  const diretorioSaida = path.resolve(opcoes.diretorioSaida ?? diretorioRaiz);
  const artefatosEsperados = montarArtefatosBuild({ ...opcoes, diretorioRaiz });
  const erros = [];

  for (const [arquivoSaida, conteudoEsperado] of artefatosEsperados.entries()) {
    const caminhoDisco = path.join(diretorioSaida, arquivoSaida);
    if (!fs.existsSync(caminhoDisco)) {
      erros.push(`${arquivoSaida}: arquivo ausente em disco — rode "npm run build".`);
      continue;
    }

    const conteudoDisco = normalizarLF(fs.readFileSync(caminhoDisco, 'utf8'));
    if (conteudoDisco !== conteudoEsperado) {
      erros.push(`${arquivoSaida}: divergente de src/ — edite os templates em src/ e rode "npm run build".`);
    }
  }

  return {
    sincronizado: erros.length === 0,
    erros,
    arquivosVerificados: artefatosEsperados.size,
  };
}

const ehExecucaoDireta =
  Boolean(process.argv[1]) &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (ehExecucaoDireta) {
  const modoVerificar = process.argv.includes('--verificar');
  if (modoVerificar) {
    const resultado = verificarSincroniaHtml();
    if (resultado.sincronizado) {
      console.log(
        `Sincronia HTML, CSS e SEO validada: ${resultado.arquivosVerificados} arquivo(s) alinhado(s) com src/.`
      );
    } else {
      console.error(`HTML dessincronizado com src/ (${resultado.erros.length} divergência(s)):`);
      for (const erro of resultado.erros) {
        console.error(`- ${erro}`);
      }
      process.exit(1);
    }
  } else {
    const { arquivosGerados } = construirHtml();
    console.log(`Build HTML, CSS e SEO concluído: ${arquivosGerados.length} arquivo(s) gerado(s) (${arquivosGerados.join(', ')}).`);
  }
}
