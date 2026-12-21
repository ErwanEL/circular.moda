import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { publicSeller, sellerRedirect, publicShelf } from './public-sellers.ts';
import { sellerPath } from './profile-identity.ts';

function fixture(rows, status = 200) {
  const calls = [];
  const db = createClient('https://test.invalid', 'dummy', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url) => {
        const q = new URL(url);
        calls.push(q);
        assert.doesNotMatch(
          q.searchParams.get('select'),
          /\*|phone|user_id|email|favorite|session/
        );
        return Response.json(rows, { status });
      },
    },
  });
  return { db, calls };
}
test('Une lecture publique résout un ancien pseudo sans compter les produits', async () => {
  const { db, calls } = fixture([{ seller: { id: 42, username: 'nouveau' } }]);
  assert.equal(sellerPath(await publicSeller(db, 'ancien')), '/@nouveau');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].searchParams.get('username'), 'eq.ancien');
  assert.doesNotMatch(calls[0].searchParams.get('select'), /products/);
});
test('Ancien lien numérique limité au pseudo et à son identifiant', async () => {
  const { db, calls } = fixture([{ id: 42, username: 'boutique' }]);
  assert.equal(sellerPath(await sellerRedirect(db, 42)), '/@boutique');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].searchParams.get('select'), 'id,username');
  assert.equal(calls[0].searchParams.get('id'), 'eq.42');
});
test('Une requête pour sept cartes et le nombre total des annonces', async () => {
  const { db, calls } = fixture([
    {
      id: 42,
      username: 'boutique',
      name: 'Anna',
      items: Array.from({ length: 7 }, (_, id) => ({ id })),
      total: [{ count: 19 }],
    },
  ]);
  const { user, items } = await publicShelf(db, '42');
  assert.equal(user.productCount, 19);
  assert.equal(items.length, 7);
  assert.equal(calls.length, 1);
  const params = calls[0].searchParams;
  assert.equal(params.get('items.limit'), '7');
  assert.equal(params.get('items.order'), 'created_at.desc,id.desc');
  assert.match(params.get('select'), /total:products!owner\(count\)/);
  assert.equal(params.get('id'), 'eq.42');
});
test('Les réservations orphelines et les pseudos inconnus sont absents, les erreurs remontent', async () => {
  for (const rows of [[], [{ seller: null }]])
    assert.equal(await publicSeller(fixture(rows).db, 'ancien'), null);
  for (const fn of [publicSeller, sellerRedirect, publicShelf]) {
    const { db } = fixture({ code: '42501', message: 'denied' }, 403);
    await assert.rejects(fn(db, '42'), { code: '42501' });
  }
});
