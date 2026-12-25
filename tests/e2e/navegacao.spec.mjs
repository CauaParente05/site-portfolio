import { test, expect } from './fixtures.mjs';

test('Contato na raiz mantém o documento e funciona ao voltar e repetir', async ({ page, isMobile }) => {
  await page.goto('/');
  const origem = await page.evaluate(() => globalThis.performance.timeOrigin);
  for (let i = 0; i < 3; i++) {
    if (isMobile) await page.locator('#botao-menu').click();
    await page.locator('#menu a[href="#contato"]').click();
    await expect(page).toHaveURL(/\/#contato$/);
    await expect(page.locator('#titulo-contato')).toBeInViewport();
    expect(await page.evaluate(() => globalThis.performance.timeOrigin)).toBe(origem);
    await page.goBack();
    await expect(page.locator('.hero-nome')).toBeInViewport();
  }
});

test('link direto e navegação de Projetos até Contato com movimento reduzido', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html#contato');
  await expect(page.locator('#titulo-contato')).toBeInViewport();
  await page.goto('/portfolio.html');
  if (isMobile) await page.locator('#botao-menu').click();
  await page.locator('#menu a[href$="#contato"]').click();
  await expect(page.locator('#titulo-contato')).toBeInViewport();
  await page.goBack();
  await expect(page.locator('#lista-projetos h2').first()).toBeVisible();
});
