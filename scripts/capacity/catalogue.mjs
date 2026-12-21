// Snapshot only public product fields. No authentication data or seller contacts.
import { parse } from 'dotenv';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import sharp from 'sharp';
import { buildProductSlug } from '../../src/app/lib/product-slug.ts';

process.umask(0o077);
const [action, date] = process.argv.slice(2);
assert.match(date ?? '', /^\d{4}-\d\d-\d\d$/);
const project = 'mygfywownbtwjjosadvd';
const origin = 'https://' + project + '.supabase.co';
const root = '.local-backups/supabase-' + date;
const file = join(root, 'catalogue.json');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const media = JSON.parse(
  await readFile(join(root, 'manifest.json'), 'utf8')
).records;
const index = new Map(media.map((row) => [row.name, row]));
assert.equal(index.size, media.length);

async function snapshot() {
  const env = parse(await readFile('.env.local', 'utf8'));
  assert.equal(new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin, origin);
  assert(env.SUPABASE_ACCESS_TOKEN);
  const query = `select count(*)::int as n, count(distinct p.owner)::int as sellers,
 count(u.id)::int as valid_owners, json_agg(p order by p.id)::text as payload
 from (select id,created_at,name,price,size,color,category,owner,images,gender,description,sku,public_id,featured from public.products) p
 left join public.users u on u.id=p.owner`;
  const res = await fetch(
    'https://api.supabase.com/v1/projects/' +
      project +
      '/database/query/read-only',
    {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
      headers: {
        Authorization: 'Bearer ' + env.SUPABASE_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    }
  );
  if (!res.ok) throw Error('Supabase HTTP ' + res.status);
  const [row] = await res.json();
  assert(
    row.n > 0 &&
      row.valid_owners === row.n &&
      JSON.parse(row.payload).length === row.n
  );
  const data = JSON.stringify({
    at: new Date().toISOString(),
    project,
    ...row,
  });
  await mkdir(root, { recursive: true, mode: 0o700 });
  await writeFile(file, data, { flag: 'wx', mode: 0o600 });
  await writeFile(file + '.sha256', hash(data), { flag: 'wx', mode: 0o600 });
  console.log({
    products: row.n,
    sellers: row.sellers,
    bytes: Buffer.byteLength(data),
  });
}

async function restore() {
  const data = await readFile(file);
  assert.equal(hash(data), await readFile(file + '.sha256', 'utf8'));
  const snapshot = JSON.parse(data);
  assert.equal(snapshot.project, project);
  const db = new PGlite();
  try {
    await db.exec(
      `create table products(id bigint primary key,created_at timestamptz,name text,price numeric,size text,color text,category text,owner bigint not null,images text[],gender text,description text,sku text unique,public_id uuid unique not null,featured boolean);`
    );
    await db.query(
      'insert into products select * from json_populate_recordset(null::products,$1::json)',
      [snapshot.payload]
    );
    const { rows } = await db.query(
      'select id,public_id,name,owner,images from products order by id'
    );
    assert.equal(rows.length, snapshot.n);
    assert.equal(new Set(rows.map((p) => p.owner)).size, snapshot.sellers);
    const sample = [];
    const slugs = new Set(),
      verified = new Set();
    let decoded = 0,
      refs = 0;
    const prefix = origin + '/storage/v1/object/public/storage/';
    for (const p of rows) {
      const slug = buildProductSlug(p);
      assert(slug?.endsWith(p.public_id));
      slugs.add(slug);
      assert(p.images?.length > 0);
      for (const url of p.images) {
        refs++;
        assert(url.startsWith(prefix));
        const key = decodeURIComponent(url.slice(prefix.length));
        assert(
          !key.split('/').some((part) => !part || part === '.' || part === '..')
        );
        const record = index.get(key);
        assert(record, 'Missing image in local inventory');
        if (verified.has(key)) continue;
        const bytes = await readFile(join(root, 'storage', key));
        assert.equal(bytes.length, record.bytes);
        assert.equal(hash(bytes), record.sha256);
        verified.add(key);
      }
    }
    assert.equal(slugs.size, rows.length);
    for (let i = 0; i < Math.min(10, rows.length); i++) {
      const product = rows[Math.floor((i * rows.length) / 10)];
      const {
        rows: [restored],
      } = await db.query('select * from products where public_id=$1', [
        product.public_id,
      ]);
      assert.equal(buildProductSlug(restored), buildProductSlug(product));
      const photos = [];
      for (const url of restored.images) {
        const key = decodeURIComponent(url.slice(prefix.length));
        const body = await readFile(join(root, 'storage', key));
        photos.push({ body, format: index.get(key).format });
        await sharp(body).resize(300).webp().toBuffer();
        decoded++;
      }
      sample.push({ row: restored, photos });
    }
    console.log({
      snapshot: snapshot.at,
      products: rows.length,
      sellers: snapshot.sellers,
      refs,
      verified: verified.size,
      decoded,
      seconds: (performance.now() / 1000).toFixed(1),
    });
    return sample;
  } finally {
    await db.close();
  }
}

try {
  if (action === 'snapshot') await snapshot();
  else if (action === 'restore') await restore();
  else if (action === 'preview') {
    const sample = await restore();
    const { localSite } = await import('./run.mjs');
    await localSite(sample);
  } else throw Error('Expected snapshot, restore or preview');
} catch (error) {
  console.error(
    'Catalogue check failed',
    error.code ?? error.name,
    error.stack?.split('\n').find((l) => l.includes('catalogue.mjs:'))
  );
  process.exitCode = 1;
}
