import { test as base, expect } from '@playwright/test';

const DESTAQUES_COM_ESTUDO = [
  'HEALTH-SEC · Sala de Vacina',
  'SENSE · SEBRAE-PE',
  'Revitaliza Recife',
  'CESAR 30 anos',
];

const SECOES_HEALTH_SEC = [
  'Problema',
  'Meu papel',
  'Arquitetura e decisões',
  'Desafios e aprendizados',
  'Resultados',
  'Stack utilizada',
];

const test = base.extend({
  monitor: [
    async ({ page }, use) => {
      const errosConsole = [];
      const errosPagina = [];

      await page.route('https://fonts.googleapis.com/**', (rota) =>
        rota.fulfill({
          status: 200,
          contentType: 'text/css; charset=utf-8',
          body: '',
        }),
      );

      await page.route('https://fonts.gstatic.com/**', (rota) =>
        rota.fulfill({
          status: 200,
          body: '',
        }),
      );

      await page.addInitScript(() => {
        globalThis.__violacoesCsp = [];
        globalThis.addEventListener('securitypolicyviolation', (evento) => {
          globalThis.__violacoesCsp.push({
            diretiva: evento.violatedDirective,
            bloqueado: evento.blockedURI,
            origem: evento.sourceFile,
          });
        });
      });

      page.on('console', (mensagem) => {
        if (mensagem.type() !== 'error') return;
        errosConsole.push({
          texto: mensagem.text(),
          url: mensagem.location()?.url ?? '',
        });
      });

      page.on('pageerror', (erro) => {
        errosPagina.push(erro.message);
      });

      const verificarSemErros = async () => {
        const violacoesCsp = await page.evaluate(() =>
          Array.isArray(globalThis.__violacoesCsp) ? globalThis.__violacoesCsp : [],
        );

        expect(errosConsole, 'Não deve haver erros no console').toEqual([]);
        expect(errosPagina, 'Não deve haver pageerrors não capturados').toEqual([]);
        expect(violacoesCsp, 'Não deve haver violações de CSP').toEqual([]);
      };

      await use({ verificarSemErros });
      await verificarSemErros();
    },
    { auto: true },
  ],
});

async function instalarMockClipboard(page, { deveFalhar = false } = {}) {
  await page.addInitScript((falhar) => {
    globalThis.__textosCopiados = [];
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (texto) => {
          if (falhar) {
            throw new Error('Permissão de área de transferência negada');
          }
          globalThis.__textosCopiados.push(texto);
        },
      },
    });
  }, deveFalhar);
}

test.describe('Estudos de Caso Técnicos e Deep-Link (F1, RN01, RN02, RN03, RNF02, RNF03)', () => {
  test('Home exibe botão Estudo de caso nos 4 destaques, abre estrutura completa e fecha com Esc devolvendo foco', async ({
    page,
  }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    const listaDestaques = page.locator('#destaques');
    for (const titulo of DESTAQUES_COM_ESTUDO) {
      const botaoEstudo = listaDestaques.getByRole('button', { name: `Ler estudo de caso: ${titulo}` });
      await expect(botaoEstudo).toBeVisible();
      await expect(botaoEstudo).toContainText('Estudo de caso');
    }

    const botaoHealthSec = listaDestaques.getByRole('button', {
      name: 'Ler estudo de caso: HEALTH-SEC · Sala de Vacina',
    });
    await botaoHealthSec.click();

    const dialogo = page.locator('dialog.dialogo.dialogo-estudo[open]');
    await expect(dialogo).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'HEALTH-SEC · Sala de Vacina' })).toBeVisible();
    await expect(page).toHaveURL(/\/index\.html\?projeto=health-sec$/);

    for (const secao of SECOES_HEALTH_SEC) {
      await expect(dialogo.getByRole('heading', { level: 3, name: secao })).toBeVisible();
    }

    await expect(dialogo.getByRole('button', { name: 'Assistir' })).toBeVisible();
    const linkCodigo = dialogo.getByRole('link', { name: /Código/ });
    await expect(linkCodigo).toBeVisible();
    await expect(linkCodigo).toHaveAttribute('href', 'https://github.com/CauaParente05/HEALTH-SEC');
    await expect(linkCodigo).toHaveAttribute('target', '_blank');
    await expect(linkCodigo).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(dialogo.getByRole('button', { name: 'Copiar link' })).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(dialogo).toHaveCount(0);
    await expect(page).toHaveURL(/\/index\.html$/);
    await expect(botaoHealthSec).toBeFocused();
  });

  test('portfolio.html exibe gatilho condicional e fecha por backdrop/fechar limpando ?projeto e devolvendo foco', async ({
    page,
  }, testInfo) => {
    await page.goto('/portfolio.html', { waitUntil: 'domcontentloaded' });

    const listaProjetos = page.locator('#lista-projetos');
    await expect(listaProjetos.locator('[data-estudo]')).toHaveCount(DESTAQUES_COM_ESTUDO.length);

    for (const titulo of DESTAQUES_COM_ESTUDO) {
      await expect(
        listaProjetos.getByRole('button', { name: `Ler estudo de caso: ${titulo}` }),
      ).toBeVisible();
    }

    const cardShell = page.getByRole('article', { name: 'Shell em C' });
    await expect(cardShell).toBeVisible();
    await expect(cardShell.getByRole('button', { name: /Estudo de caso/i })).toHaveCount(0);

    const botaoRevitaliza = listaProjetos.getByRole('button', {
      name: 'Ler estudo de caso: Revitaliza Recife',
    });
    await botaoRevitaliza.click();

    const dialogo = page.locator('dialog.dialogo.dialogo-estudo[open]');
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('heading', { level: 2, name: 'Revitaliza Recife' })).toBeVisible();
    await expect(page).toHaveURL(/\/portfolio\.html\?projeto=revitaliza-recife$/);

    if (testInfo.project.name === 'desktop') {
      // No desktop o diálogo é centralizado e o clique no backdrop externo dispara o fechamento.
      await page.mouse.click(4, 4);
    } else {
      // No mobile o diálogo ocupa 100vw x 100dvh, fechando pelo controle dedicado.
      await dialogo.getByRole('button', { name: 'Fechar estudo de caso' }).click();
    }

    await expect(dialogo).toHaveCount(0);
    await expect(page).toHaveURL(/\/portfolio\.html$/);
    await expect(botaoRevitaliza).toBeFocused();
  });

  test('deep-link direto abre estudo de caso e Copiar link copia URL canônica anunciando no status', async ({
    page,
  }) => {
    await instalarMockClipboard(page);

    await page.goto('/portfolio.html?projeto=health-sec', { waitUntil: 'domcontentloaded' });

    const dialogo = page.locator('dialog.dialogo.dialogo-estudo[open]');
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('heading', { level: 2, name: 'HEALTH-SEC · Sala de Vacina' })).toBeVisible();

    await dialogo.getByRole('button', { name: 'Copiar link' }).click();

    await expect(dialogo.getByRole('button', { name: 'Link copiado!' })).toBeVisible();
    await expect(dialogo.getByRole('status')).toHaveText('Link do estudo de caso copiado');

    const textosCopiados = await page.evaluate(() => globalThis.__textosCopiados);
    expect(textosCopiados).toHaveLength(1);
    expect(textosCopiados[0].endsWith('/portfolio.html?projeto=health-sec')).toBe(true);
    expect(new URL(textosCopiados[0]).search).toBe('?projeto=health-sec');
  });

  test('exibe fallback manual acessível quando navigator.clipboard.writeText rejeita', async ({
    page,
  }) => {
    await instalarMockClipboard(page, { deveFalhar: true });

    await page.goto('/portfolio.html?projeto=health-sec', { waitUntil: 'domcontentloaded' });

    const dialogo = page.locator('dialog.dialogo.dialogo-estudo[open]');
    await expect(dialogo).toBeVisible();

    await dialogo.getByRole('button', { name: 'Copiar link' }).click();

    const campoManual = dialogo.locator('#estudo-url-manual');
    await expect(campoManual).toBeVisible();
    await expect(campoManual).toBeFocused();
    await expect(campoManual).toHaveValue(/\/portfolio\.html\?projeto=health-sec$/);
    await expect(dialogo.getByRole('status')).toHaveText('Copie o link manualmente');
  });

  test('coexiste com filtros na URL (?categoria=web&projeto=health-sec) e preserva categoria ao fechar (RN02)', async ({
    page,
  }) => {
    await instalarMockClipboard(page);

    await page.goto('/portfolio.html?categoria=web&projeto=health-sec', {
      waitUntil: 'domcontentloaded',
    });

    const dialogo = page.locator('dialog.dialogo.dialogo-estudo[open]');
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('heading', { level: 2, name: 'HEALTH-SEC · Sala de Vacina' })).toBeVisible();

    // Lista filtrada ao fundo permanece aplicada com categoria=web (6 projetos).
    await expect(page.locator('#filtro-categoria [data-valor="web"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#status-resultado')).toContainText('Mostrando 6 de 21 projetos');
    await expect(page.locator('#lista-projetos > li')).toHaveCount(6);

    // Copiar link a partir de uma URL filtrada ainda gera apenas a URL canônica sem filtros extras.
    await dialogo.getByRole('button', { name: 'Copiar link' }).click();
    const textosCopiados = await page.evaluate(() => globalThis.__textosCopiados);
    expect(textosCopiados).toHaveLength(1);
    expect(textosCopiados[0].endsWith('/portfolio.html?projeto=health-sec')).toBe(true);

    await page.keyboard.press('Escape');

    await expect(dialogo).toHaveCount(0);
    await expect(page).toHaveURL(/\/portfolio\.html\?categoria=web$/);
    await expect(page.getByRole('button', { name: /Web e full-stack/i })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#lista-projetos > li')).toHaveCount(6);
    await expect(page.getByRole('heading', { level: 2, name: 'Revitaliza Recife' })).toHaveCount(0);
  });

  test('aplica fallback silencioso em ?projeto=inexistente sem abrir diálogo nem gerar erros', async ({
    page,
  }) => {
    await page.goto('/portfolio.html?projeto=inexistente', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('#status-resultado')).toContainText('Mostrando todos os 21 projetos');
    await expect(page.locator('#lista-projetos > li')).toHaveCount(21);
  });

  test('projeto privado exibe selo Código privado, omite links de repo/demo e permite Copiar link (RN03)', async ({
    page,
  }) => {
    await instalarMockClipboard(page);

    await page.goto('/portfolio.html?projeto=cesar-30-anos', { waitUntil: 'domcontentloaded' });

    const dialogo = page.locator('dialog.dialogo.dialogo-estudo[open]');
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('heading', { level: 2, name: 'CESAR 30 anos' })).toBeVisible();

    const acoes = dialogo.locator('.estudo-acoes');
    await expect(acoes).toContainText('Código privado');
    await expect(acoes.locator('a')).toHaveCount(0);
    await expect(dialogo.locator('a[href*="github.com"]')).toHaveCount(0);
    await expect(dialogo.locator('[data-estudo-demo]')).toHaveCount(0);

    await dialogo.getByRole('button', { name: 'Copiar link' }).click();
    await expect(dialogo.getByRole('button', { name: 'Link copiado!' })).toBeVisible();

    const textosCopiados = await page.evaluate(() => globalThis.__textosCopiados);
    expect(textosCopiados).toHaveLength(1);
    expect(textosCopiados[0].endsWith('/portfolio.html?projeto=cesar-30-anos')).toBe(true);
  });

  test('bloqueia atalho ? sobre o estudo e executa handoff Estudo → Demo → Estudo preservando URL e foco', async ({
    page,
  }) => {
    await page.goto('/portfolio.html?projeto=health-sec', { waitUntil: 'domcontentloaded' });

    const dialogoEstudo = page.locator('dialog.dialogo.dialogo-estudo[open]');
    const dialogoDemo = page.locator('dialog.dialogo-demo[open]');
    await expect(dialogoEstudo).toBeVisible();

    await page.keyboard.press('?');
    await expect(page.locator('#atalhos[open]')).toHaveCount(0);
    await expect(dialogoEstudo).toBeVisible();

    const botaoDemo = dialogoEstudo.getByRole('button', { name: 'Assistir' });
    await botaoDemo.click();

    await expect(dialogoEstudo).toHaveCount(0);
    await expect(dialogoDemo).toBeVisible();
    await expect(dialogoDemo.getByRole('heading', { level: 2, name: 'HEALTH-SEC · Sala de Vacina' })).toBeVisible();
    await expect(dialogoDemo.locator('video')).toHaveAttribute('src', 'midia/health-sec.mp4');
    await expect(page).toHaveURL(/\/portfolio\.html\?projeto=health-sec$/);

    await page.keyboard.press('Escape');

    await expect(dialogoDemo).toHaveCount(0);
    await expect(dialogoEstudo).toBeVisible();
    await expect(page).toHaveURL(/\/portfolio\.html\?projeto=health-sec$/);
    await expect(dialogoEstudo.locator('[data-estudo-demo]')).toBeFocused();
  });

  test('ignora resposta tardia da área de transferência após fechar o diálogo com Esc', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      globalThis.__rejeitarCopia = null;
      const clipboardMock = {
        writeText: () =>
          new Promise((_, reject) => {
            globalThis.__rejeitarCopia = () => reject(new Error('Falha tardia'));
          }),
      };
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: clipboardMock,
      });
    });

    await page.goto('/portfolio.html?projeto=health-sec', { waitUntil: 'domcontentloaded' });

    const dialogo = page.locator('dialog.dialogo.dialogo-estudo');
    await expect(dialogo).toHaveAttribute('open', '');

    await dialogo.getByRole('button', { name: 'Copiar link' }).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.dialogo.dialogo-estudo[open]')).toHaveCount(0);

    await page.evaluate(() => globalThis.__rejeitarCopia?.());

    await expect(dialogo.locator('.estudo-fallback-link')).toBeHidden();
    await expect(dialogo.locator('.estudo-status')).toHaveText('');
    await expect(page).toHaveURL(/\/portfolio\.html$/);
  });
});
