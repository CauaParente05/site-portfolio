import { test, expect } from './fixtures.mjs';

const REDUZIR = 'Reduzir animações';
const ATIVAR = 'Ativar todas as animações';

async function congelarRelogio(page) {
  const agora = new Date('2026-12-23T12:00:00Z');
  await page.clock.install({ time: agora });
  await page.clock.pauseAt(new Date(agora.getTime() + 1000));
}

async function cameraLenta(page) {
  const sessao = await page.context().newCDPSession(page);
  await sessao.send('Animation.enable');
  await sessao.send('Animation.setPlaybackRate', { playbackRate: 0.05 });
}

test('aviso do sistema identifica a ação de retomada sem cobrir o primeiro título', async ({ page, isMobile }) => {
  await congelarRelogio(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.clock.runFor(1300);
  const aviso = page.locator('.toast');
  expect.soft(await aviso.textContent()).toContain(ATIVAR);
  expect(await aviso.locator('use').getAttribute('href')).toBe('#i-play');
  const caixa = await aviso.boundingBox();
  const titulo = await page.locator(isMobile ? '#titulo-destaques' : '#destaques h3').first().boundingBox();
  expect(caixa.y >= titulo.y + titulo.height || caixa.y + caixa.height <= titulo.y ||
    caixa.x >= titulo.x + titulo.width || caixa.x + caixa.width <= titulo.x).toBe(true);
});

test('aviso do sistema não substitui uma escolha rápida', async ({ page }) => {
  await congelarRelogio(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.keyboard.press('a');
  await page.clock.runFor(1300);
  expect(await page.locator('.toast').textContent()).toBe('Todas as animações ativadas');
});

for (const tema of ['escuro', 'claro']) {
  test.describe(`Movimento em tema ${tema}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((valor) => globalThis.localStorage.setItem('theme', valor), tema);
    });

    test('comando nomeado, dica, ícone e menu acompanham a ação', async ({ page, isMobile }) => {
      await page.goto('/');
      const topo = page.locator('#botao-movimento');
      if (isMobile) await page.getByRole('button', { name: 'Abrir menu' }).tap();
      const botao = isMobile ? page.locator('#menu button') : topo;
      for (const [nome, simbolo] of [[REDUZIR, '#i-pausar'], [ATIVAR, '#i-play']]) {
        expect.soft(await topo.getAttribute('data-dica')).toBe(nome + ' (A)');
        expect.soft(await topo.locator('use').getAttribute('href')).toBe(simbolo);
        await expect(botao).toHaveAccessibleName(nome);
        await expect(botao).not.toHaveAttribute('aria-pressed');
        expect(await botao.innerText()).toBe(nome);
        expect((await botao.boundingBox()).height).toBeGreaterThanOrEqual(44);
        if (isMobile) await botao.tap();
        else await botao.press('Space');
        expect(await page.locator('.toast use').getAttribute('href')).toBe(simbolo);
      }
      if (isMobile) {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeFocused();
        await topo.tap();
        await expect(topo).toHaveAccessibleName(ATIVAR);
      }
    });

    test('menu recolhido deixa só um comando acessível desde o primeiro quadro', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto('/');
      await cameraLenta(page);
      await page.setViewportSize({ width: 390, height: 844 });
      const comando = page.getByRole('button', { name: REDUZIR, exact: true });
      expect.soft(await comando.count()).toBe(1);
      await page.getByRole('button', { name: 'Abrir menu' }).press('Enter');
      await expect(page.locator('#menu button')).toBeFocused();
      await page.keyboard.press('Escape');
      expect(await comando.count()).toBe(1);
      await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeFocused();
    });

    test('paleta reflete cada troca e devolve o foco após Esc durante a entrada', async ({ page }) => {
      await cameraLenta(page);
      await page.goto('/');
      const gatilho = page.locator('#botao-paleta');
      await gatilho.click();
      await page.keyboard.press('Escape');
      await expect(gatilho).toBeFocused();
      for (const [nome, simbolo, proximo] of [[REDUZIR, '#i-pausar', ATIVAR], [ATIVAR, '#i-play', REDUZIR]]) {
        await page.keyboard.press('Control+k');
        const campo = page.locator('#paleta-entrada');
        await expect(campo).toBeFocused();
        expect.soft(await page.locator('#paleta').evaluate(e => globalThis.getComputedStyle(e).opacity)).toBe('1');
        await campo.pressSequentially('animacoes');
        const opcao = page.getByRole('option', { name: /animações/i });
        expect.soft(await opcao.innerText()).toContain(nome);
        expect.soft(await opcao.locator('use').getAttribute('href')).toBe(simbolo);
        await campo.press('End');
        await expect(opcao).toHaveAttribute('aria-selected', 'true');
        await campo.press('Enter');
        await expect(page.locator('#botao-movimento')).toHaveAccessibleName(proximo);
      }
    });

    test('Tab antecipa a entrada do Hero e revela a capa antes do primeiro quadro', async ({ page }) => {
      await cameraLenta(page);
      await page.goto('/');
      await page.locator('#conteudo').focus();
      await page.keyboard.press('Tab');
      await expect(page.locator('.acoes a').first()).toBeFocused();
      expect.soft(await page.locator('.acoes').evaluate(e => globalThis.getComputedStyle(e).opacity)).toBe('1');
      await page.getByRole('link', { name: 'Ver todos os projetos', exact: true }).first().focus();
      await page.keyboard.press('Tab');
      const capa = page.getByRole('button', { name: /^Assistir: HEALTH-SEC/ });
      await expect(capa).toBeFocused();
      expect.soft(await capa.evaluate(e => {
        const r = e.getBoundingClientRect();
        return e.contains(e.ownerDocument.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      })).toBe(true);
      expect(await capa.evaluate(e => {
        const estilo = globalThis.getComputedStyle(e.closest('.revelar-midia'));
        return [estilo.clipPath, estilo.opacity, globalThis.getComputedStyle(e).outlineStyle];
      })).toEqual(['none', '1', 'solid']);
      await capa.press('Enter');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(capa).toBeFocused();
    });

    test('Esc durante a transição da demonstração retorna ao botão de origem', async ({ page, isMobile }) => {
      await page.goto('/portfolio.html');
      const botao = page.getByRole('button', { name: /^Assistir: HEALTH-SEC/ });
      await botao.scrollIntoViewIfNeeded();
      await botao.evaluate(e => Promise.all(e.closest('.entrada').getAnimations().map(a => a.finished)));
      await cameraLenta(page);
      if (isMobile) await botao.tap();
      else await botao.click();
      const dialogo = page.getByRole('dialog');
      expect(await dialogo.evaluate(e => e.getAnimations().some(a => a.playState === 'running'))).toBe(true);
      await page.keyboard.press('Escape');
      await expect(dialogo).toHaveCount(0);
      await expect(botao).toBeFocused();
    });

    test('interrompe a contagem de 1400 ms e o rótulo no mesmo quadro', async ({ page }) => {
      await congelarRelogio(page);
      await page.goto('/certificados.html');
      const horas = page.locator('[data-numero="horas"]');
      const rotulo = page.locator('.migalhas > p');
      await horas.evaluate(e => new Promise(resolve => {
        e.scrollIntoView({ behavior: 'instant', block: 'center' });
        const observador = new globalThis.IntersectionObserver(([entrada]) => {
          if (!entrada.isIntersecting) return;
          observador.disconnect();
          resolve();
        });
        observador.observe(e);
      }));
      await page.clock.runFor(160);
      const parcial = Number(await horas.textContent());
      expect(parcial).toBeGreaterThan(0);
      expect(parcial).toBeLessThan(132);
      await page.keyboard.press('a');
      expect.soft(await horas.textContent()).toBe('132');
      expect.soft(await rotulo.locator('[aria-hidden]').textContent()).toBe(await rotulo.locator('.sr-only').textContent());
      for (const tecla of ['a', 'a', 'a']) await page.keyboard.press(tecla);
      await page.clock.runFor(64);
      expect.soft(await horas.textContent()).toBe('132');
      await page.clock.runFor(1500);
      expect(await horas.textContent()).toBe('132');
    });

    test('redução durante a abertura deixa o conteúdo final estável ao retomar', async ({ page }) => {
      await cameraLenta(page);
      await page.goto('/');
      const entrada = () => page.evaluate(() => {
        const estilo = seletor => globalThis.getComputedStyle(globalThis.document.querySelector(seletor));
        return [
          estilo('.acoes').opacity, estilo('.hero-nome .linha > span').transform,
          estilo('.foto-moldura').clipPath, estilo('.revelar-midia').clipPath,
        ];
      });
      await page.keyboard.press('a');
      expect.soft(await entrada()).toEqual(['1', 'none', 'none', 'none']);
      await page.keyboard.press('a');
      expect((await entrada()).slice(0, 3)).toEqual(['1', 'none', 'none']);
    });

    test('constelação desenha uma vez por quadro, suspende e volta com a aurora', async ({ page }) => {
      await page.goto('/');
      const desenhos = () => page.evaluate(async () => {
        const ctx = globalThis.document.querySelector('#constelacao').getContext('2d');
        const limpar = ctx.clearRect;
        let total = 0;
        ctx.clearRect = (...args) => { total++; limpar.apply(ctx, args); };
        const quadro = () => new Promise(resolve => globalThis.requestAnimationFrame(resolve));
        // Desconsidera a mudança de visibilidade e o redesenho estático de sincronização.
        await quadro();
        await quadro();
        total = 0;
        for (let i = 0; i < 4; i++) await quadro();
        ctx.clearRect = limpar;
        return total;
      });
      const ocultar = oculta => page.evaluate(valor => {
        Object.defineProperty(globalThis.document, 'hidden', { configurable: true, value: valor });
        globalThis.document.dispatchEvent(new globalThis.Event('visibilitychange'));
      }, oculta);
      const aurora = page.locator('.aurora i').first();
      const posicao = () => aurora.evaluate(e => globalThis.getComputedStyle(e).transform);
      await expect(aurora).toHaveCSS('animation-name', 'vagar');
      const inicial = await posicao();
      expect(await desenhos()).toBe(4);
      expect(await posicao()).not.toBe(inicial);
      await page.evaluate(() => globalThis.scrollTo({ top: globalThis.document.body.scrollHeight, behavior: 'instant' }));
      expect(await desenhos()).toBe(0);
      await page.evaluate(() => globalThis.scrollTo({ top: 0, behavior: 'instant' }));
      expect(await desenhos()).toBe(4);
      await ocultar(true);
      expect(await desenhos()).toBe(0);
      await ocultar(false);
      expect(await desenhos()).toBe(4);
      await page.keyboard.press('a');
      expect(await desenhos()).toBe(0);
      await expect(aurora).toHaveCSS('animation-name', 'none');
      for (const tecla of ['a', 'a', 'a']) await page.keyboard.press(tecla);
      expect(await desenhos()).toBe(4);
      await expect(aurora).toHaveCSS('animation-name', 'vagar');
    });

    test('ponteiro fino inclina, toque não inclina e redução cancela molas', async ({ page, isMobile }) => {
      await congelarRelogio(page);
      await page.goto('/');
      const foto = page.locator('.hero-foto');
      const moldura = foto.locator('.foto-moldura');
      await foto.evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
      const caixa = await foto.boundingBox();
      const x = caixa.x + caixa.width / 4;
      const y = caixa.y + caixa.height / 4;
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.move(x, y);
      await page.clock.runFor(64);
      const inclinacao = () => moldura.evaluate(e => e.style.transform);
      if (isMobile) expect(await inclinacao()).toBe('');
      else expect(await inclinacao()).toContain('rotateX');
      await page.keyboard.press('a');
      const luz = page.locator('.aurora-cursor');
      const posicao = await luz.evaluate(e => e.style.translate);
      await page.clock.runFor(80);
      expect.soft(await inclinacao()).toBe('');
      expect(await luz.evaluate(e => e.style.translate)).toBe(posicao);
    });

    test('Sobre mim termina a ficha, para o cursor e não repete a digitação', async ({ page }) => {
      await congelarRelogio(page);
      await page.goto('/biografia.html');
      const ficha = page.locator('.ficha dd [aria-hidden]');
      const valores = await page.locator('.ficha dd .ficha-valor').allTextContents();
      const inicioHistoria = async () => (await page.locator('.bio-texto').boundingBox()).y;
      const antes = await inicioHistoria();
      expect(valores).toEqual(['Olinda, PE', 'Ciência da Computação', 'back-end · sistemas · jogos', 'MySQL · redes · finlandês']);
      await page.clock.runFor(1450);
      expect(await page.locator('.digitando-agora').count()).toBe(1);
      expect(await ficha.first().textContent()).not.toBe('');
      expect(await ficha.allTextContents()).not.toEqual(valores);
      await page.keyboard.press('a');
      expect.soft(await ficha.allTextContents()).toEqual(valores);
      expect.soft(await inicioHistoria()).toBe(antes);
      expect.soft(await page.locator('.digitando-agora').count()).toBe(0);
      expect.soft(await page.evaluate(() => globalThis.document.getAnimations()
        .filter(a => a.playState === 'running').map(a => a.animationName || a.transitionProperty))).toEqual([]);
      for (const tecla of ['a', 'a', 'a']) await page.keyboard.press(tecla);
      await page.clock.runFor(2601);
      expect(await ficha.allTextContents()).toEqual(valores);
      await page.keyboard.press('a');
      await page.reload();
      expect(await page.locator('.ficha dd').allTextContents()).toEqual(valores);
      expect(await page.locator('.digitando-agora').count()).toBe(0);
    });

    test('Ferramentas retoma um só ciclo por trilho e a frase rotativa não volta', async ({ page }) => {
      await congelarRelogio(page);
      await page.goto('/');
      const faixa = page.locator('[aria-labelledby="titulo-stack"] .faixa');
      expect(await faixa.count()).toBe(1);
      await expect(faixa).toHaveAttribute('aria-hidden', 'true');
      await faixa.evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await expect(faixa).toBeInViewport();
      await page.clock.runFor(64);
      const trilhos = faixa.locator('.faixa-trilho');
      const posicoes = () => trilhos.evaluateAll(lista => lista.map(t => globalThis.getComputedStyle(t).transform));
      const antes = await posicoes();
      await page.clock.runFor(64);
      expect((await posicoes()).filter((valor, i) => valor !== antes[i])).toHaveLength(2);
      await page.keyboard.press('a');
      expect(await posicoes()).toEqual(['none', 'none']);
      await page.clock.runFor(2640);
      expect(await trilhos.evaluateAll(lista => lista.map(t => t.style.transform))).toEqual(['', '']);
      for (const tecla of ['a', 'a', 'a']) await page.keyboard.press(tecla);
      await faixa.evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await expect(faixa).toBeInViewport();
      await page.clock.runFor(64);
      await trilhos.evaluateAll(lista => lista.forEach(t => {
        t.mudancas = 0;
        new globalThis.MutationObserver(registros => { t.mudancas += registros.length; })
          .observe(t, { attributes: true, attributeFilter: ['style'] });
      }));
      await page.clock.runFor(64);
      expect(await trilhos.evaluateAll(lista => lista.map(t => t.mudancas))).toEqual([4, 4]);
      expect(await page.locator('#digitado, .cursor-texto, [data-frases]').count()).toBe(0);
    });

    for (const [secao, chave, total] of [['destaques', 'total', 21], ['certificados', 'horas', 132]]) {
      test(`redução durante a contagem em ${secao} fixa o total no mesmo quadro`, async ({ page }) => {
        await congelarRelogio(page);
        await page.goto('/');
        const contador = page.locator(`[aria-labelledby="titulo-${secao}"] [data-numero="${chave}"]`);
        expect(await contador.count()).toBe(1);
        await contador.evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
        await expect(contador).toBeInViewport({ ratio: 1 });
        await page.clock.runFor(160);
        const parcial = Number(await contador.textContent());
        expect(parcial).toBeGreaterThan(0);
        expect(parcial).toBeLessThan(total);
        await page.keyboard.press('a');
        expect(Number(await contador.textContent())).toBe(total);
        for (const tecla of ['a', 'a', 'a']) await page.keyboard.press(tecla);
        await page.clock.runFor(1500);
        expect(Number(await contador.textContent())).toBe(total);
      });
    }
  });
}
