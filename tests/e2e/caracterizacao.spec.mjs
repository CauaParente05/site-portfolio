import { test, expect } from './fixtures.mjs';

const PAGINAS_EXISTENTES = [
  {
    rota: '/index.html',
    titulo: /Cauã Parente · Início/,
    heading: /Cauã Henrique Cardozo Carneiro Parente/i,
  },
  {
    rota: '/portfolio.html',
    titulo: /Cauã Parente · Projetos/,
    heading: /Meus projetos/i,
  },
  {
    rota: '/certificados.html',
    titulo: /Cauã Parente · Certificados/,
    heading: /Cursos, eventos e idiomas/i,
  },
  {
    rota: '/biografia.html',
    titulo: /Cauã Parente · Sobre mim/,
    heading: /Um pouco sobre mim/i,
  },
  {
    rota: '/404.html',
    titulo: /Página não encontrada/,
    heading: /Game over: página não encontrada/i,
  },
];

test.describe('Caracterização do portfólio atual (F5, RNF03, RNF06)', () => {
  test('carrega as 5 páginas com header CSP e sem erros de console ou violações de CSP', async ({ page, monitor }) => {
    for (const pagina of PAGINAS_EXISTENTES) {
      const resposta = await page.goto(pagina.rota, { waitUntil: 'domcontentloaded' });
      expect(resposta, `Resposta esperada para ${pagina.rota}`).not.toBeNull();
      expect(resposta.status()).toBe(200);

      const csp = resposta.headers()['content-security-policy'];
      expect(csp, `Header CSP obrigatório em ${pagina.rota}`).toBeTruthy();
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("'sha256-");

      await expect(page).toHaveTitle(pagina.titulo);
      await expect(page.getByRole('main')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: pagina.heading })).toBeVisible();

      if (pagina.rota === '/index.html') {
        await expect(page.locator('#destaques > li')).toHaveCount(4);
        await expect(page.locator('#certificados-destaque > li')).toHaveCount(4);
        expect.soft(await page.locator('.hero + section #destaques').count()).toBe(1);
        expect.soft(await page.locator('.hero [data-contar], #digitado, .selo-flutuante, .ficha').count()).toBe(0);
        expect.soft(await page.locator('[aria-labelledby="titulo-stack"] .faixa[aria-hidden="true"]').count()).toBe(1);
      }
      if (pagina.rota === '/biografia.html') {
        expect.soft(await page.locator('main .ficha dd').count()).toBe(4);
      }

      await monitor.verificarSemErros();
    }
  });

  test('retorna HTTP 404 com header CSP e renderiza a página 404 em rota inexistente', async ({ page, monitor }) => {
    monitor.permitir404('/rota-inexistente');

    const resposta = await page.goto('/rota-inexistente', { waitUntil: 'domcontentloaded' });
    expect(resposta).not.toBeNull();
    expect(resposta.status()).toBe(404);
    expect(resposta.headers()['content-security-policy']).toContain("default-src 'self'");

    await expect(page).toHaveTitle(/Página não encontrada/);
    await expect(page.getByRole('heading', { level: 1, name: /Game over: página não encontrada/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Voltar ao início' })).toBeVisible();
  });

  test('alterna tema pelo botão e pelo atalho T com persistência em localStorage', async ({ page, monitor }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    const raiz = page.locator('html');

    await expect(raiz).toHaveAttribute('data-tema', 'escuro');
    await page.getByRole('button', { name: 'Ativar modo claro' }).click();

    await expect(raiz).toHaveAttribute('data-tema', 'claro');
    await expect(page.getByRole('button', { name: 'Ativar modo escuro' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => globalThis.localStorage.getItem('theme'))).toBe('claro');

    await monitor.verificarSemErros();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(raiz).toHaveAttribute('data-tema', 'claro');

    await page.keyboard.press('T');
    await expect(raiz).toHaveAttribute('data-tema', 'escuro');
    await expect.poll(() => page.evaluate(() => globalThis.localStorage.getItem('theme'))).toBe('escuro');

    await monitor.verificarSemErros();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(raiz).toHaveAttribute('data-tema', 'escuro');
  });

  test('alterna movimento pelo botão e pelo atalho A com persistência em localStorage', async ({ page, monitor }) => {
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    const raiz = page.locator('html');

    await expect(raiz).toHaveAttribute('data-movimento', 'completo');
    await page.getByRole('button', { name: 'Reduzir animações' }).click();

    await expect(raiz).toHaveAttribute('data-movimento', 'reduzido');
    await expect(page.getByRole('button', { name: 'Ativar todas as animações' })).not.toHaveAttribute('aria-pressed');
    await expect.poll(() => page.evaluate(() => globalThis.localStorage.getItem('movimento'))).toBe('reduzido');

    await monitor.verificarSemErros();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(raiz).toHaveAttribute('data-movimento', 'reduzido');

    await page.keyboard.press('A');
    await expect(raiz).toHaveAttribute('data-movimento', 'completo');
    await expect(page.getByRole('button', { name: 'Reduzir animações' })).not.toHaveAttribute('aria-pressed');
    await expect.poll(() => page.evaluate(() => globalThis.localStorage.getItem('movimento'))).toBe('completo');

    await monitor.verificarSemErros();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(raiz).toHaveAttribute('data-movimento', 'completo');
  });

  for (const [sistema, inicial, escolha] of [
    ['reduce', 'reduzido', 'completo'],
    ['no-preference', 'completo', 'reduzido'],
  ]) {
    test(`movimento segue ${sistema} até a escolha explícita de ${escolha}`, async ({ page, monitor }) => {
      const raiz = page.locator('html');
      const salvo = () => page.evaluate(() => globalThis.localStorage.getItem('movimento'));
      const outro = sistema === 'reduce' ? 'no-preference' : 'reduce';
      await page.emulateMedia({ reducedMotion: sistema });
      await page.goto('/');
      await expect(raiz).toHaveAttribute('data-movimento', inicial);
      expect(await salvo()).toBeNull();
      await page.emulateMedia({ reducedMotion: outro });
      await expect.soft(raiz).toHaveAttribute('data-movimento', escolha);
      await page.emulateMedia({ reducedMotion: sistema });
      await expect(raiz).toHaveAttribute('data-movimento', inicial);
      expect(await salvo()).toBeNull();

      for (const modo of [escolha, inicial, escolha, inicial, escolha]) {
        await page.keyboard.press('a');
        expect(await raiz.getAttribute('data-movimento')).toBe(modo);
        expect(await salvo()).toBe(modo);
      }
      await monitor.verificarSemErros();
      await page.reload();
      await expect(raiz).toHaveAttribute('data-movimento', escolha);
      await page.emulateMedia({ reducedMotion: outro });
      await page.emulateMedia({ reducedMotion: sistema });
      await expect(raiz).toHaveAttribute('data-movimento', escolha);
      expect(await salvo()).toBe(escolha);
    });
  }

  test('movimento permanece operável quando o navegador bloqueia o armazenamento', async ({ page }) => {
    await page.addInitScript(() => {
      for (const chave of ['localStorage', 'sessionStorage']) {
        Object.defineProperty(globalThis, chave, {
          get() { throw new globalThis.DOMException('Armazenamento bloqueado', 'SecurityError'); },
        });
      }
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const raiz = page.locator('html');
    expect(await raiz.getAttribute('data-movimento')).toBe('reduzido');
    await page.keyboard.press('a');
    expect(await raiz.getAttribute('data-movimento')).toBe('completo');
    await page.reload();
    expect(await raiz.getAttribute('data-movimento')).toBe('reduzido');
  });

  test('filtra projetos por busca, área, papel e demo sincronizando e restaurando pela URL', async ({ page, monitor }) => {
    await page.goto('/portfolio.html', { waitUntil: 'domcontentloaded' });

    const status = page.getByRole('status').first();
    const campoBusca = page.getByLabel('Buscar projetos', { exact: true });
    const area = page.getByRole('combobox', { name: 'Área' });
    const papel = page.getByRole('combobox', { name: 'Participação' });
    const demo = page.getByRole('checkbox', { name: /Com demonstração/i });
    const ordem = page.getByRole('combobox', { name: 'Ordenar' });
    await expect(area).toHaveValue('todas');
    await expect(area.getByRole('option').first()).toHaveText('Todas (21)');
    expect(await campoBusca.evaluate(el => parseFloat(globalThis.getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);

    await expect(status).toContainText('Mostrando todos os 21 projetos');

    await campoBusca.fill('FastAPI');
    await expect(page).toHaveURL(/[?&]q=FastAPI(?:&|$)/);
    await expect(status).toContainText('Mostrando 2 de 21 projetos');
    await expect(page.getByRole('heading', { level: 2, name: 'SENSE · SEBRAE-PE' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Prática FastAPI' })).toBeVisible();

    await ordem.selectOption('az');
    await expect(page.locator('#lista-projetos h2')).toHaveText(['Prática FastAPI', 'SENSE · SEBRAE-PE']);
    await area.selectOption('web');
    await papel.selectOption('colaborador');
    await demo.check();
    await expect(page).toHaveURL(/ordem=az/);

    await expect(page).toHaveURL(/q=FastAPI/);
    await expect(page).toHaveURL(/categoria=web/);
    await expect(page).toHaveURL(/papel=colaborador/);
    await expect(page).toHaveURL(/demo=1/);
    await expect(status).toContainText('Mostrando 1 de 21 projetos');
    await expect(page.getByRole('heading', { level: 2, name: 'SENSE · SEBRAE-PE' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Prática FastAPI' })).toHaveCount(0);

    await monitor.verificarSemErros();
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(campoBusca).toHaveValue('FastAPI');
    await expect(area).toHaveValue('web');
    await expect(papel).toHaveValue('colaborador');
    await expect(demo).toBeChecked();
    await expect(ordem).toHaveValue('az');
    await expect(status).toContainText('Mostrando 1 de 21 projetos');
    await expect(page.getByRole('heading', { level: 2, name: 'SENSE · SEBRAE-PE' })).toBeVisible();
  });

  test('anuncia zero resultados e devolve o foco ao limpar', async ({ page }) => {
    await page.goto('/portfolio.html?categoria=web&demo=1');
    const busca = page.getByLabel('Buscar projetos', { exact: true });
    await busca.fill('inexistente999');
    const status = page.locator('#status-resultado[role=status]');
    await expect(status).toContainText('0 de 21');
    await expect(busca).toBeFocused();
    await page.getByRole('button', { name: 'Mostrar todos os projetos' }).click();
    await expect(busca).toBeFocused();
    await expect(busca).toHaveValue('');
    await expect(status).toContainText('todos os 21');
    await expect(page).toHaveURL(/portfolio.html$/);
  });

  test('carregamento reserva espaço para os filtros sem oferecer controles inativos', async ({ page }) => {
    let liberar;
    const bloqueio = new Promise(resolve => { liberar = resolve; });
    await page.route('**/dados/projetos.js', async rota => {
      await bloqueio;
      await rota.continue();
    });
    await page.goto('/portfolio.html', { waitUntil: 'commit' });
    const status = page.locator('#status-resultado');
    await expect(status).toContainText('Carregando');
    await expect(page.locator('.filtros')).toBeHidden();
    await expect(page.locator('#lista-projetos h2')).toHaveCount(21);
    const topo = await status.evaluate(elemento => elemento.getBoundingClientRect().top);
    liberar();
    await expect(page.locator('.filtros')).toBeVisible();
    await expect(page.locator('#lista-projetos h2')).toHaveCount(21);
    expect(await status.evaluate(elemento => elemento.getBoundingClientRect().top)).toBeCloseTo(topo, 0);
  });

  test('recupera catálogo após falha de carregamento', async ({ page, monitor }) => {
    monitor.permitir404('/dados/projetos.js');
    await page.route('**/dados/projetos.js', rota => rota.fulfill({ status: 404 }), { times: 1 });
    await page.goto('/portfolio.html?q=FastAPI');
    await expect(page.locator('#status-resultado')).toContainText('Não foi possível');
    await expect(page.getByRole('main').getByRole('link', { name: /GitHub/ })).toBeVisible();
    await page.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(page.locator('#lista-projetos h2')).toHaveCount(2);
    await expect(page.locator('#busca')).toHaveValue('FastAPI');
  });

  test('mídia indisponível mantém contexto, destino e retorno de foco', async ({ page }) => {
    await page.route('**/midia/health-sec.mp4', rota => rota.fulfill({ contentType: 'video/mp4', body: '' }));
    await page.goto('/portfolio.html');
    const assistir = page.getByRole('button', { name: /Assistir: HEALTH-SEC/ });
    await assistir.click();
    const dialogo = page.getByRole('dialog', { name: /HEALTH-SEC/ });
    await expect(dialogo.getByRole('status')).toContainText('conexão');
    await expect(dialogo.locator('.demo-legenda')).toContainText('MySQL');
    await expect(dialogo.getByRole('link')).toHaveAttribute('href', 'midia/health-sec.mp4');
    await page.keyboard.press('Escape');
    await expect(assistir).toBeFocused();
  });

  test('abre e fecha demonstrações de vídeo e terminal em portfolio.html', async ({ page }) => {
    await page.goto('/portfolio.html', { waitUntil: 'domcontentloaded' });

    await page.getByRole('button', { name: 'Assistir: HEALTH-SEC · Sala de Vacina' }).click();
    const dialogoVideo = page.getByRole('dialog', { name: 'HEALTH-SEC · Sala de Vacina' });
    await expect(dialogoVideo).toBeVisible();
    await expect(dialogoVideo.getByText('Vídeo', { exact: true })).toBeVisible();
    await expect(dialogoVideo.locator('video')).toHaveAttribute('src', 'midia/health-sec.mp4');

    await dialogoVideo.getByRole('button', { name: 'Fechar demonstração' }).click();
    await expect(dialogoVideo).not.toBeVisible();

    await page.getByRole('button', { name: 'Ver executando: Algoritmo do Banqueiro' }).click();
    const dialogoTerminal = page.getByRole('dialog', { name: 'Algoritmo do Banqueiro' });
    await expect(dialogoTerminal).toBeVisible();
    await expect(dialogoTerminal.getByText('Terminal', { exact: true })).toBeVisible();
    await expect(dialogoTerminal.getByText('~/banqueiro')).toBeVisible();

    const botaoMostrarTudo = dialogoTerminal.getByRole('button', { name: 'Mostrar tudo de uma vez' });
    await expect(botaoMostrarTudo).toBeVisible();
    await botaoMostrarTudo.click();
    await expect(dialogoTerminal.getByLabel('Saída do terminal')).toContainText('./banker 10 5 7');

    await page.keyboard.press('Escape');
    await expect(dialogoTerminal).not.toBeVisible();
  });

  test('filtra certificados por tipo e atualiza lista, contagem e URL', async ({ page }) => {
    await page.goto('/certificados.html', { waitUntil: 'domcontentloaded' });

    const grupoTipo = page.getByRole('group', { name: 'Filtrar por tipo' });
    const status = page.getByRole('status').first();
    const itensCertificado = page.locator('#lista-certificados > li');

    await expect(status).toContainText('Mostrando todos os 15 registros');
    await expect(itensCertificado).toHaveCount(15);

    const botaoCursos = grupoTipo.getByRole('button', { name: /^Cursos/ });
    await botaoCursos.click();
    await expect(botaoCursos).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/\?tipo=curso$/);
    await expect(status).toContainText('Mostrando 7 de 15 registros em cursos');
    await expect(itensCertificado).toHaveCount(7);
    await expect(page.getByRole('heading', { level: 2, name: 'Trilha Linguagem C' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'B2 First (FCE)' })).toHaveCount(0);

    const botaoIdiomas = grupoTipo.getByRole('button', { name: /^Idiomas/ });
    await botaoIdiomas.click();
    await expect(botaoIdiomas).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/\?tipo=idioma$/);
    await expect(status).toContainText('Mostrando 1 de 15 registros em idiomas');
    await expect(itensCertificado).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 2, name: 'B2 First (FCE)' })).toBeVisible();

    const botaoTodos = grupoTipo.getByRole('button', { name: /^Todos/ });
    await botaoTodos.click();
    await expect(botaoTodos).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/\/certificados\.html$/);
    await expect(status).toContainText('Mostrando todos os 15 registros');
    await expect(itensCertificado).toHaveCount(15);
  });
});
