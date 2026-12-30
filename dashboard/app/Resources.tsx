import { useState } from 'react';
import { Badge, Button, Card, Input } from '@personal-hub/ui';
import {
  FiArrowUpRight,
  FiExternalLink,
  FiGlobe,
  FiGithub,
  FiMail,
  FiInstagram,
  FiActivity,
  FiCpu,
  FiSearch,
  FiFacebook,
} from 'react-icons/fi';
import { SiSupabase, SiVercel } from 'react-icons/si';

const supabase = 'https://supabase.com/dashboard/project/mygfywownbtwjjosadvd';
const vercel = 'https://vercel.com/circular-modas-projects/circular.moda';
const github = 'https://github.com/ErwanEL/circular.moda';
export const resources = [
  {
    title: 'Supabase',
    icon: SiSupabase,
    href: supabase,
    group: 'Infrastructure',
    description: 'Base de données, comptes et photos',
    links: [
      ['Tables', '/editor'],
      ['SQL', '/sql/new'],
      ['Utilisateurs', '/auth/users'],
      ['Stockage', '/storage/buckets'],
    ],
  },
  {
    title: 'Vercel',
    icon: SiVercel,
    href: vercel,
    group: 'Infrastructure',
    description: 'Hébergement de circular.moda',
    links: [
      ['Déploiements', '/deployments'],
      ['Logs', '/logs'],
      ['Réglages', '/settings'],
    ],
  },
  {
    title: 'GitHub',
    icon: FiGithub,
    href: github,
    group: 'Infrastructure',
    description: 'ErwanEL / circular.moda',
    links: [
      ['Branche dev', '/tree/dev'],
      ['Pull requests', '/pulls'],
      ['Issues', '/issues'],
    ],
  },
  {
    title: 'Circular.moda',
    icon: FiGlobe,
    href: 'https://circular.moda',
    group: 'Site et acquisition',
    description: 'Site en production',
    links: [
      ['Catalogue', '/products'],
      ['Blog', '/blog'],
      ['Sitemap', '/sitemap.xml'],
    ],
  },
  {
    title: 'Instagram',
    icon: FiInstagram,
    href: 'https://www.instagram.com/circular_punto_moda/',
    group: 'Site et acquisition',
    description: '@circular_punto_moda',
  },
  {
    title: 'Brevo',
    icon: FiMail,
    href: 'https://app.brevo.com',
    links: [
      ['Listes', '/contact/list-listing'],
      ['Modèles', '/templates/listing'],
      ['Campagnes', '/campaigns/listing'],
      ['Clés API', '/settings/keys/api'],
      ['SMTP', '/settings/keys/smtp'],
      ['Adresses IP', '/security/authorised_ips'],
    ],
    group: 'Site et acquisition',
    description: 'Contacts et newsletter catalogue',
  },
  {
    title: 'Marketing et collaborations',
    icon: FiMail,
    href: 'mailto:hola@circular.moda?subject=Marketing%20y%20colaboraciones%20-%20Circular%20Moda',
    group: 'Site et acquisition',
    description: 'Contact direct : hola@circular.moda',
  },
  {
    title: 'Meta Business Suite',
    icon: FiFacebook,
    href: 'https://business.facebook.com/',
    group: 'Site et acquisition',
    description: 'Facebook, Instagram et campagnes',
  },
  {
    title: 'Google Analytics',
    icon: FiActivity,
    href: 'https://analytics.google.com/',
    group: 'Mesure et services',
    description: 'Audience et parcours de vente',
  },
  {
    title: 'Search Console',
    icon: FiSearch,
    href: 'https://search.google.com/search-console?resource_id=sc-domain%3Acircular.moda',
    group: 'Mesure et services',
    description: 'Indexation du domaine circular.moda',
  },
  {
    title: 'OpenAI',
    icon: FiCpu,
    href: 'https://platform.openai.com/usage',
    group: 'Mesure et services',
    description: 'Consommation de l’analyse produit',
  },
  {
    title: 'Meta for Developers',
    icon: FiFacebook,
    href: 'https://developers.facebook.com/apps/',
    group: 'Mesure et services',
    description: 'Applications Instagram et WhatsApp',
  },
];
export const resourceEntries = resources.flatMap((r) => [
  { title: r.title, href: r.href, group: r.group },
  ...(r.links || []).map(([name, path]) => ({
    title: r.title + ' · ' + name,
    href: r.href + path,
    group: r.group,
  })),
]);
const external = { target: '_blank', rel: 'noopener noreferrer' };
export default function Resources() {
  const [query, setQuery] = useState('');
  const [blocked, setBlocked] = useState<typeof resources>([]);
  const entries = resources.filter((r) =>
    [r.title, r.group, r.description, r.links?.flat().join(' ')]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );
  function openWorkspace() {
    const missed: typeof resources = [];
    for (const r of resources.slice(0, 3)) {
      const tab = window.open('about:blank', '_blank');
      if (tab) {
        tab.opener = null;
        tab.location.replace(r.href);
      } else missed.push(r);
    }
    setBlocked(missed);
  }
  return (
    <>
      <div className="workspace">
        <Input
          type="search"
          aria-label="Filtrer les services"
          placeholder="Rechercher un service…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button onClick={openWorkspace}>
          <FiExternalLink /> Ouvrir Supabase, Vercel et GitHub
        </Button>
      </div>
      {blocked.length > 0 && (
        <Card role="status" className="note">
          <h3>Chrome a bloqué certains onglets</h3>
          <p>Ouvrez les services restants directement ici.</p>
          <div className="samples">
            {blocked.map((r) => (
              <a
                key={r.href}
                className="ui-button ui-button-outline"
                href={r.href}
                {...external}
              >
                {r.title}
                <FiArrowUpRight />
              </a>
            ))}
          </div>
        </Card>
      )}
      {!entries.length && <p>Aucun service trouvé.</p>}
      {Array.from(new Set(entries.map((r) => r.group))).map((g) => (
        <section className="resource-group" key={g}>
          <h2>{g}</h2>
          <div className="tools">
            {entries
              .filter((r) => r.group === g)
              .map((r) => (
                <Card className="resource" key={r.title}>
                  <h3>
                    <a href={r.href} {...external}>
                      <r.icon />
                      {r.title}
                      <FiArrowUpRight />
                    </a>
                  </h3>
                  <p>{r.description}</p>
                  {r.links && (
                    <div className="samples">
                      {r.links.map(([label, path]) => (
                        <a key={label} href={r.href + path} {...external}>
                          <Badge>{label}</Badge>
                        </a>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
          </div>
        </section>
      ))}
    </>
  );
}
