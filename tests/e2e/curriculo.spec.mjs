import { test as base, expect } from '@playwright/test';

import { PERFIL } from '../../dados/perfil.js';

const ROTAS_PUBLICAS = [
  '/index.html',
  '/portfolio.html',
  '/certificados.html',
  '/biografia.html',
  '/404.html',
];

const SELETORES_OCULTOS_PRINT = [
  '.cabecalho',
  '.rodape',
  '.aurora',
  '.progresso',
  '.voltar-topo',
  '.cv-topo',
  '.cv-acoes',
  '.migalhas',
];

const PADROES_DADOS_SENSIVEIS = [
  { nome: 'caminho privado (Certificados/ ou Imagens/)', regex: /\b(certificados|imagens)(?:[/\\]|%2f|%5c)/i },
  { nome: 'CPF com máscara', regex: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/ },
  { nome: 'CPF sem máscara', regex: /(?<![a-f0-9-])\d{11}(?![a-f0-9-])/i },
  { nome: 'RG explícito', regex: /\brg\s*[:#]?\s*\d/i },
  {
    nome: 'telefone',
    regex:
      /(?:tel:\+?\d{8,}|\+55[\s-]?(?:\(\d{2}\)|\d{2})[\s-]?\d{4,5}-?\d{4}|\(\d{2}\)\s?\d{4,5}-?\d{4}|(?<![a-f0-9-])\d{2}\s+(?:9\d{4}|\d{4})-\d{4}(?![a-f0-9-])|(?<![a-f0-9-])\d{2}\s?9\d{4}-?\d{4}(?![a-f0-9-]))/i,
  },
  { nome: 'CEP', regex: /\b\d{5}-\d{3}\b/ },
  { nome: 'endereço residencial completo', regex: /\b(rua|avenida|av\.|travessa|apartamento|apto\.?)\s+[a-záéíóúâêôãõç]/i },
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

async function instalarMockClipboard(page) {
  await page.addInitScript(() => {
    globalThis.__textosCopiados = [];
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (texto) => {
          globalThis.__textosCopiados.push(texto);
        },
      },
    });
  });
}

function validarSemDadosSensiveis(conteudo, contexto) {
  for (const { nome, regex } of PADROES_DADOS_SENSIVEIS) {
    expect(conteudo, `${contexto} não pode expor ${nome}`).not.toMatch(regex);
  }
}

test.describe('Conversão Profissional: Disponibilidade e Currículo (F2, RN03, RN04, RN05, RNF02, RNF03, RNF04)', () => {
  test('Home exibe selo de disponibilidade no Hero e no Contato e abre Currículo na dobra inicial em 1 clique', async ({
    page,
    monitor,
  }) => {
    // Arrange
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    // Assert — selo de disponibilidade no Hero e no Contato sincronizados com PERFIL (RN04)
    const seloHero = page.locator('section.hero [data-disponibilidade]');
    await expect(seloHero).toBeVisible();
    await expect(seloHero).toContainText(PERFIL.disponibilidade.texto);
    await expect(seloHero).toContainText(PERFIL.disponibilidade.local);

    const seloContato = page.locator('#contato [data-disponibilidade]');
    await seloContato.scrollIntoViewIfNeeded();
    await expect(seloContato).toBeVisible();
    await expect(seloContato).toContainText(PERFIL.disponibilidade.texto);
    await expect(seloContato).toContainText(PERFIL.disponibilidade.local);

    // Assert — CTA Currículo visível na dobra inicial do Hero
    await page.evaluate(() => globalThis.window.scrollTo(0, 0));
    const linkCurriculoHero = page.locator('section.hero').getByRole('link', { name: 'Currículo', exact: true });
    await expect(linkCurriculoHero).toBeVisible();

    const caixaLink = await linkCurriculoHero.boundingBox();
    const viewport = page.viewportSize();
    expect(caixaLink, 'CTA Currículo no Hero deve ter caixa renderizada').not.toBeNull();
    expect(viewport, 'Viewport deve estar definido').not.toBeNull();
    expect(caixaLink.y).toBeGreaterThanOrEqual(0);
    expect(caixaLink.y + caixaLink.height).toBeLessThanOrEqual(viewport.height);

    // Act — navegação direta em 1 clique
    await monitor.verificarSemErros();
    await linkCurriculoHero.click();

    // Assert — destino curriculo.html carregado
    await expect(page).toHaveURL(/\/curriculo\.html$/);
    await expect(page.getByRole('heading', { level: 1, name: PERFIL.nomeCompleto })).toBeVisible();
  });

  test('permite acessar curriculo.html em 1 clique a partir de todas as páginas em desktop e mobile', async ({
    page,
    monitor,
  }, testInfo) => {
    const ehMobile = testInfo.project.name === 'mobile';

    for (const rota of ROTAS_PUBLICAS) {
      await page.goto(rota, { waitUntil: 'domcontentloaded' });
      await monitor.verificarSemErros();

      if (!ehMobile) {
        const linkMenu = page
          .getByRole('navigation', { name: 'Principal' })
          .getByRole('link', { name: 'Currículo', exact: true });
        await expect(linkMenu, `Link Currículo no #menu deve estar visível em ${rota}`).toBeVisible();
        await linkMenu.click();

        await expect(page).toHaveURL(/\/curriculo\.html$/);
        await expect(page.getByRole('heading', { level: 1, name: PERFIL.nomeCompleto })).toBeVisible();
        await expect(
          page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Currículo', exact: true }),
        ).toHaveAttribute('aria-current', 'page');
      } else {
        if (rota === '/404.html') {
          const linkAcoes404 = page.locator('.acoes').getByRole('link', { name: /Ver currículo/i });
          await expect(linkAcoes404).toBeVisible();
          await expect(linkAcoes404).toHaveAttribute('href', 'curriculo.html');
        }

        const linkRodape = page
          .getByRole('navigation', { name: 'Rodapé' })
          .getByRole('link', { name: 'Currículo', exact: true });
        await linkRodape.scrollIntoViewIfNeeded();
        await expect(linkRodape, `Link Currículo no rodapé deve estar visível sem drawer em ${rota}`).toBeVisible();
        await linkRodape.click();

        await expect(page).toHaveURL(/\/curriculo\.html$/);
        await expect(page.getByRole('heading', { level: 1, name: PERFIL.nomeCompleto })).toBeVisible();
      }
    }

    if (ehMobile) {
      // Também confirma acesso via drawer mobile e marcação aria-current="page" no destino.
      await page.goto('/portfolio.html', { waitUntil: 'domcontentloaded' });
      await monitor.verificarSemErros();

      await page.getByRole('button', { name: 'Abrir menu' }).click();
      const linkDrawer = page.locator('#menu').getByRole('link', { name: 'Currículo', exact: true });
      await expect(linkDrawer).toBeVisible();
      await linkDrawer.click();

      await expect(page).toHaveURL(/\/curriculo\.html$/);
      await expect(page.locator('#menu a[href="curriculo.html"]')).toHaveAttribute('aria-current', 'page');
    }
  });

  test('renderiza curriculo.html completo com CSP, RN03, troca de tema, impressão e cópia de e-mail', async ({
    page,
  }) => {
    await instalarMockClipboard(page);

    // Arrange
    const resposta = await page.goto('/curriculo.html', { waitUntil: 'domcontentloaded' });
    expect(resposta).not.toBeNull();
    expect(resposta.status()).toBe(200);

    const csp = resposta.headers()['content-security-policy'];
    expect(csp, 'Header CSP obrigatório em curriculo.html').toBeTruthy();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("'sha256-");

    // Assert — estrutura editorial, contatos, projetos (RN03), certificados, idiomas e nota de privacidade
    await expect(page).toHaveTitle('Cauã Parente · Currículo');
    await expect(page.getByRole('heading', { level: 1, name: PERFIL.nomeCompleto })).toBeVisible();

    const seloCv = page.locator('#cv-cabecalho [data-disponibilidade]');
    await expect(seloCv).toBeVisible();
    await expect(seloCv).toContainText(PERFIL.disponibilidade.texto);
    await expect(seloCv).toContainText(PERFIL.disponibilidade.local);

    const contatos = page.locator('.cv-contatos');
    await expect(contatos).toContainText(PERFIL.contato.email);
    await expect(contatos).toContainText('linkedin.com/in/cauaparente');
    await expect(contatos).toContainText('github.com/CauaParente05');
    await expect(contatos).toContainText('site-portfolio-pied-iota.vercel.app');
    await expect(contatos).toContainText(PERFIL.local);

    const itensProjeto = page.locator('#cv-projetos li.cv-projeto');
    await expect(itensProjeto).toHaveCount(4);

    const itemCesar30 = itensProjeto.filter({ has: page.getByRole('heading', { level: 3, name: 'CESAR 30 anos' }) });
    await expect(itemCesar30).toHaveCount(1);
    await expect(itemCesar30).toContainText('Código privado');
    await expect(itemCesar30.locator('a')).toHaveCount(0);

    const itensCertificado = page.locator('#cv-certificados li.cv-cert');
    await expect(itensCertificado).toHaveCount(4);
    await expect(page.locator('#cv-certificados .cv-certs-resumo')).toContainText(
      '18 certificados · 132 h · 9 instituições',
    );

    const secaoIdiomas = page.locator('#cv-idiomas');
    await expect(secaoIdiomas).toBeVisible();
    await expect(secaoIdiomas).toContainText('Português');
    await expect(secaoIdiomas).toContainText('Inglês');
    await expect(secaoIdiomas).toContainText('Finlandês');

    const notaPrivacidade = page.locator('.cv-nota');
    await expect(notaPrivacidade).toBeVisible();
    await expect(notaPrivacidade).toHaveText(PERFIL.curriculo.notaPrivacidade);

    // Act & Assert — alternar tema escuro → claro
    const raiz = page.locator('html');
    await expect(raiz).toHaveAttribute('data-tema', 'escuro');
    await page.getByRole('button', { name: 'Ativar modo claro' }).click();
    await expect(raiz).toHaveAttribute('data-tema', 'claro');
    await expect(page.getByRole('button', { name: 'Ativar modo escuro' })).toBeVisible();

    // Act & Assert — botão Imprimir / Salvar PDF invoca window.print()
    await page.evaluate(() => {
      globalThis.__chamouPrint = 0;
      globalThis.window.print = () => {
        globalThis.__chamouPrint += 1;
      };
    });
    await page.getByRole('button', { name: 'Imprimir / Salvar PDF' }).click();
    await expect.poll(() => page.evaluate(() => globalThis.__chamouPrint)).toBe(1);

    // Act & Assert — botão Copiar e-mail copia PERFIL.contato.email, confirma e restaura o rótulo
    const botaoCopiar = page.getByRole('button', { name: 'Copiar endereço de e-mail' });
    const rotuloCopiar = botaoCopiar.locator('.rotulo-copiar');
    await expect(rotuloCopiar).toHaveText('Copiar e-mail');

    await botaoCopiar.click();

    await expect.poll(() => page.evaluate(() => globalThis.__textosCopiados)).toEqual([PERFIL.contato.email]);
    await expect(rotuloCopiar).toHaveText('Copiado');
    await expect(page.locator('.toast.visivel')).toContainText('E-mail copiado para a área de transferência');
    await expect(rotuloCopiar).toHaveText('Copiar e-mail');
  });

  test('aplica @media print A4 em alto contraste partindo do tema escuro e oculta chrome do site', async ({
    page,
  }, testInfo) => {
    // Arrange
    await page.goto('/curriculo.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
    await expect(page.locator('.aurora')).toHaveCount(1);

    // Act
    await page.emulateMedia({ media: 'print' });

    // Assert — chrome, decorações e ações de tela ocultos em impressão
    const displaysOcultos = await page.evaluate((seletores) =>
      seletores.map((seletor) => {
        const elemento = globalThis.document.querySelector(seletor);
        return {
          seletor,
          existe: Boolean(elemento),
          display: elemento ? globalThis.getComputedStyle(elemento).display : null,
        };
      }),
    SELETORES_OCULTOS_PRINT);

    for (const item of displaysOcultos) {
      expect(item.existe, `Elemento ${item.seletor} deve existir no DOM para validar ocultação em print`).toBe(true);
      expect(item.display, `Elemento ${item.seletor} deve ter display: none em @media print`).toBe('none');
    }

    // Assert — folha e conteúdo principal visíveis
    await expect(page.locator('.cv-folha')).toBeVisible();
    await expect(page.locator('#cv-nome')).toBeVisible();
    await expect(page.locator('#cv-cabecalho .selo-disponibilidade')).toBeVisible();
    await expect(page.locator('#cv-projetos')).toBeVisible();

    // Assert — alto contraste preto no branco forçado mesmo partindo do tema escuro
    // e coluna Idiomas alinhada sem borda/padding mobile sob largura A4 (~688px)
    const estilosPrint = await page.evaluate(() => {
      const idiomas = globalThis.document.querySelector('#cv-idiomas');
      const estiloIdiomas = idiomas ? globalThis.getComputedStyle(idiomas) : null;
      return {
        bodyBg: globalThis.getComputedStyle(globalThis.document.body).backgroundColor,
        bodyColor: globalThis.getComputedStyle(globalThis.document.body).color,
        folhaBg: globalThis.getComputedStyle(globalThis.document.querySelector('.cv-folha')).backgroundColor,
        nomeColor: globalThis.getComputedStyle(globalThis.document.querySelector('#cv-nome')).color,
        folhaAltura: globalThis.document.querySelector('#cv-folha').scrollHeight,
        idiomasPaddingTop: estiloIdiomas?.paddingTop ?? null,
        idiomasBorderTopWidth: estiloIdiomas?.borderTopWidth ?? null,
      };
    });

    expect(estilosPrint.bodyBg).toBe('rgb(255, 255, 255)');
    expect(estilosPrint.bodyColor).toBe('rgb(0, 0, 0)');
    expect(estilosPrint.folhaBg).toBe('rgb(255, 255, 255)');
    expect(estilosPrint.nomeColor).toBe('rgb(0, 0, 0)');
    expect(estilosPrint.idiomasPaddingTop).toBe('0px');
    expect(estilosPrint.idiomasBorderTopWidth).toBe('0px');

    // Assert — altura compatível com 1–2 folhas A4 no viewport desktop
    if (testInfo.project.name === 'desktop') {
      expect(estilosPrint.folhaAltura).toBeGreaterThan(0);
      expect(estilosPrint.folhaAltura).toBeLessThanOrEqual(2400);
    }
  });

  test('garante ausência de dados sensíveis no DOM e zero cookies em index.html e curriculo.html (RN05, RNF04)', async ({
    page,
    context,
    monitor,
  }) => {
    for (const rota of ['/index.html', '/curriculo.html']) {
      await page.goto(rota, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('main')).toBeVisible();
      await monitor.verificarSemErros();

      const { html, texto } = await page.evaluate(() => ({
        html: globalThis.document.documentElement.innerHTML,
        texto: globalThis.document.body.innerText,
      }));

      validarSemDadosSensiveis(html, `innerHTML de ${rota}`);
      validarSemDadosSensiveis(texto, `innerText de ${rota}`);
    }

    expect(await context.cookies(), 'Site não deve definir nenhum cookie (RNF04)').toEqual([]);
  });
});
