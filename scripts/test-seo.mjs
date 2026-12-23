import assert from 'node:assert/strict';
const origin = new URL(process.env.TEST_URL || 'http://127.0.0.1:3000');
assert(['127.0.0.1', 'localhost'].includes(origin.hostname));
const site = 'https://www.circular.moda';
const read = async (path) => {
  const response = await fetch(new URL(path, origin), { redirect: 'error' });
  assert.equal(response.status, 200, path);
  return response.text();
};
const titles = new Set();
for (const path of [
  '/',
  '/como-funciona',
  '/products',
  '/products?category=dresses',
  '/products?q=zzztestzz&category=dresses',
]) {
  const html = await read(path);
  if (path === '/como-funciona') {
    assert(html.includes('¿Quién recibe mi WhatsApp?'));
    assert(html.includes('¿Necesito una cuenta para publicar?'));
  }
  if (path === '/products?category=dresses')
    assert(html.includes('Compará el largo desde el hombro'));
  const search = path.includes('q=');
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  assert(title, path);
  if (!search) assert(!titles.has(title), title);
  titles.add(title);
  assert.equal(html.match(/<h1[ >]/g)?.length, 1, path);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.equal(new URL(canonical).href, site + (search ? '/products' : path));
  assert.equal(/name="robots" content="noindex/.test(html), search);
  if (path.endsWith('dresses') && !search) {
    const item = html.match(/href="(\/products\/[^"]+)"/)?.[1];
    assert(item);
    const detail = await read(item);
    const json = detail.match(
      /<script type="application\/ld\+json">(.+?)<\/script>/
    )?.[1];
    const [schema, trail] = JSON.parse(json);
    assert.equal(schema.url, site + item);
    assert.equal(schema['@type'], 'Product');
    assert.equal(trail['@type'], 'BreadcrumbList');
    assert(!schema.aggregateRating);
    assert(detail.includes(schema.sku));
  }
  console.log(path, canonical);
}
const rules = await read('/robots.txt');
assert(
  rules.includes('Allow: /api/image?') &&
    rules.includes('Allow: /_next/static/')
);
const sitemap = await read('/sitemap.xml');
assert(sitemap.includes('<loc>' + site + '/products/'));
assert(!sitemap.includes('<loc>https://circular.moda'));
console.log('Robots et sitemap OK');
