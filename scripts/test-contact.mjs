import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import {
  CIRCULAR_WHATSAPP_NUMBER,
  buildWhatsappUrl,
  buildCircularProductInterestMessage,
} from '../src/app/lib/product-interest.ts';

const origin = new URL(process.env.TEST_URL || 'http://127.0.0.1:3000').origin;
assert.equal(new URL(origin).hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  let fail = false;
  const targets = [];
  await context.route('**/*', (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === 'wa.me') {
      targets.push(url);
      return route.fulfill({
        body: 'Mock WhatsApp',
        contentType: 'text/plain',
      });
    }
    if (url.origin !== origin || url.pathname.startsWith('/api/image'))
      return route.abort();
    if (req.method() === 'GET') return route.continue();
    if (url.pathname !== '/api/product-interest') return route.abort();
    if (fail) return route.fulfill({ status: 503, json: {} });
    const sku = req.postDataJSON().productSku;
    const message = buildCircularProductInterestMessage({
      code: 'INT-ABC123',
      product: { sku },
    });
    return route.fulfill({
      json: {
        whatsappUrl: buildWhatsappUrl(CIRCULAR_WHATSAPP_NUMBER, message),
      },
    });
  });
  const p = await context.newPage();
  await p.goto(origin + '/products');
  const links = await p
    .locator('a[href^="/products/"]')
    .evaluateAll((els) => [...new Set(els.map((e) => e.href))].slice(0, 2));
  assert.equal(links.length, 2);
  const consent = p.getByRole('checkbox', { name: /Permitir estadísticas/ });
  assert(!(await consent.isChecked()));
  assert(
    !(await p.evaluate(() =>
      window.dataLayer?.some((e) => e.event === 'catalog_view')
    ))
  );
  await consent.check();
  await p.waitForFunction(
    () => localStorage.getItem('circular.analytics.v1') === 'yes'
  );
  for (const link of links) {
    await p.goto(link);
    const sku = await p
      .getByText(/Referencia:/)
      .first()
      .innerText();
    assert.equal(await p.getByText('Calificación del vendedor').count(), 0);
    await p
      .getByText('Le escribís a Circular.moda.', { exact: true })
      .waitFor();
    assert.equal(
      await p.locator('a[href="/como-funciona#comprar"]').count(),
      1
    );
    for (fail of [false, true]) {
      const popup = context.waitForEvent('page');
      await p.getByRole('button', { name: 'Consultar por WhatsApp' }).click();
      const tab = await popup;
      await tab.waitForURL('https://wa.me/**');
      const target = targets.at(-1);
      assert.equal(target.pathname, '/' + CIRCULAR_WHATSAPP_NUMBER);
      const message = target.searchParams.get('text');
      assert(message.startsWith('Hola Circular.moda'));
      assert(message.includes(sku.split(':').at(-1).trim()));
      assert.equal(message.includes('INT-ABC123'), !fail);
      assert.equal(p.url(), link);
      await tab.close();
    }
    const events = await p.evaluate(() =>
      window.dataLayer.filter((e) =>
        ['product_view', 'offer_click', 'whatsapp_redirect'].includes(e.event)
      )
    );
    assert.deepEqual(
      events.map((e) => e.event),
      [
        'product_view',
        'offer_click',
        'whatsapp_redirect',
        'offer_click',
        'whatsapp_redirect',
      ]
    );
    for (const event of events)
      assert.deepEqual(Object.keys(event).sort(), ['event', 'viewport']);
  }
  await Promise.all([p.waitForEvent('load'), consent.uncheck()]);
  assert(!(await consent.isChecked()));
  await context.close();
  assert.equal(targets.length, 4);
  console.log('2 fiches × API simulée disponible et indisponible OK');
} finally {
  await browser.close();
}
