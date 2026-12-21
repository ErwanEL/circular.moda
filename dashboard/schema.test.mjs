import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('Les réponses invalides ne remplacent pas la structure locale', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'moda-schema-'));
  const cwd = process.cwd();
  t.after(async () => {
    process.chdir(cwd);
    await rm(root, { recursive: true, force: true });
  });
  await mkdir(path.join(root, 'dashboard'));
  process.chdir(path.join(root, 'dashboard'));
  await writeFile(
    '../.env.local',
    'NEXT_PUBLIC_SUPABASE_URL=https://mygfywownbtwjjosadvd.supabase.co\nSUPABASE_ACCESS_TOKEN=test'
  );
  const { refreshSchema, readSchema } = await import('./app/schema/store.ts');
  const table = {
    name: 'products',
    rls: true,
    columns: [{ name: 'id', type: 'uuid', primary: true, nullable: false }],
    links: [],
  };
  let response = [{ ...table, extra: 'ignored' }];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(
      url,
      'https://api.supabase.com/v1/projects/mygfywownbtwjjosadvd/database/query/read-only'
    );
    const { query } = JSON.parse(options.body);
    assert.doesNotMatch(query, /\b(from|join)\s+public\./i);
    return Response.json(response);
  });
  assert.equal(await readSchema(), null);
  const first = await refreshSchema();
  assert.deepEqual(first.tables, [table]);
  for (response of [[], [{ ...table, columns: [{}] }], null]) {
    await assert.rejects(refreshSchema());
    assert.deepEqual(await readSchema(), first);
  }
});
