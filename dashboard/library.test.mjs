import assert from 'node:assert/strict';
import test from 'node:test';
import {
  attachments,
  docUrl,
  loadLibrary,
  renderDocument,
} from './app/library.ts';

const docs = await loadLibrary();
const files = new Set(docs.map((d) => d.file));
test('La bibliothèque comprend les pages, guides, rapports et annexes', async () => {
  assert.equal(files.size, docs.length);
  for (const file of [
    'docs-site/content/index.mdx',
    'docs/business/README.md',
    'docs/sql/product-interest-requests.sql',
    'SUPABASE_PRODUCTS_DOCUMENTATION.md',
    'docs/imports/dl-circular-moda/modacircular.pdf',
    'reports/supabase-orphan-images-2026-08-27.txt',
  ])
    assert.ok(files.has(file), file);
  const assets = await attachments();
  assert.ok(assets.length > 0);
  assert.ok(
    assets.every(
      (file) => files.has(file) && /\.(png|webp|gif|jpe?g|pdf)$/i.test(file)
    )
  );
  assert.ok(docs.every((d) => !d.file.includes('.env')));
});
test('Les renvois internes et les sections dépliables restent utilisables', () => {
  let count = 0;
  for (const doc of docs.filter((d) => d.markdown)) {
    const { html } = renderDocument(doc, docs);
    assert.equal(
      html.match(/<details>/g)?.length,
      doc.body.match(/<details>/g)?.length,
      doc.file
    );
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      assert.ok(!href.includes('localhost:3002'), href);
      if (href.startsWith('#'))
        assert.ok(html.includes('id="' + href.slice(1) + '"'), doc.file + href);
      if (!href.startsWith('/?')) continue;
      const path = new URL(
        href.replaceAll('&amp;', '&'),
        'http://localhost'
      ).searchParams.get('doc');
      if (path) {
        assert.ok(files.has(path), doc.file + ': ' + path);
        count++;
      }
    }
  }
  assert.ok(count > 30);
});
test('Le lecteur filtre le HTML et résout les références Nextra et Markdown', () => {
  const doc = {
    ...docs[0],
    file: 'docs-site/content/business/index.mdx',
    markdown: true,
    body: '[Site](/features)\n\n[Note](./monetisation)\n\n<script>alert(1)</script>\n\n<img src=x onerror="bad()">\n\n[x](javascript:alert(1))',
  };
  const { html } = renderDocument(doc, docs);
  assert.doesNotMatch(html, /script|onerror|javascript:/i);
  for (const path of ['features/index', 'business/monetisation'])
    assert.ok(
      html
        .replaceAll('&amp;', '&')
        .includes(docUrl('docs-site/content/' + path + '.mdx'))
    );
});
