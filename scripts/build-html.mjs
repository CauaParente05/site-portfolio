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
import { escapar } from '../js/utils.js';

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

export const ESTILOS_COMUNS = [
  'css/tokens.css',
  'css/base.css',
  'css/layout.css',
  'css/componentes.css',
  'css/paginas.css',
  'css/demos.css',
  'css/estudo-caso.css',
  'css/paleta.css',
  'css/animacoes.css',
  'css/responsivo.css',
];

export const PAGINAS = [
  {
    titulo: 'Cauã Parente · Início',
    descricao:
      'Portfólio de Cauã Henrique Cardozo Carneiro Parente, estudante de Ciência da Computação na CESAR School. Projetos de back-end, sistemas em C, web e jogos.',
    rotaAtiva: 'inicio',
    arquivoTemplate: 'index.html',
    arquivoSaida: 'index.html',
    scripts: [{ src: 'js/pagina-inicio.js', module: true }],
    headExtra: '',
  },
  {
    titulo: 'Cauã Parente · Projetos',
    descricao:
      'Todos os projetos de Cauã Parente: sistemas em C, back-end em Python e Java, web com Django e React, jogos em Unity, Raylib e Arduino.',
    rotaAtiva: 'portfolio',
    arquivoTemplate: 'portfolio.html',
    arquivoSaida: 'portfolio.html',
    scripts: [{ src: 'js/pagina-portfolio.js', module: true }],
    headExtra: '',
  },
  {
    titulo: 'Cauã Parente · Certificados',
    descricao:
      'Certificados de cursos, eventos e idiomas de Cauã Parente, com links de verificação oficial.',
    rotaAtiva: 'certificados',
    arquivoTemplate: 'certificados.html',
    arquivoSaida: 'certificados.html',
    scripts: [{ src: 'js/pagina-certificados.js', module: true }],
    headExtra: '',
  },
  {
    titulo: 'Cauã Parente · Sobre mim',
    descricao:
      'A história de Cauã Parente: dos fliperamas à Ciência da Computação na CESAR School.',
    rotaAtiva: 'biografia',
    arquivoTemplate: 'biografia.html',
    arquivoSaida: 'biografia.html',
    scripts: [{ src: 'js/pagina-basica.js', module: true }],
    headExtra: '',
  },
  {
    titulo: 'Cauã Parente · Currículo',
    descricao:
      'Currículo profissional e acadêmico de Cauã Parente (CESAR School), pronto para impressão e salvamento em PDF.',
    rotaAtiva: 'curriculo',
    arquivoTemplate: 'curriculo.html',
    arquivoSaida: 'curriculo.html',
    estilosExtra: ['css/curriculo.css'],
    scripts: [{ src: 'js/pagina-curriculo.js', module: true }],
    headExtra: '',
  },
  {
    titulo: 'Página não encontrada · Cauã Parente',
    descricao: 'Página não encontrada.',
    rotaAtiva: null,
    arquivoTemplate: '404.html',
    arquivoSaida: '404.html',
    scripts: [{ src: 'js/pagina-basica.js', module: true }],
    headExtra: '',
  },
];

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
  const { parciais, diretorioPaginas, perfil, numeros, dadosCurriculo, estilos } = contexto;
  const conteudoPagina = lerTemplate(path.join(diretorioPaginas, pagina.arquivoTemplate));
  const estilosPagina = [...estilos, ...(pagina.estilosExtra ?? [])];

  const valoresHead = {
    TITULO: escapar(pagina.titulo),
    DESCRICAO: escapar(pagina.descricao),
    ESTILOS: renderizarEstilos(estilosPagina),
    HEAD_EXTRA: pagina.headExtra ? `${normalizarLF(pagina.headExtra).trimEnd()}\n` : '',
  };

  const valoresCabecalho = {};
  for (const [rota, chavePlaceholder] of Object.entries(PLACEHOLDERS_ROTA_ATIVA)) {
    valoresCabecalho[chavePlaceholder] = pagina.rotaAtiva === rota ? ' aria-current="page"' : '';
  }

  const valoresConteudo = {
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
  const main = aplicarPlaceholders(conteudoPagina, valoresConteudo);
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

/**
 * Monta em memória o HTML final em LF de todas as rotas configuradas a partir dos
 * templates em `src/parciais/` e `src/paginas/`, injetando `PERFIL` e métricas (RN08, RN09, RN12).
 *
 * @param {{ diretorioRaiz?: string, perfil?: typeof PERFIL, metricas?: ReturnType<typeof calcularTodasMetricas>, paginas?: typeof PAGINAS, estilos?: string[] }} [opcoes={}] Opções de montagem.
 * @returns {Map<string, string>} Mapa `arquivoSaida -> html` normalizado em LF.
 * @throws {Error} Quando algum template está ausente ou mantém placeholders `{{...}}` sem substituição.
 */
export function montarHtmlPaginas(opcoes = {}) {
  const {
    diretorioRaiz = DIRETORIO_RAIZ_PADRAO,
    perfil = PERFIL,
    metricas = calcularTodasMetricas(),
    paginas = PAGINAS,
    estilos = ESTILOS_COMUNS,
  } = opcoes;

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
  };

  for (const pagina of paginas) {
    resultado.set(pagina.arquivoSaida, montarPaginaIndividual(pagina, contexto));
  }

  return resultado;
}

/**
 * Gera e grava em disco (UTF-8 com LF) todas as páginas HTML configuradas na raiz de saída (RN12).
 *
 * @param {{ diretorioRaiz?: string, diretorioSaida?: string, perfil?: typeof PERFIL, metricas?: ReturnType<typeof calcularTodasMetricas>, paginas?: typeof PAGINAS, estilos?: string[] }} [opcoes={}] Opções de build.
 * @returns {{ arquivosGerados: string[] }} Lista ordenada dos arquivos gravados.
 */
export function construirHtml(opcoes = {}) {
  const diretorioRaiz = path.resolve(opcoes.diretorioRaiz ?? DIRETORIO_RAIZ_PADRAO);
  const diretorioSaida = path.resolve(opcoes.diretorioSaida ?? diretorioRaiz);
  const paginasGeradas = montarHtmlPaginas({ ...opcoes, diretorioRaiz });
  const arquivosGerados = [];

  for (const [arquivoSaida, html] of paginasGeradas.entries()) {
    const destino = path.join(diretorioSaida, arquivoSaida);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, normalizarLF(html), 'utf8');
    arquivosGerados.push(arquivoSaida);
  }

  return { arquivosGerados };
}

/**
 * Compara os HTMLs gerados em memória com os arquivos em disco (normalizados em LF)
 * para detectar drift entre `src/` e a raiz sem falsos positivos por CRLF (RN08, RN09, RN12).
 *
 * @param {{ diretorioRaiz?: string, diretorioSaida?: string, perfil?: typeof PERFIL, metricas?: ReturnType<typeof calcularTodasMetricas>, paginas?: typeof PAGINAS, estilos?: string[] }} [opcoes={}] Opções de verificação.
 * @returns {{ sincronizado: boolean, erros: string[], arquivosVerificados: number }} Resultado da auditoria de sincronia.
 */
export function verificarSincroniaHtml(opcoes = {}) {
  const diretorioRaiz = path.resolve(opcoes.diretorioRaiz ?? DIRETORIO_RAIZ_PADRAO);
  const diretorioSaida = path.resolve(opcoes.diretorioSaida ?? diretorioRaiz);
  const paginasEsperadas = montarHtmlPaginas({ ...opcoes, diretorioRaiz });
  const erros = [];

  for (const [arquivoSaida, htmlEsperado] of paginasEsperadas.entries()) {
    const caminhoDisco = path.join(diretorioSaida, arquivoSaida);
    if (!fs.existsSync(caminhoDisco)) {
      erros.push(`${arquivoSaida}: arquivo ausente em disco — rode "npm run build".`);
      continue;
    }

    const htmlDisco = normalizarLF(fs.readFileSync(caminhoDisco, 'utf8'));
    if (htmlDisco !== htmlEsperado) {
      erros.push(`${arquivoSaida}: divergente de src/ — edite os templates em src/ e rode "npm run build".`);
    }
  }

  return {
    sincronizado: erros.length === 0,
    erros,
    arquivosVerificados: paginasEsperadas.size,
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
        `Sincronia HTML validada: ${resultado.arquivosVerificados} página(s) alinhada(s) com src/.`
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
    console.log(`Build HTML concluído: ${arquivosGerados.length} página(s) gerada(s) (${arquivosGerados.join(', ')}).`);
  }
}
