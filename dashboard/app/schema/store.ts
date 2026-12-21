import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { parse } from 'dotenv';

const ref = 'mygfywownbtwjjosadvd';
const directory = path.resolve('.local');
const snapshot = path.join(directory, 'schema-public.json');

// Fixed query against system catalogs only. No rows, defaults, comments or policy expressions.
const query = `
select c.relname as name, c.relrowsecurity as rls,
 (select json_agg(json_build_object(
   'name', a.attname, 'type', pg_catalog.format_type(a.atttypid,a.atttypmod),
   'nullable', not a.attnotnull,
   'primary', exists (select 1 from pg_catalog.pg_constraint k
     where k.conrelid=c.oid and k.contype='p' and a.attnum=any(k.conkey))
 ) order by a.attnum)
 from pg_catalog.pg_attribute a where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped) as columns,
 coalesce((select json_agg(json_build_object(
   'column',src.attname, 'schema',ns.nspname,'table',dest.relname,'target',tgt.attname
 ) order by k.conname, pos.i)
 from pg_catalog.pg_constraint k
 join pg_catalog.pg_class dest on dest.oid=k.confrelid
 join pg_catalog.pg_namespace ns on ns.oid=dest.relnamespace
 cross join lateral pg_catalog.generate_subscripts(k.conkey,1) as pos(i)
 join pg_catalog.pg_attribute src on src.attrelid=k.conrelid and src.attnum=k.conkey[pos.i]
 join pg_catalog.pg_attribute tgt on tgt.attrelid=k.confrelid and tgt.attnum=k.confkey[pos.i]
 where k.conrelid=c.oid and k.contype='f'), '[]'::json) as links
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind in ('r','p')
order by c.relname`;

export type Column = {
  name: string;
  type: string;
  nullable: boolean;
  primary: boolean;
};
export type Relation = {
  column: string;
  schema: string;
  table: string;
  target: string;
};
export type Table = {
  name: string;
  rls: boolean;
  columns: Column[];
  links: Relation[];
};
export type Snapshot = { checkedAt: string; tables: Table[] };

function string(value: unknown) {
  if (typeof value !== 'string' || !value) throw Error('Invalid metadata');
  return value;
}
function bool(value: unknown) {
  if (typeof value !== 'boolean') throw Error('Invalid metadata');
  return value;
}
export function tablesFrom(rows: unknown): Table[] {
  if (!Array.isArray(rows) || !rows.length) throw Error('No schema');
  return rows.map((row) => ({
    name: string(row.name),
    rls: bool(row.rls),
    columns: row.columns.map((c: Column) => ({
      name: string(c.name),
      type: string(c.type),
      nullable: bool(c.nullable),
      primary: bool(c.primary),
    })),
    links: row.links.map((l: Relation) => ({
      column: string(l.column),
      schema: string(l.schema),
      table: string(l.table),
      target: string(l.target),
    })),
  }));
}
export async function readSchema(): Promise<Snapshot | null> {
  try {
    const data = JSON.parse(await readFile(snapshot, 'utf8'));
    return {
      checkedAt: new Date(data.checkedAt).toISOString(),
      tables: tablesFrom(data.tables),
    };
  } catch {
    return null;
  }
}
export async function refreshSchema(): Promise<Snapshot> {
  const env = parse(await readFile(path.resolve('../.env.local'), 'utf8'));
  if (
    !env.SUPABASE_ACCESS_TOKEN ||
    new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin !==
      'https://' + ref + '.supabase.co'
  )
    throw Error('Configuration');
  const res = await fetch(
    'https://api.supabase.com/v1/projects/' + ref + '/database/query/read-only',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.SUPABASE_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(20000),
      redirect: 'error',
      cache: 'no-store',
    }
  );
  if (!res.ok) throw Error('Supabase HTTP ' + res.status);
  const data = {
    checkedAt: new Date().toISOString(),
    tables: tablesFrom(await res.json()),
  };
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const tmp = snapshot + '.' + randomUUID();
  await writeFile(tmp, JSON.stringify(data), { mode: 0o600 });
  await rename(tmp, snapshot);
  return data;
}
