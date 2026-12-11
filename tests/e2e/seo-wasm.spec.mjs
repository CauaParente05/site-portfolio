import { test, expect } from './fixtures.mjs';

const ORIGEM_CANONICA = 'https://site-portfolio-pied-iota.vercel.app';
const ROTAS_PUBLICAS = [
  '/',
  '/portfolio.html',
  '/certificados.html',
  '/biografia.html',
  '/curriculo.html',
];

const JOGOS_WASM = [
  { slug: 'metroid', avisoPeso: '~15 MB' },
  { slug: 'revitaliza', avisoPeso: '~8 MB' },
];

const PADROES_ARQUIVOS_PESADOS_WASM = [/\/jogo\.js(?:$|\?)/, /\/jogo\.wasm(?:$|\?)/, /\/jogo\.data(?:$|\?)/];

test.describe('SEO técnico, prévia social, cache e pré-tela WASM (F4, RN10, RNF01, RNF03, RNF05)', () => {
  test('valida canonical, Open Graph, Twitter Card e meta description nas 5 páginas públicas', async ({
    page,
    monitor,
  }) => {
    for (const rota of ROTAS_PUBLICAS) {
      await page.goto(rota, { waitUntil: 'domcontentloaded' });

      const metadados = await page.evaluate(() => {
        const doc = globalThis.document;
        const obterConteudo = (seletor) => doc.querySelector(seletor)?.getAttribute('content') ?? null;

        return {
          title: doc.title,
          canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
          ogUrl: obterConteudo('meta[property="og:url"]'),
          ogImage: obterConteudo('meta[property="og:image"]'),
          ogTitle: obterConteudo('meta[property="og:title"]'),
          twitterCard: obterConteudo('meta[name="twitter:card"]'),
          description: obterConteudo('meta[name="description"]'),
        };
      });

      expect(metadados.canonical, `${rota}: canonical deve existir`).toBeTruthy();
      expect(metadados.canonical.startsWith(ORIGEM_CANONICA), `${rota}: canonical deve usar origem canônica`).toBe(
        true,
      );
      expect(metadados.canonical, `${rota}: canonical deve ser igual a og:url`).toBe(metadados.ogUrl);

      expect(metadados.ogImage, `${rota}: og:image deve ser absoluto e apontar para /assets/og-cover.png`).toMatch(
        /^https:\/\/.+\/assets\/og-cover\.png$/,
      );
      expect(metadados.ogTitle, `${rota}: og:title deve coincidir com document.title`).toBe(metadados.title);
      expect(metadados.twitterCard, `${rota}: twitter:card deve ser summary_large_image`).toBe(
        'summary_large_image',
      );

      expect(metadados.description, `${rota}: meta description deve existir`).toBeTruthy();
      const tamanhoDescricao = [...metadados.description].length;
      expect(tamanhoDescricao, `${rota}: meta description deve ter entre 120 e 160 caracteres`).toBeGreaterThanOrEqual(
        120,
      );
      expect(tamanhoDescricao, `${rota}: meta description deve ter entre 120 e 160 caracteres`).toBeLessThanOrEqual(
        160,
      );

      await monitor.verificarSemErros();
    }
  });

  test('Home publica JSON-LD com Person e WebSite, sem dados pessoais sensíveis e sem violações de CSP', async ({
    page,
    monitor,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const resultadoJsonLd = await page.evaluate(() => {
      const scripts = [...globalThis.document.querySelectorAll('script[type="application/ld+json"]')];
      return scripts.map((el) => el.textContent ?? '');
    });

    expect(resultadoJsonLd.length, 'Home deve conter ao menos 1 bloco application/ld+json').toBeGreaterThanOrEqual(1);

    const textoBruto = resultadoJsonLd[0];
    const dados = JSON.parse(textoBruto);
    const grafo = dados['@graph'];

    expect(Array.isArray(grafo), 'JSON-LD deve conter @graph como array').toBe(true);

    const tipos = grafo.map((item) => item['@type']);
    expect(tipos).toContain('Person');
    expect(tipos).toContain('WebSite');

    const pessoa = grafo.find((item) => item['@type'] === 'Person');
    expect(pessoa.email).toBeUndefined();
    expect(pessoa.address).toBeUndefined();
    expect(pessoa.telephone).toBeUndefined();
    expect(textoBruto, 'JSON-LD não deve expor endereço de e-mail').not.toMatch(
      /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
    );
    expect(textoBruto, 'JSON-LD não deve expor endereço residencial').not.toMatch(
      /\b(rua|avenida|av\.|travessa|cep|apartamento|apto\.?)\b/i,
    );

    await monitor.verificarSemErros();
  });

  test('robots.txt e sitemap.xml respondem HTTP 200 com XML válido e 5 URLs absolutas sem 404', async ({
    page,
    request,
  }) => {
    const respostaRobots = await request.get('/robots.txt');
    expect(respostaRobots.status()).toBe(200);
    const textoRobots = await respostaRobots.text();
    expect(textoRobots).toContain('Sitemap:');

    const respostaSitemap = await request.get('/sitemap.xml');
    expect(respostaSitemap.status()).toBe(200);
    expect(respostaSitemap.headers()['content-type'] ?? '').toMatch(/xml/i);

    const xmlSitemap = await respostaSitemap.text();
    const analiseXml = await page.evaluate((xml) => {
      const documento = new globalThis.DOMParser().parseFromString(xml, 'application/xml');
      const erros = documento.querySelectorAll('parsererror').length;
      const locs = [...documento.querySelectorAll('loc')].map((no) => no.textContent?.trim() ?? '');
      return { erros, locs };
    }, xmlSitemap);

    expect(analiseXml.erros, 'sitemap.xml não pode conter <parsererror>').toBe(0);
    expect(analiseXml.locs).toHaveLength(5);
    for (const loc of analiseXml.locs) {
      expect(loc, `URL ${loc} deve ser absoluta`).toMatch(/^https:\/\/.+/);
      expect(loc, 'sitemap.xml não deve listar página 404').not.toContain('404');
    }
  });

  test('aplica Cache-Control em assets/WASM, mantém headers de segurança e não cacheia documento HTML raiz por 24h', async ({
    request,
  }) => {
    const respostaImagem = await request.get('/assets/og-cover.png');
    expect(respostaImagem.status()).toBe(200);
    const headersImagem = respostaImagem.headers();
    expect(headersImagem['content-type'] ?? '').toContain('image/png');
    expect(headersImagem['cache-control'] ?? '').toContain('max-age=86400');
    expect(headersImagem['strict-transport-security']).toBeTruthy();
    expect(headersImagem['x-content-type-options']).toBeTruthy();
    expect(headersImagem['cross-origin-resource-policy']).toBeTruthy();

    const respostaWasm = await request.head('/jogos/metroid/jogo.wasm');
    expect(respostaWasm.status()).toBe(200);
    expect(respostaWasm.headers()['cache-control'] ?? '').toContain('max-age=86400');

    const respostaHome = await request.get('/');
    expect(respostaHome.status()).toBe(200);
    expect(respostaHome.headers()['cache-control'] ?? '').not.toContain('max-age=86400');
  });

  for (const { slug, avisoPeso } of JOGOS_WASM) {
    test(`pré-tela WASM de ${slug} informa ${avisoPeso} e controles antes do download e atualiza progresso ao clicar em jogar`, async ({
      page,
      monitor,
    }) => {
      const requisicoes = [];
      page.on('request', (req) => {
        requisicoes.push(req.url());
      });

      await page.goto(`/jogos/${slug}/index.html`, { waitUntil: 'domcontentloaded' });

      const elementoAviso = page.locator('#aviso-peso');
      const botaoJogar = page.locator('#jogar');
      const tituloControles = page.getByRole('heading', { name: 'Controles' });

      await expect(elementoAviso).toBeVisible();
      await expect(elementoAviso).toContainText(avisoPeso);
      await expect(botaoJogar).toBeVisible();
      await expect(botaoJogar).toHaveAttribute('aria-describedby', 'aviso-peso');
      await expect(tituloControles).toBeVisible();

      const requisicoesPesadasAntesDoClique = requisicoes.filter((url) =>
        PADROES_ARQUIVOS_PESADOS_WASM.some((padrao) => padrao.test(url)),
      );
      expect(
        requisicoesPesadasAntesDoClique,
        `${slug}: não deve baixar jogo.js, jogo.wasm ou jogo.data antes do clique`,
      ).toEqual([]);

      await page.route('**/jogos/*/jogo.js', (rota) =>
        rota.fulfill({
          status: 200,
          contentType: 'application/javascript; charset=utf-8',
          body: "Module.setStatus('Downloading data... (7864320/15728640)');",
        }),
      );

      await botaoJogar.click();

      const telaCarregando = page.locator('#carregando');
      const textoEstado = page.locator('#estado');

      await expect(telaCarregando).toBeVisible();
      await expect(textoEstado).toContainText(/7,5(?:\s*MB)?\s+de\s+15,0\s*MB/);
      await expect(textoEstado).toContainText('50%');

      await monitor.verificarSemErros();
    });
  }
});
