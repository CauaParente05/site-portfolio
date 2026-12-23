import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PERFIL } from '../dados/perfil.js';
import { PAGINAS, montarHtmlPaginas } from '../scripts/build-html.mjs';
import { gerarHtmlOgCover } from '../scripts/gerar-og-cover.mjs';
import {
  DATA_ULTIMA_ATUALIZACAO,
  IMAGEM_OG,
  gerarRobotsTxt,
  gerarSitemapXml,
  montarArquivosSeo,
  montarJsonLdPessoaSite,
  montarUrlAbsoluta,
  montarUrlCanonica,
  renderizarJsonLdHtml,
  renderizarMetaSeoHtml,
  validarMetadadosPagina,
} from '../scripts/seo.mjs';
import { extrairScriptsInlineExecutaveis } from '../scripts/verificar-csp.mjs';

const DIRETORIO_RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL_BASE_CANONICA = PERFIL.contato.portfolio.replace(/\/+$/, '');
const ROTAS_PUBLICAS = [
  'index.html',
  'portfolio.html',
  'certificados.html',
  'biografia.html',
  'curriculo.html',
];

function extrairTitulos(html) {
  return [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)].map((match) => match[1].trim());
}

function extrairMetaConteudo(html, atributo, chave) {
  const regexTag = new RegExp(
    `<meta\\s+[^>]*${atributo}=["']${chave}["'][^>]*>`,
    'i',
  );
  const matchTag = regexTag.exec(html);
  if (!matchTag) {
    return null;
  }
  const matchContent = /\bcontent=(?:"([^"]*)"|'([^']*)')/i.exec(matchTag[0]);
  return matchContent ? (matchContent[1] ?? matchContent[2] ?? '') : null;
}

function extrairCanonical(html) {
  const matchTag = /<link\s+[^>]*rel=["']canonical["'][^>]*>/i.exec(html);
  if (!matchTag) {
    return null;
  }
  const matchHref = /\bhref=(?:"([^"]*)"|'([^']*)')/i.exec(matchTag[0]);
  return matchHref ? (matchHref[1] ?? matchHref[2] ?? '') : null;
}

function extrairJsonLd(html) {
  return [
    ...html.matchAll(
      /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map((match) => match[1]);
}

describe('scripts/seo.mjs — URLs canônicas, validação e escape (RNF05, RN11)', () => {
  it('monta URLs absolutas e canônicas normalizando a barra final da base', () => {
    assert.equal(
      montarUrlAbsoluta('assets/og-cover.png', `${URL_BASE_CANONICA}/`),
      `${URL_BASE_CANONICA}/assets/og-cover.png`,
    );
    assert.equal(
      montarUrlCanonica('index.html', `${URL_BASE_CANONICA}/`),
      `${URL_BASE_CANONICA}/`,
    );
    assert.equal(
      montarUrlCanonica('portfolio.html', URL_BASE_CANONICA),
      `${URL_BASE_CANONICA}/portfolio.html`,
    );
    assert.equal(Object.isFrozen(IMAGEM_OG), true);
    assert.equal(IMAGEM_OG.largura, 1200);
    assert.equal(IMAGEM_OG.altura, 630);
    assert.equal(IMAGEM_OG.tipo, 'image/png');
  });

  it('lança erro quando urlBase não usa protocolo https:', () => {
    const basesInvalidas = [
      'http://site-portfolio-pied-iota.vercel.app',
      'javascript:alert(1)',
      '/caminho-relativo',
      '',
      null,
    ];

    for (const baseInvalida of basesInvalidas) {
      assert.throws(() => montarUrlAbsoluta('assets/og-cover.png', baseInvalida), /https:/i);
      assert.throws(() => montarUrlCanonica('index.html', baseInvalida), /https:/i);
      assert.throws(() => gerarRobotsTxt(baseInvalida), /https:/i);
      assert.throws(() => gerarSitemapXml(PAGINAS, { urlBase: baseInvalida }), /https:/i);
      assert.throws(
        () => montarJsonLdPessoaSite({ urlBase: baseInvalida, perfil: PERFIL }),
        /https:/i,
      );
      assert.throws(
        () => renderizarMetaSeoHtml(PAGINAS[0], { urlBase: baseInvalida, perfil: PERFIL }),
        /https:/i,
      );
    }
  });

  it('valida limites de título e descrição em páginas indexáveis e tolera 404 não indexável', () => {
    for (const pagina of PAGINAS) {
      assert.doesNotThrow(() => validarMetadadosPagina(pagina));
      if (pagina.indexavel !== false) {
        assert.ok([...pagina.titulo].length <= 60, `${pagina.arquivoSaida}: título deve ter <= 60 chars`);
        const tamanhoDescricao = [...pagina.descricao].length;
        assert.ok(
          tamanhoDescricao >= 120 && tamanhoDescricao <= 160,
          `${pagina.arquivoSaida}: descrição tem ${tamanhoDescricao} chars (esperado 120–160)`,
        );
      }
    }

    assert.throws(
      () => validarMetadadosPagina({ arquivoSaida: 't.html', titulo: 'A'.repeat(61), descricao: 'B'.repeat(130) }),
      /título|titulo/i,
    );
    assert.throws(
      () => validarMetadadosPagina({ arquivoSaida: 't.html', titulo: 'Título válido', descricao: 'Curta demais.' }),
      /descrição|descricao/i,
    );
    assert.throws(
      () => validarMetadadosPagina({ arquivoSaida: 't.html', titulo: 'Título válido', descricao: 'B'.repeat(161) }),
      /descrição|descricao/i,
    );
    assert.doesNotThrow(() =>
      validarMetadadosPagina({
        arquivoSaida: '404.html',
        titulo: 'Página não encontrada · Cauã Parente',
        descricao: 'Página não encontrada.',
        indexavel: false,
      }),
    );
  });

  it('escapa </script>, <!--, <, >, & e separadores U+2028/U+2029 no JSON-LD', () => {
    const payload = {
      texto: '</script><!-- comentario & teste > < \u2028\u2029',
    };
    const htmlScript = renderizarJsonLdHtml(payload);

    assert.ok(htmlScript.startsWith('<script type="application/ld+json">'));
    assert.ok(htmlScript.endsWith('</script>'));

    const interno = htmlScript
      .replace(/^<script type="application\/ld\+json">/, '')
      .replace(/<\/script>$/, '');

    assert.ok(!interno.includes('</script'), 'JSON-LD não pode conter </script literal');
    assert.ok(!interno.includes('<!--'), 'JSON-LD não pode conter <!-- literal');
    assert.ok(!interno.includes('<'), 'JSON-LD deve escapar <');
    assert.ok(!interno.includes('>'), 'JSON-LD deve escapar >');
    assert.ok(!interno.includes('&'), 'JSON-LD deve escapar &');
    assert.ok(!interno.includes('\u2028'), 'JSON-LD deve escapar U+2028');
    assert.ok(!interno.includes('\u2029'), 'JSON-LD deve escapar U+2029');
    assert.deepEqual(JSON.parse(interno), payload);
  });
});

describe('HTML gerado — Metadados SEO, Open Graph, Twitter, JSON-LD e CSP (F4, RNF05, RN05)', () => {
  it('emite <title>, description, canonical, OG e Twitter Card únicos e válidos nas 5 páginas públicas', () => {
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ });
    const titulosVistos = new Set();
    const descricoesVistas = new Set();
    const ogTitulosVistos = new Set();
    const ogDescricoesVistas = new Set();

    for (const rota of ROTAS_PUBLICAS) {
      const html = paginas.get(rota);
      assert.ok(html, `${rota} deve existir no mapa gerado`);

      const titulos = extrairTitulos(html);
      assert.equal(titulos.length, 1, `${rota} deve ter exatamente 1 <title>`);
      assert.ok([...titulos[0]].length <= 60, `${rota} <title> deve ter <= 60 chars`);
      assert.equal(titulosVistos.has(titulos[0]), false, `Título duplicado em ${rota}`);
      titulosVistos.add(titulos[0]);

      const descricao = extrairMetaConteudo(html, 'name', 'description');
      assert.ok(descricao, `${rota} deve ter <meta name="description">`);
      const tamanhoDesc = [...descricao].length;
      assert.ok(
        tamanhoDesc >= 120 && tamanhoDesc <= 160,
        `${rota} description tem ${tamanhoDesc} chars (esperado 120–160)`,
      );
      assert.equal(descricoesVistas.has(descricao), false, `Description duplicada em ${rota}`);
      descricoesVistas.add(descricao);

      const urlCanonicaEsperada = rota === 'index.html'
        ? `${URL_BASE_CANONICA}/`
        : `${URL_BASE_CANONICA}/${rota}`;
      const canonical = extrairCanonical(html);
      assert.equal(canonical, urlCanonicaEsperada, `${rota} canonical deve ser absoluto`);
      assert.ok(canonical.startsWith('https://'));

      const ogUrl = extrairMetaConteudo(html, 'property', 'og:url');
      assert.equal(ogUrl, canonical, `${rota} og:url deve igualar canonical`);

      const ogTitle = extrairMetaConteudo(html, 'property', 'og:title');
      const ogDescription = extrairMetaConteudo(html, 'property', 'og:description');
      assert.equal(ogTitle, titulos[0], `${rota} og:title deve corresponder ao título da página`);
      assert.equal(ogDescription, descricao, `${rota} og:description deve corresponder à descrição`);
      assert.equal(ogTitulosVistos.has(ogTitle), false, `og:title duplicado em ${rota}`);
      assert.equal(ogDescricoesVistas.has(ogDescription), false, `og:description duplicado em ${rota}`);
      ogTitulosVistos.add(ogTitle);
      ogDescricoesVistas.add(ogDescription);

      assert.equal(extrairMetaConteudo(html, 'property', 'og:type'), 'website');
      assert.ok(extrairMetaConteudo(html, 'property', 'og:site_name'));
      assert.equal(extrairMetaConteudo(html, 'property', 'og:locale'), 'pt_BR');
      assert.equal(
        extrairMetaConteudo(html, 'property', 'og:image'),
        `${URL_BASE_CANONICA}/assets/og-cover.png`,
      );
      assert.equal(extrairMetaConteudo(html, 'property', 'og:image:width'), '1200');
      assert.equal(extrairMetaConteudo(html, 'property', 'og:image:height'), '630');
      assert.equal(extrairMetaConteudo(html, 'property', 'og:image:type'), 'image/png');
      assert.ok(extrairMetaConteudo(html, 'property', 'og:image:alt'));
      assert.equal(extrairMetaConteudo(html, 'name', 'twitter:card'), 'summary_large_image');
    }
  });

  it('emite JSON-LD Person + WebSite válido apenas em index.html e sem dados sensíveis (LGPD)', () => {
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ });

    for (const [rota, html] of paginas.entries()) {
      const blocos = extrairJsonLd(html);
      if (rota !== 'index.html') {
        assert.equal(blocos.length, 0, `${rota} não deve conter JSON-LD`);
        continue;
      }

      assert.equal(blocos.length, 1, 'index.html deve conter exatamente 1 script JSON-LD');
      const jsonBruto = blocos[0];
      assert.ok(!jsonBruto.includes(PERFIL.contato.email), 'JSON-LD não pode expor e-mail');
      assert.ok(!jsonBruto.includes('"email"'), 'JSON-LD não pode conter campo email');
      assert.ok(!jsonBruto.includes('"address"'), 'JSON-LD não pode conter campo address');

      const grafo = JSON.parse(jsonBruto);
      assert.equal(grafo['@context'], 'https://schema.org');
      assert.ok(Array.isArray(grafo['@graph']));

      const pessoa = grafo['@graph'].find((item) => item['@type'] === 'Person');
      const site = grafo['@graph'].find((item) => item['@type'] === 'WebSite');
      assert.ok(pessoa, 'JSON-LD deve conter entidade Person');
      assert.ok(site, 'JSON-LD deve conter entidade WebSite');

      assert.equal(pessoa['@id'], `${URL_BASE_CANONICA}/#pessoa`);
      assert.equal(pessoa.name, PERFIL.nomeCompleto);
      assert.equal(pessoa.alternateName, PERFIL.nome);
      assert.equal(pessoa.url, `${URL_BASE_CANONICA}/`);
      assert.equal(pessoa.image, `${URL_BASE_CANONICA}/assets/foto.jpg`);
      assert.equal(pessoa.jobTitle, 'Estudante de Ciência da Computação');
      assert.deepEqual(pessoa.affiliation, {
        '@type': 'CollegeOrUniversity',
        name: PERFIL.formacao[0].instituicao,
      });
      assert.deepEqual(pessoa.knowsAbout, [...PERFIL.stack.linguagens]);
      assert.deepEqual(pessoa.sameAs, [PERFIL.contato.github, PERFIL.contato.linkedin]);

      assert.equal(site['@id'], `${URL_BASE_CANONICA}/#site`);
      assert.equal(site.url, `${URL_BASE_CANONICA}/`);
      assert.equal(site.name, 'Cauã Parente · Portfólio');
      assert.equal(site.inLanguage, 'pt-BR');
      assert.deepEqual(site.author, { '@id': `${URL_BASE_CANONICA}/#pessoa` });
    }
  });

  it('mantém apenas o script de tema em extrairScriptsInlineExecutaveis nas 6 páginas', () => {
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ });
    for (const [rota, html] of paginas.entries()) {
      const scripts = extrairScriptsInlineExecutaveis(html);
      assert.equal(
        scripts.length,
        1,
        `${rota} deve possuir apenas 1 script inline executável para preservar o hash CSP`,
      );
    }
  });

  it('configura 404.html com noindex e sem canonical ou tags Open Graph', () => {
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ });
    const html404 = paginas.get('404.html');
    assert.ok(html404, '404.html deve ser gerada');
    assert.equal(extrairMetaConteudo(html404, 'name', 'robots'), 'noindex');
    assert.equal(extrairCanonical(html404), null);
    assert.equal(extrairMetaConteudo(html404, 'property', 'og:title'), null);
    assert.equal(extrairMetaConteudo(html404, 'property', 'og:url'), null);
    assert.equal(extrairMetaConteudo(html404, 'property', 'og:image'), null);
  });

  it('falha no build quando uma página indexável viola limites de título ou descrição', (t) => {
    const paginasInvalidas = PAGINAS.map((pagina, indice) =>
      indice === 0 ? { ...pagina, descricao: 'Curta demais.' } : pagina,
    );
    assert.throws(
      () => montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ, paginas: paginasInvalidas }),
      /descrição|descricao/i,
    );
    void t;
  });
});

describe('robots.txt e sitemap.xml determinísticos (Task 5.2, RNF05)', () => {
  it('gera robots.txt com User-agent, Allow, linha em branco e Sitemap absoluto', () => {
    const robots = gerarRobotsTxt(URL_BASE_CANONICA);
    assert.equal(
      robots,
      `User-agent: *\nAllow: /\n\nSitemap: ${URL_BASE_CANONICA}/sitemap.xml\n`,
    );
    assert.ok(!robots.includes('\r'));
  });

  it('gera sitemap.xml bem-formado com as 5 rotas públicas, sem 404.html e saída determinística', () => {
    const xml1 = gerarSitemapXml(PAGINAS, { urlBase: URL_BASE_CANONICA });
    const xml2 = gerarSitemapXml(PAGINAS, { urlBase: URL_BASE_CANONICA });
    assert.equal(xml1, xml2);
    assert.ok(!xml1.includes('\r'));
    assert.ok(xml1.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n'));
    assert.ok(xml1.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
    assert.ok(xml1.trimEnd().endsWith('</urlset>'));
    assert.ok(!xml1.includes('404.html'));

    const blocosUrl = [...xml1.matchAll(/<url>[\s\S]*?<\/url>/g)].map((m) => m[0]);
    assert.equal(blocosUrl.length, 5);

    const locs = [...xml1.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    const lastmods = [...xml1.matchAll(/<lastmod>(.*?)<\/lastmod>/g)].map((m) => m[1]);
    assert.equal(locs.length, 5);
    assert.equal(lastmods.length, 5);
    assert.deepEqual(locs, [
      `${URL_BASE_CANONICA}/`,
      `${URL_BASE_CANONICA}/portfolio.html`,
      `${URL_BASE_CANONICA}/certificados.html`,
      `${URL_BASE_CANONICA}/biografia.html`,
      `${URL_BASE_CANONICA}/curriculo.html`,
    ]);
    for (const data of lastmods) {
      assert.equal(data, DATA_ULTIMA_ATUALIZACAO);
      assert.match(data, /^\d{4}-\d{2}-\d{2}$/);
    }

    const xmlCustom = gerarSitemapXml(PAGINAS, {
      urlBase: URL_BASE_CANONICA,
      dataAtualizacao: '2026-12-20',
    });
    assert.ok(xmlCustom.includes('<lastmod>2026-12-20</lastmod>'));
  });

  it('escapa caracteres especiais XML em sitemap.xml e retorna Map em montarArquivosSeo', () => {
    const mapa = montarArquivosSeo({ paginas: PAGINAS, urlBase: URL_BASE_CANONICA });
    assert.deepEqual([...mapa.keys()], ['robots.txt', 'sitemap.xml']);

    const xmlComEspeciais = gerarSitemapXml(
      [{ arquivoSaida: "busca&'<>\"teste.html", indexavel: true }],
      { urlBase: URL_BASE_CANONICA },
    );
    assert.ok(xmlComEspeciais.includes('&amp;'));
    assert.ok(xmlComEspeciais.includes('&apos;') || xmlComEspeciais.includes('%27'));
  });
});

describe('Banner Open Graph assets/og-cover.png (Task 5.1, RNF05)', () => {
  it('preserva o nome completo e assina a capa apenas com C maiúsculo (RF-06)', () => {
    const html = gerarHtmlOgCover();
    const nome = html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1];
    assert.equal(nome?.replace(/<[^>]+>/g, '').trim(), 'Cauã Parente');
    assert.equal(html.match(/class="monograma"[^>]*>([^<]*)</)?.[1].trim(), 'C');
  });

  it('existe e possui assinatura PNG, chunk IHDR 1200x630 big-endian e tamanho <= 300 KB', () => {
    const caminhoOg = path.join(DIRETORIO_RAIZ, 'assets', 'og-cover.png');
    assert.ok(fs.existsSync(caminhoOg), 'assets/og-cover.png deve existir');

    const stats = fs.statSync(caminhoOg);
    assert.ok(
      stats.size > 0 && stats.size <= 300 * 1024,
      `assets/og-cover.png deve ter <= 300 KB (atual: ${stats.size} bytes)`,
    );

    const buffer = fs.readFileSync(caminhoOg);
    const assinaturaPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.ok(buffer.subarray(0, 8).equals(assinaturaPng), 'Assinatura PNG inválida');
    assert.equal(buffer.subarray(12, 16).toString('ascii'), 'IHDR', 'Primeiro chunk deve ser IHDR');
    assert.equal(buffer.readUInt32BE(16), 1200, 'Largura PNG deve ser 1200 px');
    assert.equal(buffer.readUInt32BE(20), 630, 'Altura PNG deve ser 630 px');
  });
});
