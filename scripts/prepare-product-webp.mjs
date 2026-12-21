// Offline only. Immutable inputs, separate preview, no database credentials.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';

process.umask(0o077);
const snapshot = process.argv[2];
assert(
  /^supabase-\d{4}-\d{2}-\d{2}$/.test(snapshot),
  'Expected supabase-YYYY-MM-DD'
);
const source = join('.local-backups', snapshot);
const dest = source + '-webp-v1';
const limit = process.argv.includes('--all') ? Infinity : 20;
const inventory = JSON.parse(
  await readFile(join(source, 'manifest.json'), 'utf8')
);
const hash = (buffer) => createHash('sha256').update(buffer).digest('hex');
const rows = inventory.records
  .filter((r) => r.name.startsWith('products/') && r.bytes > 1_000_000)
  .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
  .slice(0, limit);
assert(
  rows.length > 0 && new Set(rows.map((r) => r.name)).size === rows.length
);
await mkdir(join(dest, 'products'), { recursive: true });
const files = [];
const encoded = new Map();
for (const row of rows) {
  assert(/^products\/[-a-zA-Z0-9_.]+$/.test(row.name));
  const input = await readFile(join(source, 'storage', row.name));
  assert.equal(hash(input), row.sha256);
  const meta = await sharp(input).metadata();
  assert.equal(meta.pages ?? 1, 1);
  const sideways = meta.orientation >= 5 && meta.orientation <= 8;
  // Match the site's existing handling of stale quarter-turn flags.
  const turn = sideways && meta.width > meta.height;
  let result = encoded.get(row.sha256);
  if (!result) {
    for (const [edge, quality] of [
      [1920, 88],
      [1800, 84],
      [1600, 82],
      [1440, 80],
    ]) {
      let image = sharp(input);
      if (turn) image = image.autoOrient();
      const buffer = await image
        .resize({
          width: edge,
          height: edge,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality, effort: 4 })
        .toBuffer();
      result = { buffer, quality, edge };
      if (buffer.length <= 500000) break;
    }
    encoded.set(row.sha256, result);
  }
  const { buffer, quality, edge } = result;
  assert(buffer.length < row.bytes);
  const sha256 = hash(buffer);
  // Separate paths keep subsequent seller deletions independent.
  const to = row.name + '.v1-' + sha256.slice(0, 16) + '.webp';
  const path = join(dest, to);
  try {
    await writeFile(path, buffer, { flag: 'wx' });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
  const saved = await readFile(path);
  assert.equal(hash(saved), sha256);
  const info = await sharp(saved).metadata();
  assert.equal(info.format, 'webp');
  const ratio = turn ? meta.height / meta.width : meta.width / meta.height;
  assert(Math.abs(info.width / ratio - info.height) < 2);
  if (meta.hasAlpha && !(await sharp(input).stats()).isOpaque)
    assert(info.hasAlpha);
  await sharp(saved).resize(80, 80).toBuffer();
  files.push({
    batch: 1 + Math.floor(files.length / 10),
    from: row.name,
    to,
    original: row.sha256,
    sha256,
    bytesBefore: row.bytes,
    bytesAfter: buffer.length,
    width: info.width,
    height: info.height,
    alpha: info.hasAlpha,
    orientation: meta.orientation ?? 1,
    turn,
    quality,
    edge,
  });
  if (files.length % 20 === 0) console.log('Verified', files.length);
}
const total = (field) => files.reduce((sum, f) => sum + f[field], 0);
const summary = {
  snapshot,
  count: files.length,
  uniqueSources: encoded.size,
  batches: files.at(-1).batch,
  before: total('bytesBefore'),
  after: total('bytesAfter'),
  projectedStorage:
    inventory.bytes - total('bytesBefore') + total('bytesAfter'),
  maxBytes: Math.max(...files.map((f) => f.bytesAfter)),
  overTarget: files.filter((f) => f.bytesAfter > 500000).length,
};
const name = join(dest, limit === 20 ? 'pilot.json' : 'manifest.json');
await writeFile(name + '.tmp', JSON.stringify({ summary, files }, null, 2));
await rename(name + '.tmp', name);
console.log(summary);
