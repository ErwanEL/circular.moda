import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_DETAILS_TAG,
  PRODUCTS_TAG,
  FEATURED_TAG,
  getProductTag,
  getSellerTag,
  detailSeconds,
  productInvalidation,
  productOwner,
  suggestionIds,
} from './product-cache.ts';

const id = '71d3c794-2d32-4548-b84a-a7ea9dd02880';
const slug = 'camisa-' + id;
const oldSlug = 'blusa-' + id;
test('Une modification touche les deux URL, les deux vendeurs et les listes, sans purger les autres fiches', () => {
  const { tags, paths } = productInvalidation({
    slug,
    oldSlug,
    records: [{ owner: 10 }, { owner: 17 }],
  });
  assert.deepEqual(tags, [
    PRODUCTS_TAG,
    getProductTag(id),
    FEATURED_TAG,
    getSellerTag(10),
    getSellerTag(17),
  ]);
  assert.equal(getProductTag(oldSlug), getProductTag(slug));
  for (const url of [
    '/',
    '/products',
    '/sitemap.xml',
    '/products/' + slug,
    '/products/' + oldSlug,
    '/user/10',
    '/user/17',
  ])
    assert.ok(paths.includes(url));
  assert.ok(!tags.includes(ALL_DETAILS_TAG));
});
test('La suppression via old_record invalide les suggestions et les anciennes URL', () => {
  const { tags, paths } = productInvalidation({
    oldSlug,
    records: [{ owner: 3 }],
  });
  assert.ok(tags.includes(getProductTag(id)));
  assert.ok(tags.includes(getSellerTag('3')));
  assert.ok(paths.includes('/products/' + oldSlug));
});
test('Les événements incomplets déclenchent une purge de sécurité', () => {
  for (const options of [
    {},
    { slug },
    { records: [{ owner: 12 }] },
    { slug, records: [{}] },
    { slug, records: [{ owner: 12 }, {}] },
  ]) {
    assert.ok(productInvalidation(options).tags.includes(ALL_DETAILS_TAG));
  }
  assert.equal(productOwner({ owner: '../' }), null);
});
test('Le pilote 6 h exige un UUID explicitement choisi, y compris après renommage', () => {
  assert.equal(detailSeconds(slug), 3600);
  assert.equal(detailSeconds(slug, '*'), 3600);
  assert.equal(detailSeconds(oldSlug, 'other, ' + id.toUpperCase()), 21600);
  assert.equal(detailSeconds('legacy', 'legacy'), 3600);
});
test('Les groupes de suggestions couvrent les petites listes et le dernier lot sans doublons', () => {
  for (let size = 0; size < 30; size++) {
    const ids = Array.from({ length: size }, (_, i) => String(i));
    const seen = new Set();
    for (let i = 0; i < 20; i++) {
      const group = suggestionIds(ids, String(i));
      assert.equal(new Set(group).size, Math.min(size, 7));
      group.forEach((x) => seen.add(x));
    }
    assert.equal(seen.size, size);
  }
});

test('Une modification hors sélection conserve le cache de l’accueil', () => {
  const record = { owner: 12, featured: false };
  const change = productInvalidation({ slug, records: [record, record] });
  assert.ok(!change.tags.includes(FEATURED_TAG));
  assert.ok(!change.paths.includes('/'));
  assert.ok(
    productInvalidation({
      slug,
      records: [record, { ...record, featured: true }],
    }).tags.includes(FEATURED_TAG)
  );
});
