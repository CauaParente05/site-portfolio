import { test as base, expect } from '@playwright/test';

/**
 * Fixture base do Playwright com monitoramento automático (`monitor`) de erros
 * de console, `pageerror`, violações de CSP e interceptação determinística de
 * Google Fonts (F5, RNF03).
 */
export const test = base.extend({
  monitor: [
    async ({ page }, use) => {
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
    },
    { auto: true },
  ],
});

export { expect };
