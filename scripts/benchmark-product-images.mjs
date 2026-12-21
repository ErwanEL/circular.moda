import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { resizeProductImage } from '../src/app/lib/resize-product-image.ts';
import assert from 'node:assert/strict';

const snapshot = process.argv[2];
assert(/^supabase-\d{4}-\d{2}-\d{2}$/.test(snapshot));
const root = join('.local-backups', snapshot),
  prepared = root + '-webp-v1';
const { files } = JSON.parse(
  await readFile(join(prepared, 'pilot.json'), 'utf8')
);
const sample = await Promise.all(
  files.map(async (f) => ({
    before: await readFile(join(root, 'storage', f.from)),
    after: await readFile(join(prepared, f.to)),
  }))
);
async function oldResize(input, width, height) {
  const meta = await sharp(input).metadata();
  let image = sharp(input);
  if (
    meta.orientation >= 5 &&
    meta.orientation <= 8 &&
    meta.width > meta.height
  )
    image = image.rotate();
  return image
    .resize(width, height, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer();
}
const sizes = [
  [300, undefined],
  [undefined, 800],
  [80, 80],
];
sharp.cache(false);
for (const key of ['before', 'proxy', 'after']) {
  const resize = key === 'before' ? oldResize : resizeProductImage;
  await resize(sample[0][key === 'proxy' ? 'before' : key], 300);
  const metrics = [];
  for (const [w, h] of sizes) {
    let bytes = 0,
      source = 0;
    const start = process.cpuUsage();
    for (const pair of sample) {
      const buf = pair[key === 'proxy' ? 'before' : key];
      const out = await resize(buf, w, h);
      bytes += out.length;
      source += buf.length;
    }
    const { user, system } = process.cpuUsage(start);
    metrics.push({
      size: w ?? h,
      cpuMs: Math.round((user + system) / 1000),
      bytes,
      source,
    });
  }
  console.log(key, metrics);
}
