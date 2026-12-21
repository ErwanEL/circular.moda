import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Input,
  Prose,
  Select,
} from '@personal-hub/ui';
import {
  FiArrowLeft,
  FiArrowUpRight,
  FiSearch,
  FiChevronRight,
  FiX,
} from 'react-icons/fi';

export type Entry = {
  file: string;
  title: string;
  href: string;
  group: string;
  kind: string;
  match: boolean;
};
export type Reader = Pick<Entry, 'file' | 'title' | 'group' | 'kind'> & {
  toc: { label: string; id: string }[];
  asset: string;
  html: string;
  text: string;
};
type Props = { docs: Entry[]; group?: string; q: string; reader?: Reader };
const base = '/?section=docs';
export default function Documentation({ docs, group, q, reader }: Props) {
  const router = useRouter();
  const groups = Array.from(new Set(docs.map((e) => e.group))).sort();
  const current = groups.find((g) => g === group) || '';
  const suffix =
    (current ? '&group=' + encodeURIComponent(current) : '') +
    (q ? '&q=' + encodeURIComponent(q) : '');
  const rows = docs.filter((d) => d.match && (!current || d.group === current));
  if (reader) {
    const neighbors = docs.filter(
      (d) => d.group === reader.group && d.file !== reader.file
    );
    const hasDetails = reader.html.includes('<details');
    return (
      <>
        <div className="line breadcrumbs">
          <Link href={base + suffix}>
            <FiArrowLeft /> Documentation
          </Link>
          <Link href={base + '&group=' + encodeURIComponent(reader.group)}>
            {reader.group}
          </Link>
        </div>
        <div className="reading" key={reader.file}>
          <Card className="article">
            <div className="fileline">
              <Badge>{reader.kind.toUpperCase()}</Badge>
              <small>{reader.file}</small>
            </div>
            <h1>{reader.title}</h1>
            {hasDetails && (
              <div className="samples">
                {[true, false].map((open) => (
                  <Button
                    variant="outline"
                    size="sm"
                    key={String(open)}
                    onClick={(e) =>
                      e.currentTarget
                        .closest('.article')
                        ?.querySelectorAll('details')
                        .forEach((el) => (el.open = open))
                    }
                  >
                    {open ? 'Tout déplier' : 'Tout replier'}
                  </Button>
                ))}
              </div>
            )}
            {reader.asset ? (
              <>
                <a
                  className="doc"
                  href={reader.asset}
                  target="_blank"
                  rel="noreferrer"
                >
                  Ouvrir le fichier original <FiArrowUpRight />
                </a>
                {reader.kind === 'pdf' ? (
                  <iframe
                    className="pdf"
                    src={reader.asset}
                    title={reader.title}
                  />
                ) : (
                  <picture>
                    <img src={reader.asset} alt={reader.title} />
                  </picture>
                )}
              </>
            ) : reader.html ? (
              <Prose dangerouslySetInnerHTML={{ __html: reader.html }} />
            ) : (
              <Prose>
                <pre>{reader.text || 'Fichier vide'}</pre>
              </Prose>
            )}
          </Card>
          <aside className="contents">
            {reader.toc.length > 0 && (
              <nav aria-label="Sommaire">
                <h3>Sur cette page</h3>
                {reader.toc.map((t) => (
                  <a key={t.id} href={'#' + t.id}>
                    {t.label}
                  </a>
                ))}
              </nav>
            )}
            <nav aria-label="Autres documents">
              <h3>{reader.group}</h3>
              {neighbors.map((d) => (
                <Link prefetch={false} key={d.file} href={d.href}>
                  {d.title}
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      </>
    );
  }
  return (
    <Card>
      <form className="filters" action="/" key={'filters' + suffix}>
        <input type="hidden" name="section" value="docs" />
        <Input
          name="q"
          type="search"
          aria-label="Rechercher dans les documents"
          placeholder="Titre, texte ou fichier…"
          defaultValue={q}
          maxLength={150}
        />
        <Select
          name="group"
          aria-label="Rubrique"
          defaultValue={current}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        >
          <option value="">Toutes les rubriques</option>
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </Select>
        <Button type="submit">
          <FiSearch /> Rechercher
        </Button>
        {suffix && (
          <Button
            type="button"
            variant="outline"
            aria-label="Effacer les filtres"
            onClick={() => router.push(base)}
          >
            <FiX />
          </Button>
        )}
      </form>
      <DataTable
        key={'documents' + suffix}
        caption="Documents du projet"
        rows={rows}
        rowKey={(e) => e.href}
        pageSize={15}
        columns={[
          {
            id: 'title',
            header: 'Document',
            cell: (e) => (
              <Link prefetch={false} className="doc" href={e.href + suffix}>
                {e.title} <FiChevronRight />
              </Link>
            ),
            compare: (a, b) => a.title.localeCompare(b.title, 'fr'),
          },
          {
            id: 'group',
            header: 'Rubrique',
            cell: (e) => <Badge>{e.group}</Badge>,
            compare: (a, b) => a.group.localeCompare(b.group, 'fr'),
          },
          {
            id: 'type',
            header: 'Format',
            cell: (e) => <small>{e.kind.toUpperCase()}</small>,
            compare: (a, b) => a.kind.localeCompare(b.kind),
          },
        ]}
      />
    </Card>
  );
}
