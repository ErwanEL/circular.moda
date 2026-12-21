// Isolated synthetic data. No credentials, production data or external server.
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  await db.exec(`
    create table products (id bigint primary key, owner bigint, created_at timestamptz, name text);
    insert into products select n, n % 128, now() - n * interval '1 minute', 'demo' from generate_series(1,980) n;
    analyze products;
  `);
  const queries = [
    'select count(*) from products where owner=1',
    'select id,name from products where owner=1 order by created_at desc,id desc limit 7',
    'select id,name from products where owner=1 order by created_at desc,id desc',
  ];
  for (const indexed of [false, true]) {
    if (indexed)
      await db.exec(
        'create index on products(owner, created_at desc, id desc); analyze products;'
      );
    for (const sql of queries) {
      const result = await db.query(
        'explain (analyze, buffers, timing off) ' + sql
      );
      console.log(indexed ? 'With index' : 'Baseline', sql);
      console.log(result.rows.map((row) => row['QUERY PLAN']).join('\n'));
    }
  }
} finally {
  await db.close();
}
