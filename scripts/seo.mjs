/**
 * Utilitários puros de SEO em tempo de build: metadados Open Graph / Twitter,
 * URLs canônicas, JSON-LD (`Person` + `WebSite`), `robots.txt` e `sitemap.xml`
 * (F4, RN05, RN11, RNF05). Não acessa `fs` nem usa relógio dinâmico.
 */

import { escapar } from '../js/utils.js';

/**
 * Data determinística padrão para `<lastmod>` em `sitemap.xml` (RNF05).
 */
export const DATA_ULTIMA_ATUALIZACAO = '2026-12-11';

/**
 * Metadados imutáveis da imagem Open Graph padrão do portfólio (F4, RNF05).
 */
export const IMAGEM_OG = Object.freeze({
  caminho: 'assets/og-cover.png',
  largura: 1200,
  altura: 630,
  tipo: 'image/png',
  alt: 'Cauã Parente · Portfólio de Ciência da Computação, Back-end, Sistemas e Jogos',
});

const LIMITE_TITULO_SEO = 60;
const MINIMO_DESCRICAO_SEO = 120;
const MAXIMO_DESCRICAO_SEO = 160;
const REGEX_DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const REGEX_ESQUEMA = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;
const REGEX_PROTOCOL_RELATIVE = /^[\\/]{2}/;

const ENTIDADES_XML = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

function normalizarUrlBase(urlBase) {
  if (typeof urlBase !== 'string' || !urlBase.trim()) {
    throw new Error('URL base de SEO inválida: informe uma URL https: não vazia.');
  }

  let parsed;
  try {
    parsed = new URL(urlBase.trim());
  } catch {
    throw new Error(`URL base de SEO malformada (esperado protocolo https:): "${urlBase}".`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`URL base de SEO deve usar protocolo https: (recebido: "${parsed.protocol}").`);
  }

  return parsed.href.replace(/\/+$/, '');
}

function validarDataIso(data) {
  if (typeof data !== 'string') {
    throw new Error('Data de atualização de sitemap inválida: esperado formato YYYY-MM-DD.');
  }
  const correspondencia = REGEX_DATA_ISO.exec(data.trim());
  if (!correspondencia) {
    throw new Error(`Data de atualização de sitemap inválida ("${data}"): esperado YYYY-MM-DD.`);
  }
  const mes = Number(correspondencia[2]);
  const dia = Number(correspondencia[3]);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    throw new Error(`Data de atualização de sitemap fora do calendário ("${data}").`);
  }
  return data.trim();
}

function ehUrlHttps(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    return new URL(url.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

function escaparXml(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (caractere) => ENTIDADES_XML[caractere]);
}

/**
 * Monta uma URL absoluta em `https:` a partir de um caminho relativo e da URL base
 * normalizada sem barra final (RNF05, RN11).
 *
 * @param {string} caminho Caminho relativo ao domínio (ex.: `'assets/og-cover.png'`).
 * @param {string} urlBase Domínio canônico em `https:`.
 * @returns {string} URL absoluta resolvida na mesma origem.
 * @throws {Error} Quando `urlBase` não for `https:` ou `caminho` tentar trocar de protocolo/origem.
 */
export function montarUrlAbsoluta(caminho, urlBase) {
  const base = normalizarUrlBase(urlBase);
  if (typeof caminho !== 'string') {
    throw new Error('Caminho relativo inválido para URL de SEO.');
  }

  const limpo = caminho.trim();
  if (REGEX_ESQUEMA.test(limpo) || REGEX_PROTOCOL_RELATIVE.test(limpo)) {
    throw new Error(`Caminho relativo de SEO não pode conter esquema ou barra dupla ("${limpo}").`);
  }

  const relativo = limpo.replace(/^\/+/, '');
  const destino = new URL(relativo, `${base}/`);
  if (destino.protocol !== 'https:' || destino.origin !== new URL(base).origin) {
    throw new Error(`URL de SEO fora da origem permitida: "${destino.href}".`);
  }

  return destino.href;
}

/**
 * Monta a URL canônica de uma página: `${base}/` para `index.html` e
 * `${base}/<arquivoSaida>` para as demais rotas (F4, RNF05).
 *
 * @param {string} arquivoSaida Nome do arquivo HTML de saída (ex.: `'index.html'`, `'portfolio.html'`).
 * @param {string} urlBase Domínio canônico em `https:`.
 * @returns {string} URL canônica absoluta.
 * @throws {Error} Quando `arquivoSaida` for inválido ou `urlBase` não usar `https:`.
 */
export function montarUrlCanonica(arquivoSaida, urlBase) {
  if (typeof arquivoSaida !== 'string' || !arquivoSaida.trim()) {
    throw new Error('Nome do arquivo de página inválido para URL canônica.');
  }

  const arquivo = arquivoSaida.trim().replace(/^\/+/, '');
  if (arquivo === 'index.html') {
    return montarUrlAbsoluta('', urlBase);
  }
  return montarUrlAbsoluta(arquivo, urlBase);
}

/**
 * Valida limites de `<title>` (≤ 60 caracteres) e `<meta name="description">`
 * (120–160 caracteres em páginas indexáveis) usando contagem por codepoints Unicode (RNF05).
 *
 * @param {{ arquivoSaida?: string, titulo?: string, descricao?: string, indexavel?: boolean }} pagina Configuração da página.
 * @returns {boolean} `true` quando todos os metadados atendem às regras.
 * @throws {Error} Quando algum limite obrigatório for violado.
 */
export function validarMetadadosPagina(pagina) {
  if (!pagina || typeof pagina !== 'object') {
    throw new Error('Configuração de página inválida para validação SEO.');
  }

  const rotulo = pagina.arquivoSaida || 'página';
  const titulo = typeof pagina.titulo === 'string' ? pagina.titulo.trim() : '';
  const descricao = typeof pagina.descricao === 'string' ? pagina.descricao.trim() : '';
  const tamanhoTitulo = [...titulo].length;
  const tamanhoDescricao = [...descricao].length;

  if (tamanhoTitulo === 0 || tamanhoTitulo > LIMITE_TITULO_SEO) {
    throw new Error(
      `SEO inválido em "${rotulo}": título deve ter entre 1 e ${LIMITE_TITULO_SEO} caracteres (atual: ${tamanhoTitulo}).`,
    );
  }

  if (pagina.indexavel !== false) {
    if (tamanhoDescricao < MINIMO_DESCRICAO_SEO || tamanhoDescricao > MAXIMO_DESCRICAO_SEO) {
      throw new Error(
        `SEO inválido em "${rotulo}": descrição deve ter entre ${MINIMO_DESCRICAO_SEO} e ${MAXIMO_DESCRICAO_SEO} caracteres (atual: ${tamanhoDescricao}).`,
      );
    }
  } else if (tamanhoDescricao === 0) {
    throw new Error(`SEO inválido em "${rotulo}": descrição não pode ser vazia.`);
  }

  return true;
}

/**
 * Monta o grafo JSON-LD (`Person` + `WebSite`) para a página inicial, omitindo e-mail,
 * telefone e endereço para respeitar minimização de dados (F4, RN05, RNF05).
 *
 * @param {{ urlBase?: string, perfil: { nome?: string, nomeCompleto?: string, contato?: { portfolio?: string, github?: string, linkedin?: string }, formacao?: Array<{ instituicao?: string }>, stack?: { linguagens?: string[] } } }} opcoes Dados de origem.
 * @returns {{ '@context': string, '@graph': Array<Record<string, unknown>> }} Estrutura JSON-LD pronta para serialização.
 * @throws {Error} Quando `urlBase` não for uma URL `https:` válida.
 */
export function montarJsonLdPessoaSite(opcoes) {
  const { urlBase, perfil } = opcoes ?? {};
  const base = normalizarUrlBase(urlBase === undefined ? perfil?.contato?.portfolio : urlBase);
  const urlHome = montarUrlCanonica('index.html', base);
  const idPessoa = `${base}/#pessoa`;
  const idSite = `${base}/#site`;
  const instituicao = perfil?.formacao?.[0]?.instituicao ?? 'CESAR School';
  const knowsAbout = Array.isArray(perfil?.stack?.linguagens)
    ? [...perfil.stack.linguagens]
    : [];
  const sameAs = [perfil?.contato?.github, perfil?.contato?.linkedin].filter(ehUrlHttps);

  const pessoa = {
    '@type': 'Person',
    '@id': idPessoa,
    name: perfil?.nomeCompleto || perfil?.nome || 'Cauã Parente',
    alternateName: perfil?.nome || 'Cauã Parente',
    url: urlHome,
    image: montarUrlAbsoluta('assets/foto.jpg', base),
    jobTitle: 'Estudante de Ciência da Computação',
    affiliation: {
      '@type': 'CollegeOrUniversity',
      name: instituicao,
    },
    knowsAbout,
    sameAs,
  };

  const site = {
    '@type': 'WebSite',
    '@id': idSite,
    url: urlHome,
    name: `${perfil?.nome || 'Cauã Parente'} · Portfólio`,
    inLanguage: 'pt-BR',
    author: {
      '@id': idPessoa,
    },
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [pessoa, site],
  };
}

/**
 * Serializa um objeto JSON-LD dentro de `<script type="application/ld+json">`
 * escapando `<`, `>`, `&`, U+2028 e U+2029 para impedir quebra de tag ou comentário HTML (RN11).
 *
 * @param {unknown} objeto Estrutura JSON-LD a serializar.
 * @returns {string} Tag `<script type="application/ld+json">...</script>` segura.
 */
export function renderizarJsonLdHtml(objeto) {
  const jsonBruto = JSON.stringify(objeto ?? null) ?? 'null';
  const jsonSeguro = jsonBruto
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  return `<script type="application/ld+json">${jsonSeguro}</script>`;
}

/**
 * Renderiza o bloco de metadados SEO (`canonical`, Open Graph, Twitter Card e JSON-LD opcional)
 * para páginas indexáveis ou `<meta name="robots" content="noindex">` para páginas não indexáveis (F4, RNF05).
 *
 * @param {{ arquivoSaida: string, titulo: string, descricao: string, indexavel?: boolean, jsonLd?: boolean }} pagina Configuração da rota.
 * @param {{ urlBase?: string, perfil?: Record<string, unknown> }} [opcoes={}] Domínio base e perfil público.
 * @returns {string} Bloco HTML pronto para substituir `{{SEO_META}}` em `head.html`.
 * @throws {Error} Quando metadados violarem os limites ou `urlBase` não for `https:`.
 */
export function renderizarMetaSeoHtml(pagina, opcoes = {}) {
  validarMetadadosPagina(pagina);

  if (opcoes.urlBase !== undefined) {
    normalizarUrlBase(opcoes.urlBase);
  }

  if (pagina.indexavel === false) {
    return '<meta name="robots" content="noindex">';
  }

  const { urlBase, perfil } = opcoes;
  const base = normalizarUrlBase(urlBase === undefined ? perfil?.contato?.portfolio : urlBase);
  const urlCanonica = montarUrlCanonica(pagina.arquivoSaida, base);
  const urlImagemOg = montarUrlAbsoluta(IMAGEM_OG.caminho, base);
  const nomeSite = `${perfil?.nome || 'Cauã Parente'} · Portfólio`;

  const tituloEscapado = escapar(pagina.titulo);
  const descricaoEscapada = escapar(pagina.descricao);
  const urlCanonicaEscapada = escapar(urlCanonica);
  const urlImagemEscapada = escapar(urlImagemOg);
  const altImagemEscapado = escapar(IMAGEM_OG.alt);

  const tags = [
    `<link rel="canonical" href="${urlCanonicaEscapada}">`,
    `<meta property="og:title" content="${tituloEscapado}">`,
    `<meta property="og:description" content="${descricaoEscapada}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:url" content="${urlCanonicaEscapada}">`,
    `<meta property="og:site_name" content="${escapar(nomeSite)}">`,
    '<meta property="og:locale" content="pt_BR">',
    `<meta property="og:image" content="${urlImagemEscapada}">`,
    `<meta property="og:image:width" content="${IMAGEM_OG.largura}">`,
    `<meta property="og:image:height" content="${IMAGEM_OG.altura}">`,
    `<meta property="og:image:type" content="${IMAGEM_OG.tipo}">`,
    `<meta property="og:image:alt" content="${altImagemEscapado}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${tituloEscapado}">`,
    `<meta name="twitter:description" content="${descricaoEscapada}">`,
    `<meta name="twitter:image" content="${urlImagemEscapada}">`,
    `<meta name="twitter:image:alt" content="${altImagemEscapado}">`,
  ];

  if (pagina.jsonLd === true) {
    tags.push(renderizarJsonLdHtml(montarJsonLdPessoaSite({ urlBase: base, perfil })));
  }

  return tags.join('\n    ');
}

/**
 * Gera o conteúdo de `robots.txt` em LF apontando para `${base}/sitemap.xml` (RNF05).
 *
 * @param {string} urlBase Domínio canônico em `https:`.
 * @returns {string} Conteúdo completo de `robots.txt` normalizado em LF.
 * @throws {Error} Quando `urlBase` não usar `https:`.
 */
export function gerarRobotsTxt(urlBase) {
  const sitemapUrl = montarUrlAbsoluta('sitemap.xml', urlBase);
  return `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
}

/**
 * Gera `sitemap.xml` bem-formado e determinístico listando apenas páginas indexáveis
 * (`indexavel !== false`), com escape XML e `<lastmod>` em `YYYY-MM-DD` (RNF05).
 *
 * @param {Array<{ arquivoSaida: string, indexavel?: boolean, dataAtualizacao?: string }>} paginas Lista de rotas configuradas.
 * @param {{ urlBase: string, dataAtualizacao?: string }} opcoes Domínio canônico e data padrão de `<lastmod>`.
 * @returns {string} XML completo de `sitemap.xml` normalizado em LF.
 * @throws {Error} Quando `urlBase` não usar `https:` ou a data não estiver em `YYYY-MM-DD`.
 */
export function gerarSitemapXml(paginas, opcoes) {
  const { urlBase, dataAtualizacao = DATA_ULTIMA_ATUALIZACAO } = opcoes ?? {};
  const base = normalizarUrlBase(urlBase);
  const dataPadrao = validarDataIso(dataAtualizacao);
  const listaPaginas = Array.isArray(paginas) ? paginas : [];

  const blocosUrl = listaPaginas
    .filter((pagina) => pagina && pagina.indexavel !== false)
    .map((pagina) => {
      const loc = montarUrlCanonica(pagina.arquivoSaida, base);
      const lastmod = validarDataIso(pagina.dataAtualizacao ?? dataPadrao);
      return [
        '  <url>',
        `    <loc>${escaparXml(loc)}</loc>`,
        `    <lastmod>${escaparXml(lastmod)}</lastmod>`,
        '  </url>',
      ].join('\n');
    });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...blocosUrl,
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * Monta em memória os arquivos estáticos de SEO (`robots.txt` e `sitemap.xml`)
 * prontos para gravação e verificação de sincronia no build (F4, RNF05).
 *
 * @param {{ paginas: Array<{ arquivoSaida: string, indexavel?: boolean }>, urlBase: string, dataAtualizacao?: string }} opcoes Configuração de geração.
 * @returns {Map<string, string>} Mapa `'robots.txt' | 'sitemap.xml' -> conteúdo` em LF.
 * @throws {Error} Quando `urlBase` não usar `https:` ou `dataAtualizacao` for inválida.
 */
export function montarArquivosSeo(opcoes) {
  const { paginas, urlBase, dataAtualizacao = DATA_ULTIMA_ATUALIZACAO } = opcoes ?? {};
  const arquivos = new Map();
  arquivos.set('robots.txt', gerarRobotsTxt(urlBase));
  arquivos.set('sitemap.xml', gerarSitemapXml(paginas, { urlBase, dataAtualizacao }));
  return arquivos;
}
