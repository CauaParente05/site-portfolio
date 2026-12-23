import { test, expect } from './fixtures.mjs';

const DESTAQUES_ESPERADOS = [
  'HEALTH-SEC · Sala de Vacina',
  'SENSE · SEBRAE-PE',
  'Revitaliza Recife',
  'CESAR 30 anos',
];

const ROTAS_ABERTURA_PALETA = ['/index.html', '/curriculo.html', '/404.html'];

const VIEWPORTS_MOBILE = [
  { width: 390, height: 844 },
  { width: 375, height: 667 },
];

async function confirmarSugestoesIniciais(dialogo) {
  const grupoAcoes = dialogo.getByRole('group', { name: 'Ações rápidas' });
  const grupoProjetos = dialogo.getByRole('group', { name: 'Projetos' });

  await expect(grupoAcoes).toBeVisible();
  await expect(grupoAcoes.getByRole('option', { name: /Alternar tema/ })).toBeVisible();
  await expect(grupoAcoes.getByRole('option', { name: /Abrir currículo/ })).toBeVisible();

  await expect(grupoProjetos).toBeVisible();
  await expect(grupoProjetos.getByRole('option')).toHaveCount(DESTAQUES_ESPERADOS.length);
  for (const titulo of DESTAQUES_ESPERADOS) {
    await expect(grupoProjetos.getByRole('option', { name: new RegExp(titulo) })).toBeVisible();
  }
}

test.describe('Navegação Conectada: Paleta Ctrl+K e Tags Clicáveis (F3, RN06, RN07, RNF02, RNF03)', () => {
  test('abre a paleta via Ctrl+K, botão do header e gatilho da 404 com foco imediato e sugestões iniciais', async ({
    page,
    monitor,
  }) => {
    for (const rota of ROTAS_ABERTURA_PALETA) {
      await page.goto(rota, { waitUntil: 'domcontentloaded' });

      // Act — abertura via atalho global Ctrl+K
      await page.keyboard.press('Control+k');

      const dialogo = page.locator('#paleta[open]');
      const entrada = dialogo.locator('#paleta-entrada');

      // Assert — foco imediato e sugestões padrão (Ações rápidas + 4 Destaques)
      await expect(dialogo).toBeVisible();
      await expect(entrada).toBeFocused();
      await confirmarSugestoesIniciais(dialogo);

      await page.keyboard.press('Escape');
      await expect(dialogo).toHaveCount(0);

      // Act — abertura via botão no cabeçalho
      const botaoPaleta = page.locator('#botao-paleta');
      await botaoPaleta.click();
      await expect(dialogo).toBeVisible();
      await expect(entrada).toBeFocused();

      await page.keyboard.press('Escape');
      await expect(dialogo).toHaveCount(0);
      await expect(botaoPaleta).toBeFocused();

      if (rota === '/404.html') {
        // Act — abertura via gatilho dedicado na página 404
        const gatilho404 = page.locator('[data-abrir-paleta]');
        await expect(gatilho404).toBeVisible();
        await gatilho404.click();
        await expect(dialogo).toBeVisible();
        await expect(entrada).toBeFocused();

        await page.keyboard.press('Escape');
        await expect(dialogo).toHaveCount(0);
        await expect(gatilho404).toBeFocused();
      }

      await monitor.verificarSemErros();
    }
  });

  test('mantém botão da paleta visível com alvo tátil ≥ 44×44 px no mobile (390×844 e 375×667) e zero overflow horizontal', async ({
    page,
    monitor,
  }, testInfo) => {
    if (testInfo.project.name === 'desktop') {
      await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

      const botaoPaleta = page.locator('#botao-paleta');
      await expect(botaoPaleta).toBeVisible();
      await expect(botaoPaleta.locator('.paleta-atalho')).toBeVisible();

      const medidas = await page.evaluate(() => ({
        scrollWidth: globalThis.document.documentElement.scrollWidth,
        clientWidth: globalThis.document.documentElement.clientWidth,
      }));
      expect(medidas.scrollWidth, 'Sem overflow horizontal em desktop').toBeLessThanOrEqual(medidas.clientWidth);
      return;
    }

    for (const viewport of VIEWPORTS_MOBILE) {
      await page.setViewportSize(viewport);
      await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

      const botaoPaleta = page.locator('#botao-paleta');
      await expect(botaoPaleta).toBeVisible();
      await expect(botaoPaleta.locator('.paleta-atalho')).toBeHidden();

      const caixa = await botaoPaleta.boundingBox();
      expect(caixa, `Botão da paleta deve estar visível em ${viewport.width}×${viewport.height}`).not.toBeNull();
      expect(caixa.width).toBeGreaterThanOrEqual(44);
      expect(caixa.height).toBeGreaterThanOrEqual(44);

      const medidas = await page.evaluate(() => ({
        scrollWidth: globalThis.document.documentElement.scrollWidth,
        clientWidth: globalThis.document.documentElement.clientWidth,
      }));
      expect(
        medidas.scrollWidth,
        `Sem overflow horizontal em ${viewport.width}×${viewport.height}`,
      ).toBeLessThanOrEqual(medidas.clientWidth);

      await monitor.verificarSemErros();
    }
  });

  test('busca na paleta, navega com setas, executa com Enter e suporta busca sem acento e por emissor (RN06)', async ({
    page,
    monitor,
  }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('Control+k');

    const dialogo = page.locator('#paleta[open]');
    const entrada = dialogo.locator('#paleta-entrada');

    // Act — busca por "FastAPI"
    await entrada.fill('FastAPI');

    const grupoProjetos = dialogo.getByRole('group', { name: 'Projetos' });
    const grupoTecnologias = dialogo.getByRole('group', { name: 'Tecnologias' });
    await expect(grupoProjetos.getByRole('option', { name: /Prática FastAPI/ })).toBeVisible();
    await expect(grupoProjetos.getByRole('option', { name: /SENSE · SEBRAE-PE/ })).toBeVisible();
    await expect(grupoTecnologias.getByRole('option', { name: /^FastAPI/ })).toBeVisible();

    // Assert & Act — navegação por teclado atualiza aria-selected e aria-activedescendant
    await expect(dialogo.locator('#paleta-opcao-0')).toHaveAttribute('aria-selected', 'true');
    await expect(entrada).toHaveAttribute('aria-activedescendant', 'paleta-opcao-0');

    await page.keyboard.press('ArrowDown');
    await expect(dialogo.locator('#paleta-opcao-0')).toHaveAttribute('aria-selected', 'false');
    await expect(dialogo.locator('#paleta-opcao-1')).toHaveAttribute('aria-selected', 'true');
    await expect(entrada).toHaveAttribute('aria-activedescendant', 'paleta-opcao-1');

    await page.keyboard.press('ArrowDown');
    await expect(dialogo.locator('#paleta-opcao-2')).toHaveAttribute('aria-selected', 'true');
    await expect(entrada).toHaveAttribute('aria-activedescendant', 'paleta-opcao-2');

    await page.keyboard.press('ArrowUp');
    await expect(dialogo.locator('#paleta-opcao-1')).toHaveAttribute('aria-selected', 'true');
    await expect(entrada).toHaveAttribute('aria-activedescendant', 'paleta-opcao-1');

    // Act — Enter em "SENSE · SEBRAE-PE" abre o estudo de caso sem empilhar diálogos
    await page.keyboard.press('Enter');
    await expect(dialogo).toHaveCount(0);
    const dialogoEstudo = page.locator('dialog.dialogo-estudo[open]');
    await expect(dialogoEstudo).toBeVisible();
    await expect(dialogoEstudo.getByRole('heading', { level: 2, name: 'SENSE · SEBRAE-PE' })).toBeVisible();
    await expect(page).toHaveURL(/\/index\.html\?projeto=sense-sebrae-pe$/);

    await page.keyboard.press('Escape');
    await expect(dialogoEstudo).toHaveCount(0);

    // Act — busca normalizada sem acento ("sincronizacao") e por emissor ("Cambridge")
    await page.keyboard.press('Control+k');
    await entrada.fill('sincronizacao');
    await expect(
      dialogo.getByRole('group', { name: 'Projetos' }).getByRole('option', { name: /Sincronização no Metrô/ }),
    ).toBeVisible();

    await entrada.fill('Cambridge');
    const grupoCertificados = dialogo.getByRole('group', { name: 'Certificados' });
    await expect(grupoCertificados.getByRole('option', { name: /B2 First \(FCE\)/ })).toBeVisible();

    await monitor.verificarSemErros();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/certificados\.html$/);
    await expect(page.getByRole('heading', { level: 1, name: /Cursos, eventos e idiomas/i })).toBeVisible();
  });

  test('exibe estado vazio para "COBOL" e restaura sugestões e foco ao clicar em Limpar busca', async ({ page }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('Control+k');

    const dialogo = page.locator('#paleta[open]');
    const entrada = dialogo.locator('#paleta-entrada');
    const lista = dialogo.locator('#paleta-lista');
    const blocoVazio = dialogo.locator('.paleta-vazio');

    // Act
    await entrada.fill('COBOL');

    // Assert — estado vazio claro sem erros
    await expect(blocoVazio).toBeVisible();
    await expect(blocoVazio).toContainText('Nenhum resultado encontrado');
    await expect(lista).toBeHidden();
    await expect(entrada).toHaveAttribute('aria-expanded', 'false');
    await expect(entrada).not.toHaveAttribute('aria-activedescendant', /.+/);
    await expect(dialogo.locator('#paleta-status')).toHaveText('Nenhum resultado encontrado');

    // Act — clicar em "Limpar busca" restaura sugestões e devolve foco ao input
    await blocoVazio.getByRole('button', { name: 'Limpar busca' }).click();

    // Assert
    await expect(entrada).toHaveValue('');
    await expect(entrada).toBeFocused();
    await expect(blocoVazio).toBeHidden();
    await expect(lista).toBeVisible();
    await confirmarSugestoesIniciais(dialogo);
  });

  test('não dispara atalhos de tecla única (T, A, ?, /) enquanto foco está na paleta ou na busca', async ({
    page,
    monitor,
  }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    const raiz = page.locator('html');

    await expect(raiz).toHaveAttribute('data-tema', 'escuro');
    await expect(raiz).toHaveAttribute('data-movimento', 'completo');

    // Cenário 1: foco em #paleta-entrada
    await page.keyboard.press('Control+k');
    const entradaPaleta = page.locator('#paleta[open] #paleta-entrada');
    await expect(entradaPaleta).toBeFocused();

    await entradaPaleta.pressSequentially('ta?/');
    await expect(entradaPaleta).toHaveValue('ta?/');
    await expect(raiz).toHaveAttribute('data-tema', 'escuro');
    await expect(raiz).toHaveAttribute('data-movimento', 'completo');
    await expect(page.locator('#atalhos[open]')).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(page.locator('#paleta[open]')).toHaveCount(0);
    await monitor.verificarSemErros();

    // Cenário 2: foco em #busca em portfolio.html
    await page.goto('/portfolio.html', { waitUntil: 'domcontentloaded' });
    const campoBusca = page.locator('#busca');
    await campoBusca.focus();
    await expect(campoBusca).toBeFocused();

    await campoBusca.pressSequentially('ta?/');
    await expect(campoBusca).toHaveValue('ta?/');
    await expect(raiz).toHaveAttribute('data-tema', 'escuro');
    await expect(raiz).toHaveAttribute('data-movimento', 'completo');
    await expect(page.locator('#atalhos[open]')).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(campoBusca).toHaveValue('');
  });

  test('fecha diálogo anterior sem empilhar <dialog>, fecha com Esc e devolve foco previsível (RNF02)', async ({
    page,
  }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    // Arrange — abre Estudo de Caso de HEALTH-SEC
    await page.locator('#destaques').getByRole('button', { name: 'Ler estudo de caso: HEALTH-SEC · Sala de Vacina' }).click();
    const dialogoEstudo = page.locator('dialog.dialogo-estudo[open]');
    await expect(dialogoEstudo).toBeVisible();

    // Act — Ctrl+K substitui o diálogo aberto pela paleta sem empilhamento
    await page.keyboard.press('Control+k');

    const dialogoPaleta = page.locator('#paleta[open]');
    const entrada = dialogoPaleta.locator('#paleta-entrada');
    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expect(dialogoPaleta).toBeVisible();
    await expect(dialogoEstudo).toHaveCount(0);
    await expect(entrada).toBeFocused();

    // Act & Assert — Esc fecha a paleta e devolve foco previsível ao botão do topo
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('#botao-paleta')).toBeFocused();

    // Act & Assert — abertura direta por #botao-paleta devolve foco exatamente a #botao-paleta no Esc
    const botaoPaleta = page.locator('#botao-paleta');
    await botaoPaleta.click();
    await expect(dialogoPaleta).toBeVisible();
    await expect(entrada).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialogoPaleta).toHaveCount(0);
    await expect(botaoPaleta).toBeFocused();

    // Act & Assert — Estudo → Demo → Ctrl+K → Esc limpa ?projeto= da URL sem reabrir Estudo
    await page.locator('#destaques').getByRole('button', { name: 'Ler estudo de caso: HEALTH-SEC · Sala de Vacina' }).click();
    await expect(page).toHaveURL(/\?projeto=health-sec/);
    await dialogoEstudo.locator('[data-estudo-demo]').click();
    await expect(page.locator('dialog.dialogo-demo[open]')).toBeVisible();
    await page.keyboard.press('Control+k');
    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expect(dialogoPaleta).toBeVisible();
    await expect(entrada).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(url => !url.searchParams.has('projeto'));
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('documenta o atalho Ctrl + K no diálogo de atalhos de teclado (?)', async ({ page }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    await page.keyboard.press('?');
    const dialogoAtalhos = page.locator('#atalhos[open]');
    await expect(dialogoAtalhos).toBeVisible();
    await expect(dialogoAtalhos).toContainText(/Ctrl\s*\+\s*K/i);
    await expect(dialogoAtalhos).toContainText(/Abrir a paleta de comandos/i);

    await page.keyboard.press('Escape');
    await expect(dialogoAtalhos).toHaveCount(0);
  });

  test('renderiza tags clicáveis na Home sem linkar itens não filtráveis e filtra MySQL no portfólio (RN07)', async ({
    page,
    monitor,
  }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    const secaoStack = page.locator('section[aria-labelledby="titulo-stack"]');
    const linkHtml = secaoStack.getByRole('link', { name: 'Filtrar projetos por HTML' });
    const linkCss = secaoStack.getByRole('link', { name: 'Filtrar projetos por CSS' });

    // Assert — HTML e CSS são links separados
    await expect(linkHtml).toBeVisible();
    await expect(linkHtml).toHaveAttribute('href', 'portfolio.html?q=HTML');
    await expect(linkCss).toBeVisible();
    await expect(linkCss).toHaveAttribute('href', 'portfolio.html?q=CSS');

    // Assert — Figma, Linux e WSL e Português não são links
    for (const itemTexto of ['Figma', 'Linux e WSL', 'Português']) {
      const item = secaoStack.locator('.stack-lista > li', { hasText: itemTexto });
      await expect(item).toHaveCount(1);
      await expect(item.locator('a')).toHaveCount(0);
    }

    // Act — clicar em MySQL navega para portfolio.html?q=MySQL já filtrada
    await monitor.verificarSemErros();
    await secaoStack.getByRole('link', { name: 'Filtrar projetos por MySQL' }).click();

    await expect(page).toHaveURL(/\/portfolio\.html\?q=MySQL$/);
    await expect(page.locator('#busca')).toHaveValue('MySQL');
    await expect(page.locator('#status-resultado')).toContainText('Mostrando 1 de 21 projetos');
    await expect(page.getByRole('heading', { level: 2, name: 'HEALTH-SEC · Sala de Vacina' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'SENSE · SEBRAE-PE' })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'Shell em C' })).toHaveCount(0);
  });

  test('filtra in-place sem recarregar ao clicar em tags nos cards de portfolio.html e limpa filtros conflitantes (RN07)', async ({
    page,
  }) => {
    await page.goto('/portfolio.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#lista-projetos > li')).toHaveCount(21);

    // Arrange — marcador na janela para comprovar ausência de reload + filtro de categoria conflitante
    await page.evaluate(() => {
      globalThis.__semReload = true;
    });

    const grupoCategoria = page.locator('#filtro-categoria');
    const botaoSistemas = grupoCategoria.locator('[data-valor="sistemas"]');
    const botaoTodas = grupoCategoria.locator('[data-valor="todas"]');

    await botaoSistemas.click();
    await expect(botaoSistemas).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#lista-projetos > li')).toHaveCount(5);

    // Act — clicar na tag "C" dentro de um card de Sistemas em C
    const cardShell = page.getByRole('article', { name: 'Shell em C' });
    await cardShell.locator('a[data-tag="C"]').click();

    // Assert — sem reload, URL ?q=C, filtro conflitante limpo, projetos de outras categorias visíveis e aria-current
    expect(await page.evaluate(() => globalThis.__semReload)).toBe(true);
    await expect(page).toHaveURL(/\/portfolio\.html\?q=C$/);
    await expect(page.locator('#busca')).toHaveValue('C');
    await expect(botaoTodas).toHaveAttribute('aria-pressed', 'true');
    await expect(botaoSistemas).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('heading', { level: 2, name: 'Revitaliza Recife' })).toBeVisible();
    await expect(page.locator('#lista-projetos a[data-tag="C"]').first()).toHaveAttribute('aria-current', 'true');

    // Act — limpar filtros e clicar na tag "MySQL" in-place
    await page.locator('#limpar-filtros').click();
    await expect(page.locator('#lista-projetos > li')).toHaveCount(21);

    const cardHealthSec = page.getByRole('article', { name: 'HEALTH-SEC · Sala de Vacina' });
    await cardHealthSec.locator('a[data-tag="MySQL"]').click();

    // Assert
    expect(await page.evaluate(() => globalThis.__semReload)).toBe(true);
    await expect(page).toHaveURL(/\/portfolio\.html\?q=MySQL$/);
    await expect(page.locator('#busca')).toHaveValue('MySQL');
    await expect(page.locator('#lista-projetos > li')).toHaveCount(1);
    await expect(page.locator('#lista-projetos a[data-tag="MySQL"]')).toHaveAttribute('aria-current', 'true');

    // Act — ação rápida (Alternar tema) e filtro de tecnologia in-place via Paleta
    await page.keyboard.press('Control+k');
    const dialogoPaleta = page.locator('#paleta[open]');
    await dialogoPaleta.locator('.paleta-item', { hasText: 'Alternar tema' }).click();
    await expect(dialogoPaleta).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');

    await page.keyboard.press('Control+k');
    await dialogoPaleta.locator('#paleta-entrada').fill('FastAPI');
    await dialogoPaleta.locator('[aria-labelledby="paleta-grupo-tecnologias"] .paleta-item', { hasText: 'FastAPI' }).click();
    expect(await page.evaluate(() => globalThis.__semReload)).toBe(true);
    await expect(page).toHaveURL(/\/portfolio\.html\?q=FastAPI$/);
    await expect(page.locator('#busca')).toHaveValue('FastAPI');
    await expect(page.locator('#lista-projetos > li')).toHaveCount(2);
  });
});
