import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Marked } from 'marked';
import sanitize from 'sanitize-html';

export const root = path.resolve('..');
export const media: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
};
const nextra = 'docs-site/content';
const guides = [
  'README.md',
  'AGENTS.md',
  'BLOG_README.md',
  'SUPABASE_PRODUCTS_DOCUMENTATION.md',
  'scripts/README.md',
  'content/blog/README.md',
  'src/app/admin/upload-product/README.md',
  'src/app/lib/helpers/README.md',
  'src/app/styles/CSS-LICENSES.txt',
  'docs-site/README.md',
  'docs-site/CLAUDE.md',
  'docs-site/AGENTS.md',
];
const titles: Record<string, string> = {
  'README.md': 'Démarrage du projet',
  'AGENTS.md': 'Consignes du projet et connexion au HUB',
  'docs-site/AGENTS.md': 'Consignes Next.js de Nextra',
  'docs-site/CLAUDE.md': 'Configuration Claude de Nextra',
  'docs-site/README.md': 'Documentation Nextra historique',
  'content/blog/README.md': 'Rédaction des articles du blog',
  'src/app/lib/helpers/README.md': 'Utilitaires du catalogue',
  'docs-site/content/index.mdx': 'Guide de la documentation',
  'docs-site/content/getting-started.mdx': 'Démarrage local',
  'docs-site/content/features/index.mdx': 'Index des fonctionnalités',
  'docs-site/content/features/deploiement-configuration-externe.mdx':
    'Déploiement et configuration externe',
  'docs-site/content/features/securite-permissions.mdx':
    'Sécurité et permissions',
  'docs-site/content/business/monetisation.mdx': 'Monétisation',
  'docs-site/content/operations/index.mdx': 'Index des opérations',
  'docs-site/content/future-hosting.mdx': 'Hébergement futur',
};
export function format(file: string) {
  return path.extname(file).slice(1).toLowerCase();
}
export function docUrl(file: string) {
  return '/?section=docs&doc=' + encodeURIComponent(file);
}
export function assetUrl(file: string) {
  return '/attachment?file=' + encodeURIComponent(file);
}
function group(file: string) {
  if (file.startsWith('docs/imports/')) return 'Études et médias';
  if (file.endsWith('.sql')) return 'SQL';
  if (file.includes('/business/')) return 'Business';
  if (file.includes('/features/')) return 'Fonctionnalités';
  if (
    file.startsWith('reports/') ||
    file.includes('/operations/') ||
    file.startsWith('scripts/')
  )
    return 'Opérations';
  if (
    file.includes('/agents/') ||
    /\/(CLAUDE|AGENTS)\.md$/.test(file) ||
    file === 'AGENTS.md'
  )
    return 'Agents';
  if (
    file.includes('blog') ||
    file.startsWith('BLOG') ||
    file.startsWith('docs/')
  )
    return 'Communication';
  return 'Projet';
}
export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
async function inventory(folder: string): Promise<string[]> {
  const entries = await readdir(path.join(root, folder), {
    withFileTypes: true,
  });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const file = folder + '/' + entry.name;
    if (entry.isDirectory()) files.push(...(await inventory(file)));
    else if (
      entry.isFile() &&
      (/\.(mdx?|sql|yaml|csv|txt)$/i.test(file) ||
        (file.startsWith('reports/') && file.endsWith('.json')) ||
        (file.startsWith('docs/imports/') && media[format(file)]))
    )
      files.push(file);
  }
  return files;
}
export async function attachments() {
  return (await inventory('docs/imports')).filter(
    (file) => media[format(file)]
  );
}
export async function loadLibrary() {
  const files = [
    ...guides,
    ...(await Promise.all([nextra, 'docs', 'reports'].map(inventory))).flat(),
  ];
  return (
    await Promise.all(
      files.map(async (file) => {
        const kind = format(file);
        const source = media[kind]
          ? ''
          : (await readFile(path.join(root, file), 'utf8')).replace(
              /\r\n/g,
              '\n'
            );
        const markdown = kind === 'md' || kind === 'mdx';
        const body = markdown
          ? source.replace(/^---\n[\s\S]*?\n---\n/, '').trim()
          : source;
        const title =
          titles[file] ||
          (markdown &&
            (source.match(/^title: *(.+)$/m)?.[1] ||
              body.match(/^# +(.+)$/m)?.[1])) ||
          path.basename(file);
        return {
          title,
          file,
          kind,
          group: group(file),
          href: docUrl(file),
          body,
          markdown,
        };
      })
    )
  ).sort((a, b) => a.title.localeCompare(b.title, 'fr'));
}
type Source = Awaited<ReturnType<typeof loadLibrary>>[number];
function destination(href: string, file: string, files: Set<string>) {
  if (href.startsWith('#')) return href;
  if (href.startsWith('/user/')) return 'https://circular.moda' + href;
  if (href.startsWith('http://127.0.0.1:3001/'))
    return href.slice('http://127.0.0.1:3001'.length);
  if (/^https?:\/\/localhost:3002(?:\/|$)/.test(href))
    href = href.replace(/^https?:\/\/localhost:3002\/?/, '/');
  if (/^(https?:|mailto:)/i.test(href)) return href;
  if (!href || href.startsWith('//') || href.includes(':')) return '';
  const [raw, hash] = href.split('#');
  const base = path.posix
    .normalize(
      raw.startsWith('/')
        ? nextra + raw
        : path.posix.join(path.posix.dirname(file), raw)
    )
    .replace(/\/$/, '');
  const match = [
    base,
    base + '.mdx',
    base + '/index.mdx',
    base + '/README.md',
  ].find((f) => files.has(f));
  if (match) return docUrl(match) + (hash ? '#' + hash : '');
  if (
    base.startsWith('..') ||
    (base.startsWith('.env') && base !== '.env.local.example')
  )
    return '';
  return (
    'https://github.com/ErwanEL/circular.moda/' +
    (path.extname(base) ? 'blob' : 'tree') +
    '/dev/' +
    base.split('/').map(encodeURIComponent).join('/')
  );
}

export function renderDocument(doc: Source, all: Source[]) {
  const toc: { id: string; label: string }[] = [];
  if (!doc.markdown) return { toc, html: '' };
  const files = new Set(all.map((d) => d.file));
  const parser = new Marked({ gfm: true });
  const raw = parser.parse(doc.body.replace(/^# [^\n]+(\n|$)/, ''), {
    async: false,
  });
  const ids = new Set<string>();
  const html = sanitize(raw, {
    allowedTags: [...sanitize.defaults.allowedTags, 'details', 'summary'],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      h2: ['id'],
      h3: ['id'],
      code: ['class'],
      details: ['open'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    transformTags: {
      a: (_, attrs) => {
        const href = destination(attrs.href || '', doc.file, files);
        return {
          tagName: href ? 'a' : 'span',
          attribs: {
            href,
            ...(/^https?:/.test(href)
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {}),
          },
        };
      },
    },
  })
    .replace(/<(h[23])>([\s\S]*?)<\/\1>/g, (_, tag, text) => {
      const label = text
        .replace(/<[^>]*>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&#39;/g, "'");
      const base =
        fold(label)
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-') || 'section';
      let id = base;
      let i = 1;
      while (ids.has(id)) id = base + '-' + i++;
      ids.add(id);
      if (tag === 'h2') toc.push({ label, id });
      return '<' + tag + ' id="' + id + '">' + text + '</' + tag + '>';
    })
    .replaceAll('<table>', '<div class="ui-prose-table"><table>')
    .replaceAll('</table>', '</table></div>');
  return { toc, html };
}
