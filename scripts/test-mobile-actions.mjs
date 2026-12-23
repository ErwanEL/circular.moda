import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.env.TEST_URL || 'http://127.0.0.1:3000');
assert(['localhost', '127.0.0.1'].includes(base.hostname));
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({
    baseURL: base.origin,
    hasTouch: true,
    viewport: { width: 375, height: 667 },
    serviceWorkers: 'block',
  });
  // Only exercise local UI. Never create an interest request or open WhatsApp.
  const localOnly = (route) => {
    const url = new URL(route.request().url());
    return url.origin === base.origin &&
      route.request().method() === 'GET' &&
      !url.pathname.startsWith('/api/image')
      ? route.continue()
      : route.abort();
  };
  await page.route('**/*', localOnly);
  const support = page.locator('.whatsapp-support');
  const button = (name) => page.getByRole('button', { name });
  async function checkAction(action, scroll = true) {
    await action.waitFor({ state: 'visible' });
    if (scroll) {
      await action.evaluate((el) =>
        window.scrollBy(
          0,
          el.getBoundingClientRect().bottom - window.innerHeight + 28
        )
      );
    }
    await action.tap({ trial: true });
    assert.equal(await support.isVisible(), false);
    const uncovered = await action.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.top >= 0 &&
        r.bottom <= innerHeight &&
        r.left >= 0 &&
        r.right <= innerWidth &&
        [16, r.width / 2, r.width - 32].every((x) =>
          el.contains(
            document.elementFromPoint(r.left + x, r.top + r.height / 2)
          )
        )
      );
    });
    if (!uncovered) {
      console.error(
        await action.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return [
            innerWidth,
            r.toJSON(),
            [16, r.width / 2, r.width - 32].map(
              (x) =>
                document.elementFromPoint(r.left + x, r.top + r.height / 2)
                  ?.tagName
            ),
          ];
        })
      );
    }
    assert(uncovered, await action.innerText());
  }
  const widths = [320, 375, 390, 430];
  const resize = (width) => page.setViewportSize({ width, height: 667 });
  await page.goto('/');
  await page.locator('aside[aria-label="Instalar Circular Moda"]').waitFor();
  await page.getByRole('button', { name: /Abrir menú/ }).waitFor();
  for (const width of widths) {
    await resize(width);
    await checkAction(
      page.getByRole('link', { name: 'Vender ya', exact: true }).first()
    );
  }
  await button(/Abrir menú/).tap();
  await page.getByRole('link', { name: 'Contacto por WhatsApp' }).waitFor();
  await page.goto('/products');
  const trigger = button(/^Filtros/).first();
  const dialog = page.getByRole('dialog', { name: 'Filtros de productos' });
  const focused = (el) => el === document.activeElement;
  for (const width of widths) {
    await resize(width);
    const searchBox = await page.getByRole('searchbox').boundingBox();
    assert(searchBox.y > 0 && searchBox.y + searchBox.height < 667);
    await trigger.tap();
    await dialog.waitFor();
    assert(await button('Cerrar filtros').evaluate(focused));
    await checkAction(
      dialog.getByRole('button', { name: 'Aplicar filtros' }),
      false
    );
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert(await trigger.evaluate(focused));
  }
  await trigger.tap();
  await button('Cancelar').tap();
  await dialog.waitFor({ state: 'detached' });
  assert(await trigger.evaluate(focused));
  await trigger.tap();
  await dialog.locator('select').first().selectOption('dresses');
  await dialog.getByRole('button', { name: 'Aplicar filtros' }).tap();
  await page.waitForURL(
    (url) => url.searchParams.get('category') === 'dresses'
  );
  await trigger.tap();
  await dialog.waitFor();
  await resize(1100);
  await dialog.waitFor({ state: 'detached' });
  assert.notEqual(
    await page.evaluate(() => document.body.style.overflow),
    'hidden'
  );
  const search = page.getByRole('searchbox');
  for (const term of ['vestido', 'zzztestzz']) {
    await search.fill(term);
    await search.press('Enter');
    await page.waitForURL(
      (url) =>
        url.searchParams.get('q') === term &&
        url.searchParams.get('category') === 'dresses'
    );
    assert.equal(
      await page.getByText('Destacados', { exact: true }).count(),
      0
    );
  }
  await page.getByText('“zzztestzz” · Vestidos').waitFor();
  await page.getByText('Quitar filtros', { exact: true }).click();
  await page.waitForURL(
    (url) =>
      !url.searchParams.has('category') &&
      url.searchParams.get('q') === 'zzztestzz'
  );
  await page.getByText('Ver todas las prendas', { exact: true }).click();
  await page.waitForURL((url) => !url.search);
  const product = await page
    .locator('a[href^="/products/"]')
    .first()
    .getAttribute('href');
  await page.goto(product);
  for (const width of widths) {
    await resize(width);
    await checkAction(
      button(/Hacer una oferta|Consultar por WhatsApp/).first()
    );
  }
  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await desktop.route('**/*', localOnly);
  await desktop.goto(base.origin);
  await desktop.locator('.whatsapp-support').waitFor();
  for (const expected of [
    'Saltar al contenido',
    'circular.moda',
    'Home',
    'Cómo funciona',
    'Catalogo de articulos',
  ]) {
    await desktop.keyboard.press('Tab');
    assert.equal(
      await desktop.evaluate(() => document.activeElement.textContent.trim()),
      expected
    );
  }
  await desktop.keyboard.press('Enter');
  await desktop.waitForURL('**/products');
  await desktop.setViewportSize({ width: 720, height: 450 });
  await desktop.getByRole('button', { name: 'Abrir menú' }).press('Enter');
  await desktop.keyboard.press('Escape');
  assert(
    await desktop.getByRole('button', { name: 'Abrir menú' }).evaluate(focused)
  );
  await desktop.close();
  await page.close();
  console.log('Mobile actions, keyboard, resize and desktop support OK');
} finally {
  await browser.close();
}
