import { mkdir, readFile, readdir, writeFile, rename } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import type { RecordData } from './model';
const dir = path.resolve('.local/capacity');
export async function save(row: RecordData) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const dest = path.join(dir, row.at + '-' + randomUUID() + '.json');
  await writeFile(dest + '.tmp', JSON.stringify(row), {
    mode: 0o600,
    flag: 'wx',
  });
  await rename(dest + '.tmp', dest);
}
export async function history(): Promise<RecordData[]> {
  const files = await readdir(dir).catch((e) => {
    if (e.code === 'ENOENT') return [] as string[];
    throw e;
  });
  return Promise.all(
    files
      .filter((f) => f.endsWith('.json'))
      .sort()
      .reverse()
      .slice(0, 180)
      .map(async (f) => JSON.parse(await readFile(path.join(dir, f), 'utf8')))
  );
}
