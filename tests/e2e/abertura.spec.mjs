import { test, expect } from './fixtures.mjs';
import { PROJETOS } from '../../dados/projetos.js';

test('texto a 200% mantém listas, faixa e contato dentro da página', async ({ page, isMobile }) => {
  await page.setViewportSize({ width: isMobile ? 320 : 1024, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const cortes = await page.evaluate(() => {
    const doc = globalThis.document;
    doc.documentElement.style.fontSize = '200%';
    const alvos = doc.querySelectorAll('.cert-acao, .contato-lista a, .faixa-trilho span:not(.copia), .hero a, .totais li');
    return [...alvos].filter(e => {
      const r = e.getBoundingClientRect();
      return r.left < 0 || r.right > doc.documentElement.clientWidth;
    }).map(e => e.textContent.trim());
  });
  expect(cortes).toEqual([]);
});

test('nome e retrato entram com as três ações disponíveis desde o início', async ({ page }) => {
  const sessao = await page.context().newCDPSession(page);
  await sessao.send('Animation.enable');
  await sessao.send('Animation.setPlaybackRate', { playbackRate: 0.05 });
  await page.goto('/');
  await page.locator('html.pronto').waitFor({ state: 'attached' });
  const hero = page.locator('.hero');
  const animacoes = await hero.evaluate(e => e.getAnimations({ subtree: true })
    .filter(a => ['linha-sobe', 'revela-baixo'].includes(a.animationName))
    .map(a => [a.animationName, a.effect.getTiming().delay, a.effect.getTiming().duration]));
  expect.soft(animacoes).toEqual([['linha-sobe', 0, 700], ['revela-baixo', 100, 850]]);
  expect.soft(await hero.locator('.foto-moldura').evaluate(e => [
    globalThis.getComputedStyle(e, '::after').content, globalThis.getComputedStyle(e.querySelector('img')).filter,
  ])).toEqual(['none', 'none']);
  expect.soft(await hero.locator('[data-disponibilidade]').evaluate(e => globalThis.getComputedStyle(e).borderTopWidth)).toBe('0px');
  const destinos = await hero.getByRole('link').evaluateAll(links => links.map(a => {
    const r = a.getBoundingClientRect();
    const estilo = globalThis.getComputedStyle(a);
    return {
      texto: a.textContent.trim(), href: a.getAttribute('href'),
      preenchido: estilo.backgroundColor !== 'rgba(0, 0, 0, 0)',
      sublinhado: estilo.textDecorationLine === 'underline',
      pronto: a.checkVisibility({ opacityProperty: true }) && r.height >= 44 && r.width >= 44 &&
        a.contains(a.ownerDocument.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
    };
  }));
  expect.soft(destinos).toEqual([
    { texto: 'Ver projetos', href: 'portfolio.html', preenchido: true, sublinhado: false, pronto: true },
    { texto: 'Currículo', href: 'curriculo.html', preenchido: false, sublinhado: true, pronto: true },
    { texto: 'Contato', href: '#contato', preenchido: false, sublinhado: true, pronto: true },
  ]);
  expect(await hero.locator('a svg').count()).toBe(0);
});

for (const modo of ['reduce', 'no-preference']) {
  test(`primeira tela sem rolagem com movimento ${modo}`, async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: modo });
    await page.goto('/');
    const titulo = page.locator(isMobile ? '#titulo-destaques' : '#destaques h3').first();
    const limites = await titulo.evaluate(e => {
      const r = e.getBoundingClientRect();
      return [r.top, r.bottom, e.ownerDocument.querySelector('header').getBoundingClientRect().bottom, globalThis.scrollY];
    });
    expect(limites[3]).toBe(0);
    expect(limites[0]).toBeGreaterThan(limites[2]);
    expect(limites[1]).toBeLessThanOrEqual(page.viewportSize().height);
    await expect(titulo).toBeInViewport({ ratio: 1 });
  });
}

test('destaques exibem os resumos na ordem aprovada e cada estudo identifica a contribuição', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#destaques h3')).toHaveText([
    'HEALTH-SEC · Sala de Vacina', 'SENSE · SEBRAE-PE', 'Revitaliza Recife', 'CESAR 30 anos',
  ]);
  for (const projeto of PROJETOS.filter(p => p.destaque)) {
    const artigo = page.getByRole('article', { name: projeto.titulo });
    expect(projeto.resumoDestaque).toBeTruthy();
    await expect(artigo.locator('.projeto-descricao')).toHaveText(projeto.resumoDestaque);
    await expect(artigo.locator('.projeto-contexto')).toHaveText(projeto.contexto);
    expect.soft(await artigo.locator('.destaque-indice').count()).toBe(0);
    const ordem = await artigo.locator('h3, .projeto-contexto, .revelar-midia').evaluateAll(elementos =>
      elementos.map(e => e.tagName));
    expect.soft(ordem).toEqual(['H3', 'P', 'DIV']);
    const estudo = artigo.getByRole('button', { name: /Ler estudo de caso/ });
    await estudo.click();
    await expect(page.getByRole('dialog')).toContainText(projeto.estudoDeCaso.meuPapel);
    await page.keyboard.press('Escape');
    await expect(estudo).toBeFocused();
  }
});

test('fechar a paleta no mesmo quadro da demo não reabre o estudo do destaque', async ({ page }) => {
  await page.goto('/');
  const estudo = page.locator('#destaques').getByRole('button', { name: /Ler estudo de caso: HEALTH-SEC/ });
  await estudo.click();
  await page.locator('[data-estudo-demo]').click();
  const demo = page.locator('.dialogo-demo[open]');
  await demo.evaluate(e => new Promise(resolve => {
    e.addEventListener('close', () => resolve(), { once: true });
    const atalho = () => e.ownerDocument.dispatchEvent(new globalThis.KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    atalho();
    atalho();
  }));
  expect(new URL(page.url()).searchParams.get('projeto')).toBeNull();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await estudo.click();
  await page.locator('[data-estudo-demo]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-estudo-demo]')).toBeFocused();
});

test('resumo editorial opcional é texto literal, vazio preserva a descrição', async ({ page }) => {
  await page.route('**/dados/projetos.js', async rota => {
    const resposta = await rota.fetch();
    const amostra = `
      const amostras = PROJETOS.filter(p => p.destaque);
      amostras[0].resumoDestaque = " Exemplo <b>literal</b> ";
      amostras[1].resumoDestaque = "  ";
      delete amostras[2].resumoDestaque;
      delete amostras[3].resumoDestaque;`;
    await rota.fulfill({ response: resposta, body: await resposta.text() + amostra });
  });
  await page.goto('/');
  const textos = await page.locator('#destaques .projeto-descricao').allTextContents();
  expect(textos).toEqual(['Exemplo <b>literal</b>', ...PROJETOS.filter(p => p.destaque).slice(1).map(p => p.descricao)]);
});

test('a leitura em voz alta ignora os trilhos e lê a ficha completa uma vez', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(globalThis, 'speechSynthesis', {
    value: { speak(fala) { this.texto = fala.text; }, cancel() { this.texto = ''; } },
  }));
  for (const rota of ['/', '/biografia.html']) {
    await page.goto(rota);
    await page.locator('#falar').click();
    const fala = await page.evaluate(() => globalThis.speechSynthesis.texto);
    if (rota === '/') {
      expect.soft(fala.match(/Raylib/gi) ?? []).toHaveLength(2);
      expect.soft(fala.match(/Projetos em destaque/gi) ?? []).toHaveLength(1);
    } else {
      expect(fala.split('MySQL · redes · finlandês')).toHaveLength(2);
    }
  }
});
