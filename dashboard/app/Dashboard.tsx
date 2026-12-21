'use client';

import type { RecordData } from './capacity/model';
import Capacity from './Capacity';
import Brevo from './Brevo';
import type { Report, ConsoleSnapshot } from './brevo/store';
import SchemaExplorer from './SchemaExplorer';
import type { Snapshot } from './schema/store';
import DesignSystem from './DesignSystem';
import { createPortal } from 'react-dom';
import Resources, { resources, resourceEntries } from './Resources';
import Documentation, { type Entry, type Reader } from './Documentation';
import Link from 'next/link';
import { useSyncExternalStore, useEffect, useRef, useState } from 'react';
import {
  Badge,
  DashboardFrame,
  Card,
  Button,
  Input,
  Dialog,
} from '@personal-hub/ui';
import {
  FiActivity,
  FiGrid,
  FiMail,
  FiDatabase,
  FiLink,
  FiBookOpen,
  FiArrowUpRight,
  FiArrowRight,
  FiGlobe,
  FiSearch,
  FiUsers,
  FiPackage,
  FiMessageCircle,
  FiShoppingBag,
  FiFileText,
  FiMonitor,
  FiMoon,
  FiSun,
  FiSettings,
  FiLock,
  FiInstagram,
  FiHome,
  FiTool,
} from 'react-icons/fi';

const sections = [
  { id: 'home', label: 'Vue d’ensemble', icon: FiGrid },
  { id: 'admin', label: 'Back-office', icon: FiTool },
  { id: 'site', label: 'Site et contenus', icon: FiGlobe },
  { id: 'docs', label: 'Documentation', icon: FiBookOpen },
  { id: 'capacity', label: 'Capacité', icon: FiActivity },
  { id: 'schema', label: 'Supabase', icon: FiDatabase },
  { id: 'brevo', label: 'Brevo', icon: FiMail },
  { id: 'links', label: 'Liens utiles', icon: FiLink },
  { id: 'settings', label: 'Paramètres', icon: FiSettings },
];
const site = 'http://localhost:3000';
const tools = [
  {
    title: 'Ajouter un produit',
    icon: FiPackage,
    path: '/admin/upload-product',
    text: 'Importer les photos et générer une fiche produit avec l’IA.',
    section: 'admin',
  },
  {
    title: 'Mises en relation',
    icon: FiMessageCircle,
    path: '/admin/introductions',
    text: 'Suivre les demandes et préparer les échanges WhatsApp.',
    section: 'admin',
  },
  {
    title: 'Espace vendeur',
    icon: FiUsers,
    path: '/me',
    text: 'Gérer le profil, la vitrine et les articles du compte connecté.',
    section: 'site',
  },
  {
    title: 'Catalogue',
    icon: FiShoppingBag,
    path: '/products',
    text: 'Parcourir les articles et tester les filtres de la boutique.',
    section: 'site',
  },
  {
    title: 'Accueil',
    icon: FiHome,
    path: '/',
    text: 'Consulter la page d’accueil et les sélections du moment.',
    section: 'site',
  },
  {
    title: 'Blog',
    icon: FiFileText,
    path: '/blog',
    text: 'Retrouver les articles publiés sur la mode circulaire.',
    section: 'site',
  },
  {
    title: 'Instagram',
    icon: FiInstagram,
    path: '/instagram',
    text: 'Ouvrir la page destinée aux visiteurs Instagram.',
    section: 'site',
  },
  {
    title: 'Mode d’emploi',
    icon: FiBookOpen,
    path: '/como-funciona',
    text: 'Relire le parcours présenté aux acheteurs et aux vendeurs.',
    section: 'site',
  },
].map((item) => ({
  ...item,
  href: site + item.path,
  group: item.section === 'admin' ? 'Back-office' : 'Site et contenus',
}));
const themes = [
  { id: 'system', label: 'Système', icon: FiMonitor },
  { id: 'light', label: 'Clair', icon: FiSun },
  { id: 'dark', label: 'Sombre', icon: FiMoon },
];
const external = { target: '_blank', rel: 'noreferrer' };
const route = (id: string) => (id === 'home' ? '/' : '/?section=' + id);
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

function listenTheme(update: () => void) {
  window.addEventListener('storage', update);
  window.addEventListener('moda-theme', update);
  return () => {
    window.removeEventListener('storage', update);
    window.removeEventListener('moda-theme', update);
  };
}
function readTheme() {
  try {
    return localStorage.getItem('moda-theme') || 'system';
  } catch {
    return document.documentElement.dataset.theme || 'system';
  }
}
function choose(value: string) {
  try {
    localStorage.setItem('moda-theme', value);
  } catch {
    document.documentElement.setAttribute('data-theme', value);
  }
  window.dispatchEvent(new Event('moda-theme'));
}

function Search({ docs }: { docs: Entry[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuery('');
        setOpen(true);
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);
  const entries = [
    ...sections.map((s) => ({
      title: s.label,
      group: 'Navigation',
      href: route(s.id),
    })),
    ...tools,
    ...resourceEntries,
    ...docs,
  ];
  const results = entries.filter((e) =>
    normalize(e.title + ' ' + e.group).includes(normalize(query.trim()))
  );
  return (
    <>
      <button
        className="search"
        aria-label="Rechercher"
        onClick={() => {
          setQuery('');
          setOpen(true);
        }}
      >
        <FiSearch />
        <span>Rechercher</span>
        <kbd>⌘ K</kbd>
      </button>
      {open &&
        createPortal(
          <Dialog title="Rechercher" open={open} onOpenChange={setOpen}>
            <Input
              ref={field}
              aria-label="Rechercher dans le projet"
              placeholder="Page, outil ou documentation…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="results">
              {results.map((e) =>
                e.href.startsWith('/') ? (
                  <Link
                    key={e.href}
                    href={e.href}
                    onClick={() => setOpen(false)}
                  >
                    {e.title}
                    <small>{e.group}</small>
                  </Link>
                ) : (
                  <a
                    key={e.href}
                    href={e.href}
                    {...external}
                    onClick={() => setOpen(false)}
                  >
                    {e.title}
                    <small>{e.group}</small>
                  </a>
                )
              )}
              {!results.length && <p>Aucun résultat pour cette recherche.</p>}
            </div>
          </Dialog>,
          document.body
        )}
    </>
  );
}

export default function Dashboard({
  docs,
  section,
  group,
  q,
  reader,
  schema,
  brevo,
  consoleData,
  measures,
}: {
  measures: RecordData[];
  consoleData: ConsoleSnapshot | null;
  brevo: Report | null;
  schema: Snapshot | null;
  docs: Entry[];
  section?: string;
  group?: string;
  q: string;
  reader?: Reader;
}) {
  const active = sections.find((s) => s.id === section) ?? sections[0];
  const id = active.id;
  const theme = useSyncExternalStore(listenTheme, readTheme, () => 'system');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  const picker = (
    <div className="themes" role="group" aria-label="Apparence">
      {themes.map((t) => (
        <Button
          size="icon"
          variant={theme === t.id ? 'outline' : 'ghost'}
          key={t.id}
          aria-pressed={theme === t.id}
          title={t.label}
          aria-label={t.label}
          onClick={() => choose(t.id)}
        >
          <t.icon />
        </Button>
      ))}
    </div>
  );
  const groups = Array.from(new Set(docs.map((e) => e.group)))
    .map((name) => ({
      name,
      count: docs.filter((e) => e.group === name).length,
    }))
    .sort((a, b) => b.count - a.count);
  const home = id === 'home';
  const visible = home
    ? tools.slice(0, 3)
    : tools.filter((t) => t.section === id);
  return (
    <DashboardFrame
      brand="Moda Circular"
      dashboard="modacircular"
      routeKey={reader?.file || id}
      storageKey="moda-sidebar"
      navigation={
        <nav aria-label="Navigation principale">
          {sections.map((s) => (
            <Link
              key={s.id}
              href={route(s.id)}
              aria-current={id === s.id ? 'page' : undefined}
            >
              <s.icon />
              {s.label}
            </Link>
          ))}
        </nav>
      }
      search={<Search docs={docs} />}
      footer={picker}
    >
      {!reader && (
        <header className="heading">
          <div>
            <div className="eyebrow">Circular.moda</div>
            <h1>{active.label}</h1>
          </div>
          {id === 'brevo' ? (
            <a
              className="ui-button ui-button-primary"
              href="https://app.brevo.com/"
              {...external}
            >
              Ouvrir Brevo <FiArrowUpRight />
            </a>
          ) : id === 'schema' ? (
            <a
              className="ui-button ui-button-primary"
              href={resources[0].href}
              {...external}
            >
              Ouvrir Supabase <FiArrowUpRight />
            </a>
          ) : id === 'docs' ? (
            <Badge>{docs.length} documents</Badge>
          ) : (
            <a
              className="ui-button ui-button-primary"
              href="https://circular.moda/"
              {...external}
            >
              Voir le site <FiArrowUpRight />
            </a>
          )}
        </header>
      )}
      {home && <h2>Accès rapide</h2>}
      {visible.length > 0 && (
        <div className="tools">
          {visible.map((t) => (
            <Card key={t.href} className="tool">
              <div className="line">
                <span className="tile">
                  <t.icon />
                </span>
                <FiArrowUpRight />
              </div>
              <h3>
                <a href={t.href} {...external}>
                  {t.title}
                </a>
              </h3>
              <p>{t.text}</p>
            </Card>
          ))}
        </div>
      )}
      {home && (
        <div className="columns">
          <Card>
            <div className="line">
              <h2>Documentation</h2>
              <Link className="more" href={route('docs')}>
                Tout voir <FiArrowRight />
              </Link>
            </div>
            <div className="count">
              <strong>{docs.length}</strong> documents
            </div>
            <div className="bar" aria-hidden>
              {groups.map((g, i) => (
                <span
                  key={g.name}
                  style={{
                    flex: g.count,
                    background: 'var(--chart-' + (i + 1) + ')',
                  }}
                />
              ))}
            </div>
            {groups.map((g, i) => (
              <Link
                className="row"
                key={g.name}
                href={route('docs') + '&group=' + encodeURIComponent(g.name)}
              >
                <i style={{ background: 'var(--chart-' + (i + 1) + ')' }} />
                {g.name}
                <small>{g.count}</small>
                <FiArrowRight />
              </Link>
            ))}
          </Card>
          <Card>
            <div className="line">
              <h2>Liens utiles</h2>
              <Link className="more" href={route('links')}>
                Tout voir <FiArrowRight />
              </Link>
            </div>
            {resources.slice(0, 7).map((t) => (
              <a
                key={t.href}
                className="row shortcut"
                href={t.href}
                {...external}
              >
                <t.icon />
                {t.title}
                <FiArrowUpRight />
              </a>
            ))}
          </Card>
        </div>
      )}
      {id === 'admin' && (
        <Card className="note">
          <h3>
            <FiLock /> Configuration WhatsApp
          </h3>
          <p>
            L’assistant de coexistence Meta nécessite un lien privé contenant
            une clé de configuration. Utilisez votre lien sécurisé pour y
            accéder.
          </p>
        </Card>
      )}
      {id === 'docs' && (
        <Documentation docs={docs} group={group} q={q} reader={reader} />
      )}
      {id === 'capacity' && <Capacity measures={measures} />}
      {id === 'schema' && <SchemaExplorer initial={schema} />}
      {id === 'brevo' && <Brevo initial={brevo} consoleData={consoleData} />}
      {id === 'links' && <Resources />}
      {id === 'settings' && (
        <>
          <Card>
            <h2>Apparence</h2>
            <p>Thème du dashboard sur cet appareil</p>
            {picker}
          </Card>
          <DesignSystem />
        </>
      )}
    </DashboardFrame>
  );
}
