import { test as base, expect } from '@playwright/test';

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

const test = base.extend({
  monitor: [async ({ page }, use) => {
    const errosConsole = [];
    const errosPagina = [];
    const rotas404Permitidas = new Set();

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

    const ehErro404Permitido = (entrada) => {
      if (!entrada.texto.includes('404')) return false;
      for (const rota of rotas404Permitidas) {
        if (entrada.url.endsWith(rota)) return true;
      }
      return false;
    };

    const verificarSemErros = async () => {
      const violacoesCsp = await page.evaluate(() =>
        Array.isArray(globalThis.__violacoesCsp) ? globalThis.__violacoesCsp : [],
      );
      const errosInesperados = errosConsole.filter((entrada) => !ehErro404Permitido(entrada));

      expect(errosInesperados, 'Não deve haver erros inesperados no console').toEqual([]);
      expect(errosPagina, 'Não deve haver pageerrors não capturados').toEqual([]);
      expect(violacoesCsp, 'Não deve haver violações de CSP').toEqual([]);
    };

    await use({
      permitir404: (rota) => rotas404Permitidas.add(rota),
      verificarSemErros,
    });

    await verificarSemErros();
  }, { auto: true }],
});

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
    await expect(page.getByRole('button', { name: 'Ativar todas as animações' })).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => page.evaluate(() => globalThis.localStorage.getItem('movimento'))).toBe('reduzido');

    await monitor.verificarSemErros();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(raiz).toHaveAttribute('data-movimento', 'reduzido');

    await page.keyboard.press('A');
    await expect(raiz).toHaveAttribute('data-movimento', 'completo');
    await expect(page.getByRole('button', { name: 'Reduzir animações' })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => globalThis.localStorage.getItem('movimento'))).toBe('completo');

    await monitor.verificarSemErros();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(raiz).toHaveAttribute('data-movimento', 'completo');
  });

  test('filtra projetos por busca, área, papel e demo sincronizando e restaurando pela URL', async ({ page, monitor }) => {
    await page.goto('/portfolio.html', { waitUntil: 'domcontentloaded' });

    const status = page.getByRole('status').first();
    const campoBusca = page.getByLabel('Buscar projetos');
    const grupoArea = page.getByRole('group', { name: 'Filtrar por área' });
    const grupoPapel = page.getByRole('group', { name: 'Filtrar por participação' });
    const botaoDemo = page.getByRole('button', { name: /Com demonstração/i });

    await expect(status).toContainText('Mostrando todos os 21 projetos');

    await campoBusca.fill('FastAPI');
    await expect(page).toHaveURL(/[?&]q=FastAPI(?:&|$)/);
    await expect(status).toContainText('Mostrando 2 de 21 projetos');
    await expect(page.getByRole('heading', { level: 2, name: 'SENSE · SEBRAE-PE' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Prática FastAPI' })).toBeVisible();

    await grupoArea.getByRole('button', { name: /Web e full-stack/i }).click();
    await grupoPapel.getByRole('button', { name: 'Colaborei' }).click();
    await botaoDemo.click();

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
    await expect(grupoArea.getByRole('button', { name: /Web e full-stack/i })).toHaveAttribute('aria-pressed', 'true');
    await expect(grupoPapel.getByRole('button', { name: 'Colaborei' })).toHaveAttribute('aria-pressed', 'true');
    await expect(botaoDemo).toHaveAttribute('aria-pressed', 'true');
    await expect(status).toContainText('Mostrando 1 de 21 projetos');
    await expect(page.getByRole('heading', { level: 2, name: 'SENSE · SEBRAE-PE' })).toBeVisible();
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
