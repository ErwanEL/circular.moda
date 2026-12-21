import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { buildProductSlug } from '../../src/app/lib/product-slug.ts';
import sharp from 'sharp';

export async function checkPages(target, products) {
  assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/);
  const load = (path) =>
    fetch(target + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
  for (let i = 0; i < 50; i++) {
    try {
      const res = await load('/');
      await res.arrayBuffer();
      if (res.ok) break;
    } catch {
      /* starting */
    }
    if (i === 49) throw Error('Local preview unavailable');
    await wait(200);
  }
  let images = 0;
  for (const product of products) {
    const path = '/products/' + buildProductSlug(product);
    const page = await load(path);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert(html.includes('https://circular.moda' + path));
    assert(
      html.includes(encodeURIComponent(product.images[0])) ||
        html.includes(product.images[0])
    );
    for (const url of product.images) {
      const image = await load(
        '/api/image?' + new URLSearchParams({ url, h: '800' })
      );
      assert.equal(image.status, 200);
      assert.equal(image.headers.get('content-type'), 'image/webp');
      const meta = await sharp(
        Buffer.from(await image.arrayBuffer())
      ).metadata();
      assert(meta.height > 0 && meta.height <= 800 && meta.format === 'webp');
      images++;
    }
  }
  console.log({ pages: products.length, images });
}
