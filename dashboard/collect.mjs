import { parse } from 'dotenv';
import { readFile } from 'node:fs/promises';
import { checked, alerts } from './app/capacity/model.ts';
import { save } from './app/capacity/files.ts';
const ref = 'mygfywownbtwjjosadvd';
const at = new Date().toISOString();
const yesterday = new Date(Date.parse(at) - 86400000)
  .toISOString()
  .slice(0, 10);
async function check(path) {
  try {
    const res = await fetch('https://www.circular.moda' + path, {
      method: path === '/' ? 'HEAD' : 'GET',
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
    });
    if (res.status !== 200) return res.status;
    if (!res.headers.get('content-type')?.includes('text/html')) return 0;
    if (path !== '/' && !/href="\/products\/[^"]+"/.test(await res.text()))
      return 0;
    return 200;
  } catch {
    return null;
  }
}
async function project() {
  const env = parse(await readFile('../.env.local', 'utf8'));
  if (
    !env.SUPABASE_ACCESS_TOKEN ||
    new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin !==
      'https://' + ref + '.supabase.co'
  )
    throw Error();
  async function get(path, query) {
    const res = await fetch(
      'https://api.supabase.com/v1/projects/' + ref + path,
      {
        method: query ? 'POST' : 'GET',
        body: query ? JSON.stringify({ query }) : undefined,
        headers: {
          Authorization: 'Bearer ' + env.SUPABASE_ACCESS_TOKEN,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(20000),
        redirect: 'error',
      }
    );
    if (!res.ok) throw Error();
    return res.json();
  }
  const [rows, traffic] = await Promise.all([
    get(
      '/database/query/read-only',
      `select pg_database_size(current_database()) db,case when count(*)=count(metadata->>'size') then coalesce(sum((metadata->>'size')::bigint),0) end bytes,count(*) objects,(select count(*) from public.products where created_at >= '${yesterday}T00:00:00Z'::timestamptz and created_at < '${at.slice(0, 10)}T00:00:00Z'::timestamptz) publications from storage.objects`
    ).catch(() => null),
    get('/analytics/endpoints/usage.api-counts?interval=7day').catch(
      () => null
    ),
  ]);
  const row = rows?.[0],
    day = traffic?.result?.find((d) => d.timestamp.slice(0, 10) === yesterday);
  return [
    row?.bytes == null ? null : Number(row.bytes) / 1e6,
    row ? Number(row.db) / 1e6 : null,
    row?.objects ?? null,
    row?.publications ?? null,
    day?.total_rest_requests ?? null,
    day?.total_storage_requests ?? null,
  ];
}
const results = await Promise.all([
  Promise.all(['/', '/products'].map(check)),
  project().catch(() => Array(6).fill(null)),
]);
for (const [i, kind] of ['health', 'project'].entries()) {
  const row = checked({ at, kind, values: results[i] }, false);
  await save(row);
  console.log(at, kind, row.values, alerts(row));
  if (
    row.values.includes(null) ||
    (kind === 'health' && row.values.some((v) => v !== 200))
  )
    process.exitCode = 1;
}
