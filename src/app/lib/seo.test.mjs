import test from 'node:test';
import assert from 'node:assert/strict';
import { productSchema, jsonLd, siteOrigin } from './seo.ts';

test('public schema escapes markup, excludes contact fields, ratings and unknown stock', () => {
  const p = {
    slug: 'vestido',
    SKU: 'SKU-X',
    Price: 123,
    description: '</script><script>',
    phone: 'private',
  };
  const encoded = jsonLd(productSchema(p));
  assert(!encoded.includes('<'));
  assert(!encoded.includes('private'));
  const data = JSON.parse(encoded);
  assert.equal(data.description, p.description);
  assert.equal(data.url, siteOrigin + '/products/vestido');
  assert.equal(data.offers.priceCurrency, 'ARS');
  assert.equal(data.offers.price, 123);
  assert(!('availability' in data.offers));
  assert(!('aggregateRating' in data));
  assert.equal(
    productSchema({ ...p, stock: 0 }).offers.availability,
    'https://schema.org/OutOfStock'
  );
  assert.equal(productSchema({ ...p, Price: null }).offers, undefined);
});
