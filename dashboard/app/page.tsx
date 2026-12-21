import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import {
  getRequestHost,
  isLocalAdminRequest,
} from '../../src/app/lib/local-admin-access';
import { readBrevo, readConsole } from './brevo/store';
import { readSchema } from './schema/store';
import { history } from './capacity/files';
import { checked } from './capacity/model';
import Dashboard from './Dashboard';
import { loadLibrary, renderDocument, fold, media, assetUrl } from './library';

type Params = Record<string, string | string[] | undefined>;
function value(v: Params[string]) {
  return typeof v === 'string' ? v : '';
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  if (!isLocalAdminRequest(getRequestHost(await headers()))) notFound();
  const params = await searchParams;
  const all = await loadLibrary();
  const section = value(params.section);
  const q = value(params.q).slice(0, 150).trim();
  const words = fold(q).split(/\s+/);
  const docs = all.map(({ title, href, group, file, body, kind }) => {
    const haystack = q ? fold([title, group, file, body].join(' ')) : '';
    return {
      title,
      href,
      group,
      file,
      kind,
      match: !q || words.every((word) => haystack.includes(word)),
    };
  });
  const selected = section === 'docs' && value(params.doc);
  const doc = selected ? all.find((item) => item.file === selected) : undefined;
  if (selected && !doc) notFound();
  const reader = doc
    ? {
        ...renderDocument(doc, all),
        title: doc.title,
        file: doc.file,
        group: doc.group,
        kind: doc.kind,
        asset: media[doc.kind] ? assetUrl(doc.file) : '',
        text: doc.markdown ? '' : doc.body,
      }
    : undefined;
  return (
    <Dashboard
      measures={
        section === 'capacity'
          ? (await history()).map((row) => checked(row, false))
          : []
      }
      consoleData={section === 'brevo' ? await readConsole() : null}
      brevo={section === 'brevo' ? await readBrevo() : null}
      schema={section === 'schema' ? await readSchema() : null}
      docs={docs}
      section={section}
      group={value(params.group)}
      q={q}
      reader={reader}
    />
  );
}
