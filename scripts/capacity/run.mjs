// No remote target or credentials. Both servers bind exclusively to loopback.
import {
  mkdtemp,
  cp,
  readFile,
  writeFile,
  symlink,
  rm,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';

import { pathToFileURL } from 'node:url';

export async function localSite(sample) {
  const media = new Map();
  const cwd = await mkdtemp(join(tmpdir(), 'circular-load-'));
  const host = '127.0.0.1';
  async function listen(server) {
    server.listen(0, host);
    await once(server, 'listening');
    return 'http://' + host + ':' + server.address().port;
  }
  const jpeg = await sharp({
    create: {
      width: 1440,
      height: 1920,
      channels: 3,
      noise: { type: 'gaussian', mean: 128, sigma: 32 },
    },
  })
    .jpeg({ quality: 80 })
    .toBuffer();
  const counts = { rest: 0, storage: 0 };
  const seller = {
    id: 1,
    name: 'Luna',
    username: 'luna-demo',
    pinned_product_ids: [],
  };
  const db = createServer((req, res) => {
    const { pathname, searchParams: q } = new URL(req.url, base);
    if (pathname.startsWith('/storage/')) {
      counts.storage++;
      if (sample) {
        const bytes = media.get(pathname);
        if (!bytes) {
          res.statusCode = 404;
          return res.end();
        }
        res.setHeader('Content-Type', 'image/' + bytes.format);
        return res.end(bytes.body);
      }
      res.setHeader('Content-Type', 'image/jpeg');
      return res.end(jpeg);
    }
    counts.rest++;
    let rows = [];
    const table = pathname.split('/').at(-1);
    if (table === 'products') {
      rows = products.filter((p) =>
        ['id', 'public_id', 'featured', 'owner'].every((key) => {
          const f = q.get(key);
          return (
            !f ||
            (f.startsWith('in.') ? f.includes(p[key]) : f === 'eq.' + p[key])
          );
        })
      );
    } else if (table === 'users') {
      const items = products.filter((p) => p.owner === 1);
      rows = [
        {
          ...seller,
          total: [{ count: items.length }],
          items: items.slice(0, 7),
        },
      ];
    } else if (table === 'seller_usernames') rows = [{ seller }];
    else if (['categories', 'colors', 'genders'].includes(table))
      rows = [{ category: 'Vestido', color: 'Azul', gender: 'Mujer' }];
    const fields = q.get('select');
    if (table === 'products' && fields && fields !== '*')
      rows = rows.map((p) =>
        Object.fromEntries(fields.split(',').map((k) => [k, p[k]]))
      );
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(rows.slice(0, Number(q.get('limit') || 1000))));
  });
  const base = await listen(db);
  const image = (i) =>
    base + '/storage/v1/object/public/storage/products/' + i + '.jpg';
  function item(id) {
    return {
      id,
      public_id: '00000000-0000-4000-8000-' + String(id).padStart(12, '0'),
      owner: 1,
      name: 'Vestido ' + id,
      featured: true,
      price: 2300,
      sku: 'test' + id,
      category: 'Vestido',
      size: 'M',
      images: [image(id)],
      created_at: new Date(1700000000000 + 1000 * id).toISOString(),
    };
  }
  const products = sample
    ? sample.map(({ row, photos }) => ({
        ...row,
        owner: 1,
        images: photos.map((photo) => {
          const url = image(media.size + 1);
          media.set(new URL(url).pathname, photo);
          return url;
        }),
      }))
    : Array.from({ length: 12 }, (_, i) => item(12 - i));
  const secret = randomUUID();
  const env = {
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'fixture',
    OPENAI_API_KEY: 'fixture',
    PATH: process.env.PATH,
    HOME: cwd,
    NEXT_TELEMETRY_DISABLED: '1',
    NEXT_PUBLIC_SUPABASE_URL: base,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'fixture',
    SUPABASE_SERVICE_ROLE_KEY: 'fixture',
    REVALIDATE_SECRET: secret,
  };
  let app;
  try {
    for (const file of [
      'src',
      'public',
      'content',
      'next.config.ts',
      'package.json',
      'tsconfig.json',
    ])
      await cp(file, join(cwd, file), { recursive: true });
    await symlink(resolve('node_modules'), join(cwd, 'node_modules'), 'dir');
    const layout = join(cwd, 'src/app/layout.tsx');
    const source = await readFile(layout, 'utf8');
    await writeFile(
      layout,
      source
        .replace(/import .*next\/font\/google.*\n/, '')
        .replace(
          /const geistSans[\s\S]*?export const metadata/,
          "const geistSans={variable:''},geistMono={variable:''};\nexport const metadata"
        )
    );
    const next = (...args) =>
      spawn(
        process.execPath,
        [resolve('node_modules/next/dist/bin/next'), ...args],
        { cwd, env, stdio: 'inherit' }
      );
    const build = next('build', '--webpack');
    if ((await once(build, 'exit'))[0] !== 0) throw Error('Local build failed');
    const portServer = createServer();
    const target = await listen(portServer);
    await new Promise((done) => portServer.close(done));
    app = next('start', '-H', host, '-p', new URL(target).port);
    if (sample) {
      const { checkPages } = await import('./check-pages.mjs');
      return await checkPages(target, products);
    }
    const { replay } = await import('./replay.mjs');
    await replay({
      target,
      counts,
      secret,
      image,
      publish(id) {
        const p = item(id);
        products.unshift(p);
        return p;
      },
    });
  } finally {
    if (app && app.exitCode === null) {
      app.kill();
      await once(app, 'exit');
    }
    db.close();
    await rm(cwd, { recursive: true, force: true });
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await localSite();
