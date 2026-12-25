import { PROJETOS } from '../../dados/projetos.js';
import { test, expect } from './fixtures.mjs';

const PAGINAS = [
  ['/', '.hero-texto, .projeto-descricao'],
  ['/portfolio.html', '.intro, .projeto-descricao'],
  ['/certificados.html', '.intro, .cert-detalhe'],
  ['/biografia.html', '.bio-texto p, .linha-do-tempo p'],
  ['/curriculo.html', '.cv-descricao, .cv-resumo-texto'],
  ['/404.html', '.erro h1 + p'],
];

test('alvos de toque do cabeçalho, filtros e demonstração medem pelo menos 44 px', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const conferir = async seletor => {
    const alvos = page.locator(seletor);
    await expect(alvos.first()).toBeVisible();
    const pequenos = await alvos.evaluateAll(lista => lista.filter(alvo =>
      alvo.offsetWidth < 44 || alvo.offsetHeight < 44,
    ).map(alvo => alvo.id || alvo.className));
    expect.soft(pequenos).toEqual([]);
  };
  await page.goto('/certificados.html');
  await conferir('.cabecalho button:visible, .chip:visible');
  await page.goto('/portfolio.html');
  await conferir('.filtros select, .com-demo');
  if (isMobile) await conferir('.tags .tag-link');
  await page.getByRole('button', { name: /Assistir: HEALTH-SEC/ }).click();
  await conferir('.dialogo-demo .botao-icone');
});

test('cabeçalho mantém os comandos acessíveis no espaço útil do zoom de 200%', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/portfolio.html');
  for (const largura of [160, 180, 187, 195, 384, 640, 720]) {
    await page.setViewportSize({ width: largura, height: 422 });
    const medidas = await page.locator('.cabecalho .botoes button').evaluateAll(botoes =>
      botoes.map(botao => botao.getBoundingClientRect()).map(({ left, right, width, height }) =>
        left >= 0 && right <= globalThis.innerWidth && width >= 44 && height >= 44),
    );
    expect(medidas, `Comandos a ${largura}px`).toEqual([true, true, true, true, true]);
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', largura);
    await page.locator('#botao-menu').click();
    await expect(page.locator('.menu a').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#botao-menu')).toBeFocused();
  }
});

test('descrições e marca do rodapé com letras espaçadas cabem a 160 px úteis', async ({ page }) => {
  await page.setViewportSize({ width: 160, height: 422 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/portfolio.html');
  // Exercitar uma largura de texto maior mesmo em sistemas com fontes estreitas.
  const textos = page.locator('.projeto-descricao, .rodape-marca');
  await textos.evaluateAll(elementos => {
    for (const elemento of elementos) elemento.style.letterSpacing = '0.12em';
  });
  const excessos = await textos.evaluateAll(elementos => elementos
    .filter(elemento => elemento.scrollWidth > elemento.parentElement.clientWidth + 1)
    .map(elemento => elemento.className));
  expect(excessos).toEqual([]);
  await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 160);
});

test('Atalho / mantém a busca visível e com texto a 200% (H2)', async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 900, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/portfolio.html');
  const busca = page.getByRole('searchbox', { name: 'Buscar projetos' });
  await page.evaluate(() => {
    globalThis.document.documentElement.style.fontSize = '200%';
    globalThis.scrollTo(0, 2400);
  });
  await page.keyboard.press('/');

  await expect(busca).toBeFocused();
  await expect(busca).toBeInViewport({ ratio: 1 });
  const medidas = await busca.evaluate((campo) => {
    const documento = campo.ownerDocument;
    const raiz = documento.documentElement;
    const caixa = campo.getBoundingClientRect();
    const centro = documento.elementFromPoint(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
    return {
      topo: caixa.top,
      fimCabecalho: documento.querySelector('.cabecalho').getBoundingClientRect().bottom,
      centroLivre: centro === campo,
      excesso: raiz.scrollWidth - raiz.clientWidth,
    };
  });
  expect(medidas.topo).toBeGreaterThanOrEqual(medidas.fimCabecalho);
  expect(medidas.centroLivre).toBe(true);
  expect(medidas.excesso).toBe(0);
});

for (const [rota, seletorTexto] of PAGINAS) {
  test(`Marca, títulos e leitura sem fontes web em ${rota} (RF-02, RF-06)`, async ({ page }) => {
    await page.route('**/*.woff2', rotaFonte => rotaFonte.fulfill({ status: 204 }));
    await page.goto(rota);
    const marca = page.getByRole('link', { name: 'Cauã Parente, página inicial', exact: true });
    await expect(marca).toHaveCount(1);
    await expect(marca).toHaveAttribute('href', 'index.html');
    await expect(marca.getByText('Cauã Parente', { exact: true })).toBeVisible();
    const simbolo = marca.locator('.marca-logo');
    await expect(simbolo).toHaveAttribute('aria-hidden', 'true');
    await expect(simbolo).toBeVisible();
    await expect(marca).toHaveText('Cauã Parente');
    const inicial = await simbolo.evaluate((el) => globalThis.getComputedStyle(el, '::before').content);
    expect.soft(inicial).toBe('"C"');

    const icone = await page.locator('link[rel="icon"]').getAttribute('href');
    expect.soft(decodeURIComponent(icone).match(/<text\b[^>]*>(.*?)<\/text>/s)?.[1]).toBe('C');
    const familias = await page.evaluate(() => [...globalThis.document.fonts].map(f => f.family.replaceAll('"', '')));
    expect.soft(familias.sort()).toEqual(['Geist', 'Geist Mono']);

    const titulo = page.getByRole('heading', { level: 1 });
    await expect(titulo).toBeVisible();
    if (rota === '/') await expect(titulo).toHaveAccessibleName('Cauã Henrique Cardozo Carneiro Parente');
    const destaques = await page.locator('main :is(h1, h2, h3) em').evaluateAll((palavras) =>
      palavras.filter((palavra) => {
        const estilo = globalThis.getComputedStyle(palavra);
        const pai = globalThis.getComputedStyle(palavra.closest('h1, h2, h3'));
        return estilo.fontStyle !== 'normal' || estilo.fontFamily !== pai.fontFamily ||
          estilo.color !== pai.color || estilo.backgroundImage !== 'none' ||
          estilo.animationName.includes('brilho');
      }).map((palavra) => palavra.textContent),
    );
    expect.soft(destaques, 'Palavras com destaque automático nos títulos').toEqual([]);

    const textos = page.locator(seletorTexto);
    await expect(textos.first()).toBeVisible();
    const tamanhos = await textos.evaluateAll((elementos) =>
      elementos.map((elemento) => parseFloat(globalThis.getComputedStyle(elemento).fontSize)),
    );
    expect.soft(Math.min(...tamanhos), 'Tamanho mínimo do texto comum').toBeGreaterThanOrEqual(16);

    // As fontes locais estão indisponíveis. Conferir o recorte local além do overflow da página.
    const cortes = await page.locator('html, .marca, main h1, .capa-acao').evaluateAll((elementos) =>
      elementos.filter((e) => e.scrollWidth > e.clientWidth + 1 ||
        (e.matches('.capa-acao') && e.scrollHeight > e.clientHeight + 1))
        .map((e) => e.className || e.tagName),
    );
    expect(cortes, 'Elementos com texto cortado ou rolagem lateral').toEqual([]);
  });
}

for (const rota of ['/', '/portfolio.html']) {
  test(`ação principal única mesmo sem imagem em ${rota}`, async ({ page, monitor }) => {
    monitor.permitir404('/midia/health-sec.webp');
    monitor.permitir404('/midia/health-sec-768.webp');
    await page.route('**/midia/health-sec*.webp', rotaImagem => rotaImagem.fulfill({ status: 404 }));
    await page.goto(rota);
    const artigos = page.locator('article.projeto, article.destaque');
    await expect(artigos).toHaveCount(rota === '/' ? 4 : PROJETOS.length);
    const itens = await artigos.evaluateAll(lista => lista.map(artigo => {
      const titulo = artigo.querySelector('h2, h3');
      const capa = artigo.querySelector('.projeto-capa, .capa-tipografica');
      return {
        titulo: titulo.textContent,
        acionadores: artigo.querySelectorAll('[data-demo]').length,
        capaDepois: capa ? Boolean(titulo.compareDocumentPosition(capa) & globalThis.Node.DOCUMENT_POSITION_FOLLOWING) : null,
      };
    }));
    for (const item of itens) {
      const projeto = PROJETOS.find(p => p.titulo === item.titulo);
      const temDemo = Boolean(projeto.demos?.length);
      expect(item.acionadores, item.titulo).toBe(temDemo ? 1 : 0);
      expect(item.capaDepois, item.titulo).toBe(temDemo ? true : null);
    }
    const botao = page.getByRole('button', { name: /^Assistir: HEALTH-SEC/ });
    await botao.scrollIntoViewIfNeeded();
    const imagem = artigos.first().locator('img');
    await expect(imagem).toHaveJSProperty('complete', true);
    await expect(imagem).toHaveJSProperty('naturalWidth', 0);
    await botao.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog').locator('video')).toHaveAttribute('src', 'midia/health-sec.mp4');
    await page.keyboard.press('Escape');
    await expect(botao).toBeFocused();
  });
}

test('capas sem demo aparecem na grade e o filtro de demonstrações aceita teclado', async ({ page }) => {
  await page.goto('/portfolio.html');
  const grade = page.locator('#lista-projetos');
  const semDemo = PROJETOS.filter(projeto => !projeto.demos?.length);
  const comDemo = PROJETOS.length - semDemo.length;
  await expect(grade.locator('.capa-estatica')).toHaveCount(semDemo.length);
  for (const projeto of semDemo) {
    const artigo = grade.getByRole('article', { name: projeto.titulo, exact: true });
    const imagem = artigo.locator('.capa-estatica img');
    await imagem.scrollIntoViewIfNeeded();
    await imagem.evaluate(img => img.decode());
    await expect(artigo.locator('[data-demo]')).toHaveCount(0);
    await expect(imagem).toHaveAttribute('src', projeto.capa);
  }
  const filtro = page.getByRole('checkbox', { name: /Com demonstração/ });
  await filtro.focus();
  await page.keyboard.press('Space');
  await expect(filtro).toBeChecked();
  await expect(grade.locator('article')).toHaveCount(comDemo);
  await expect(grade.locator('.capa-estatica')).toHaveCount(0);
  await page.locator('#total-demo').click();
  await expect(filtro).not.toBeChecked();
  await expect(grade.locator('.capa-estatica')).toHaveCount(semDemo.length);
});

test('título e Assistir cabem na primeira tela sem sobreposição (CS-01)', async ({ page }) => {
  await page.goto('/portfolio.html');
  const primeiro = page.getByRole('article', { name: /HEALTH-SEC/ });
  await expect(primeiro).toBeVisible();
  await expect(primeiro.locator('img')).toHaveAttribute('loading', 'eager');
  await expect(primeiro.locator('img')).toHaveAttribute('fetchpriority', 'high');
  await expect(page.locator('#lista-projetos img[fetchpriority="high"]')).toHaveCount(1);
  await primeiro.evaluate(async artigo => {
    await artigo.ownerDocument.fonts.ready;
    await Promise.all(artigo.closest('li').getAnimations().map(a => a.finished));
  });
  expect(await page.evaluate(() => globalThis.scrollY)).toBe(0);
  for (const alvo of [primeiro.getByRole('heading'), primeiro.getByText('Assistir', { exact: true })]) {
    const medidas = await alvo.evaluate(el => {
      const doc = el.ownerDocument;
      const r = el.getBoundingClientRect();
      const controle = el.closest('button') || el;
      const livre = [r.left + 4, r.x + r.width / 2, r.right - 4].every(x =>
        [r.top + 4, r.y + r.height / 2, r.bottom - 4].every(y => controle.contains(doc.elementFromPoint(x, y))));
      return { topo: r.top, fim: r.bottom, altura: doc.documentElement.clientHeight, livre };
    });
    expect(medidas.topo).toBeGreaterThanOrEqual(0);
    expect(medidas.fim).toBeLessThanOrEqual(medidas.altura);
    expect(medidas.livre).toBe(true);
  }
});
