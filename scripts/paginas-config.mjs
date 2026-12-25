/**
 * Configuração declarativa das folhas de estilo comuns e das rotas estáticas
 * processadas por `scripts/build-html.mjs` (RN08, RN09, RNF05, RNF07).
 */

import { PROJETOS } from '../dados/projetos.js';
import { compararProjetosRecentes, linkSeguro } from '../js/utils.js';

function anteciparCatalogo() {
  const primeiro = PROJETOS.toSorted(compararProjetosRecentes)[0];
  const capa = linkSeguro(primeiro?.demos?.[0]?.capa);
  const compacta = primeiro?.demos?.[0]?.capaCompacta;
  const fontes = compacta
    ? ` imagesrcset="${linkSeguro(compacta)} 768w, ${capa} ${primeiro.demos[0].largura}w" imagesizes="(max-width: 820px) 94vw, 50vw"`
    : '';
  return capa.startsWith('midia/')
    ? `    <link rel="preload" as="image" href="${capa}"${fontes} fetchpriority="high">`
    : '';
}

/**
 * Folhas de estilo compartilhadas carregadas em todas as páginas HTML.
 */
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

/**
 * Definição das páginas geradas na raiz do repositório, incluindo metadados SEO.
 */
export const PAGINAS = [
  {
    titulo: 'Cauã Parente · Início',
    descricao:
      'Portfólio de Cauã Henrique Cardozo Carneiro Parente, estudante de Ciência da Computação na CESAR School. Projetos de back-end, sistemas em C, web e jogos.',
    rotaAtiva: 'inicio',
    arquivoTemplate: 'index.html',
    arquivoSaida: 'index.html',
    scripts: [{ src: 'js/pagina-inicio.js', module: true }],
    headExtra: '    <link rel="preload" as="image" href="assets/foto.webp" fetchpriority="high">',
    jsonLd: true,
  },
  {
    titulo: 'Cauã Parente · Projetos',
    descricao:
      'Todos os projetos de Cauã Parente: sistemas em C, back-end em Python e Java, web com Django e React, jogos em Unity, Raylib e Arduino.',
    rotaAtiva: 'portfolio',
    arquivoTemplate: 'portfolio.html',
    arquivoSaida: 'portfolio.html',
    scripts: [
      { src: 'js/pagina-portfolio.js', module: true },
      { src: 'js/falha-catalogo.js', module: true },
    ],
    headExtra: anteciparCatalogo(),
  },
  {
    titulo: 'Cauã Parente · Certificados',
    descricao:
      'Certificados de Cauã Parente em cursos, eventos e idiomas, incluindo o Cambridge B2 First, com carga horária, emissores e links de verificação oficial.',
    rotaAtiva: 'certificados',
    arquivoTemplate: 'certificados.html',
    arquivoSaida: 'certificados.html',
    scripts: [{ src: 'js/pagina-certificados.js', module: true }],
    headExtra: '',
  },
  {
    titulo: 'Cauã Parente · Sobre mim',
    descricao:
      'A história de Cauã Parente: dos fliperamas da infância à Ciência da Computação na CESAR School, com foco em back-end, dados, sistemas em C e jogos.',
    rotaAtiva: 'biografia',
    arquivoTemplate: 'biografia.html',
    arquivoSaida: 'biografia.html',
    scripts: [{ src: 'js/pagina-basica.js', module: true }],
    headExtra: '',
  },
  {
    titulo: 'Cauã Parente · Currículo',
    descricao:
      'Currículo de Cauã Parente, estudante de Ciência da Computação na CESAR School: formação, projetos em destaque, certificados e stack, pronto para salvar em PDF.',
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
    indexavel: false,
  },
];
