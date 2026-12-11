import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures.mjs';

const TAGS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const IMPACTOS_BLOQUEANTES = new Set(['critical', 'serious']);
const TEMAS = ['escuro', 'claro'];

const PAGINAS_PRINCIPAIS = [
  { rota: '/', nome: 'Início', seletorPronto: '#destaques > li' },
  { rota: '/portfolio.html', nome: 'Projetos', seletorPronto: '#lista-projetos > li' },
  { rota: '/certificados.html', nome: 'Certificados', seletorPronto: '#lista-certificados > li' },
  { rota: '/biografia.html', nome: 'Sobre mim', seletorPronto: 'main h1' },
  { rota: '/curriculo.html', nome: 'Currículo', seletorPronto: '#cv-corpo' },
];

/**
 * Formata violações críticas/sérias do axe-core em resumo legível para diagnóstico.
 *
 * @param {string} contexto Descrição da página/diálogo e tema auditado.
 * @param {Array<{id: string, impact?: string, help: string, nodes: Array<{target: unknown[], failureSummary?: string}>}>} violacoes Lista filtrada de violações bloqueantes.
 * @returns {string} Mensagem estruturada com regra, impacto, ajuda e seletores.
 */
function formatarViolacoes(contexto, violacoes) {
  const detalhes = violacoes.map((violacao) => {
    const alvos = violacao.nodes
      .map((no) => `${JSON.stringify(no.target)}${no.failureSummary ? ` — ${no.failureSummary.replace(/\s+/g, ' ').trim()}` : ''}`)
      .join(' | ');
    return `- [${violacao.impact}] ${violacao.id}: ${violacao.help} -> ${alvos}`;
  });
  return `Violações WCAG 2.2 AA encontradas em ${contexto}:\n${detalhes.join('\n')}`;
}

/**
 * Configura tema e movimento reduzido antes do carregamento para evitar
 * falsos positivos de contraste durante transições de opacidade.
 *
 * @param {import('@playwright/test').Page} page Instância da página Playwright.
 * @param {'escuro' | 'claro'} tema Tema inicial desejado.
 * @returns {Promise<void>}
 */
async function prepararTemaEMovimentoReduzido(page, tema) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((temaInicial) => {
    globalThis.localStorage.setItem('theme', temaInicial);
    globalThis.localStorage.setItem('movimento', 'reduzido');
  }, tema);
}

/**
 * Executa varredura axe-core (WCAG 2.2 AA) e falha em qualquer violação crítica ou séria.
 *
 * @param {import('@playwright/test').Page} page Instância da página Playwright.
 * @param {string} contexto Rótulo legível do estado auditado.
 * @param {{ seletorEscopo?: string }} [opcoes] Escopo opcional para restringir o scan (ex.: `dialog[open]`).
 * @returns {Promise<void>}
 */
async function auditarAcessibilidade(page, contexto, opcoes = {}) {
  let construtor = new AxeBuilder({ page })
    .withTags(TAGS_WCAG)
    .options({ preload: false });
  if (opcoes.seletorEscopo) {
    construtor = construtor.include(opcoes.seletorEscopo);
  }

  const resultado = await construtor.analyze();
  const bloqueantes = resultado.violations.filter((violacao) => IMPACTOS_BLOQUEANTES.has(violacao.impact));

  expect(bloqueantes, formatarViolacoes(contexto, bloqueantes)).toEqual([]);
}

test.describe('Acessibilidade WCAG 2.2 AA — páginas principais (RNF02)', () => {
  for (const tema of TEMAS) {
    for (const pagina of PAGINAS_PRINCIPAIS) {
      test(`${pagina.nome} (${pagina.rota}) no tema ${tema} não possui violações críticas ou sérias`, async ({
        page,
      }) => {
        await prepararTemaEMovimentoReduzido(page, tema);

        await page.goto(pagina.rota, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('html')).toHaveAttribute('data-tema', tema);
        await expect(page.locator('html')).toHaveAttribute('data-movimento', 'reduzido');
        await expect(page.getByRole('main')).toBeVisible();
        await expect(page.locator(pagina.seletorPronto).first()).toBeVisible();

        await auditarAcessibilidade(page, `${pagina.rota} (tema ${tema})`);
      });
    }
  }
});

test.describe('Acessibilidade WCAG 2.2 AA — diálogos interativos (RNF02)', () => {
  for (const tema of TEMAS) {
    test(`diálogo Estudo de Caso aberto no tema ${tema} não possui violações críticas ou sérias`, async ({
      page,
    }) => {
      await prepararTemaEMovimentoReduzido(page, tema);

      await page.goto('/portfolio.html?projeto=health-sec', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html')).toHaveAttribute('data-tema', tema);

      const dialogo = page.locator('dialog.dialogo-estudo[open]');
      await expect(dialogo).toBeVisible();
      await expect(dialogo.getByRole('heading', { level: 2, name: 'HEALTH-SEC · Sala de Vacina' })).toBeVisible();

      await auditarAcessibilidade(page, `Estudo de Caso (tema ${tema})`, { seletorEscopo: 'dialog[open]' });
    });

    test(`diálogo Paleta Ctrl+K (inicial e com busca) no tema ${tema} não possui violações críticas ou sérias`, async ({
      page,
    }) => {
      await prepararTemaEMovimentoReduzido(page, tema);

      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html')).toHaveAttribute('data-tema', tema);

      await page.locator('#botao-paleta').click();
      const dialogo = page.locator('#paleta[open]');
      const entrada = dialogo.locator('#paleta-entrada');
      await expect(dialogo).toBeVisible();
      await expect(entrada).toBeFocused();

      await auditarAcessibilidade(page, `Paleta Ctrl+K inicial (tema ${tema})`, { seletorEscopo: 'dialog[open]' });

      await entrada.fill('FastAPI');
      await expect(
        dialogo.getByRole('group', { name: 'Projetos' }).getByRole('option', { name: /SENSE · SEBRAE-PE/ }),
      ).toBeVisible();

      await auditarAcessibilidade(page, `Paleta Ctrl+K busca "FastAPI" (tema ${tema})`, {
        seletorEscopo: 'dialog[open]',
      });
    });

    test(`diálogo Atalhos de teclado aberto no tema ${tema} não possui violações críticas ou sérias`, async ({
      page,
    }) => {
      await prepararTemaEMovimentoReduzido(page, tema);

      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html')).toHaveAttribute('data-tema', tema);

      await page.keyboard.press('?');
      const dialogo = page.locator('#atalhos[open]');
      await expect(dialogo).toBeVisible();

      await auditarAcessibilidade(page, `Atalhos de teclado (tema ${tema})`, { seletorEscopo: 'dialog[open]' });
    });

    test(`diálogo Demo local (terminal) aberto no tema ${tema} não possui violações críticas ou sérias`, async ({
      page,
    }) => {
      await prepararTemaEMovimentoReduzido(page, tema);

      await page.goto('/portfolio.html', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html')).toHaveAttribute('data-tema', tema);

      await page.getByRole('button', { name: 'Ver executando: Algoritmo do Banqueiro' }).click();
      const dialogo = page.locator('dialog.dialogo-demo[open]');
      await expect(dialogo).toBeVisible();

      const botaoMostrarTudo = dialogo.getByRole('button', { name: 'Mostrar tudo de uma vez' });
      if (await botaoMostrarTudo.isVisible()) {
        await botaoMostrarTudo.click();
      }
      await expect(dialogo.getByLabel('Saída do terminal')).toContainText('./banker 10 5 7');

      await auditarAcessibilidade(page, `Demo local terminal (tema ${tema})`, { seletorEscopo: 'dialog[open]' });
    });
  }
});

test.describe('Privacidade e Layout Responsivo 390px (RNF02, RNF04, RNF06)', () => {
  test('navegação completa nas 5 páginas e interações principais não define nenhum cookie (RNF04)', async ({
    page,
    context,
    monitor,
  }) => {
    for (const pagina of PAGINAS_PRINCIPAIS) {
      await page.goto(pagina.rota, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('main')).toBeVisible();
      await monitor.verificarSemErros();
    }

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const raiz = page.locator('html');

    await page.keyboard.press('T');
    await expect(raiz).toHaveAttribute('data-tema', 'claro');

    await page.keyboard.press('A');
    await expect(raiz).toHaveAttribute('data-movimento', 'reduzido');

    await page.keyboard.press('Control+k');
    await expect(page.locator('#paleta[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#paleta[open]')).toHaveCount(0);

    await page.goto('/portfolio.html?projeto=health-sec', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('dialog.dialogo-estudo[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.dialogo-estudo[open]')).toHaveCount(0);

    expect(await context.cookies(), 'O site não deve definir cookies no contexto do navegador').toEqual([]);
    expect(await page.evaluate(() => globalThis.document.cookie), 'document.cookie deve permanecer vazio').toBe('');
  });

  test('as 5 páginas principais mantêm zero overflow horizontal em viewport 390×844 (RNF06)', async ({
    page,
    monitor,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const paginasComOverflow = [];

    for (const pagina of PAGINAS_PRINCIPAIS) {
      await page.goto(pagina.rota, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('main')).toBeVisible();
      await expect(page.locator(pagina.seletorPronto).first()).toBeVisible();

      const medidas = await page.evaluate(() => ({
        scrollWidth: globalThis.document.documentElement.scrollWidth,
        clientWidth: globalThis.document.documentElement.clientWidth,
      }));

      if (medidas.scrollWidth > medidas.clientWidth) {
        paginasComOverflow.push(`${pagina.rota}: scrollWidth=${medidas.scrollWidth} > clientWidth=${medidas.clientWidth}`);
      }

      await monitor.verificarSemErros();
    }

    expect(
      paginasComOverflow,
      `Overflow horizontal detectado em viewport 390×844:\n${paginasComOverflow.join('\n')}`,
    ).toEqual([]);
  });
});
