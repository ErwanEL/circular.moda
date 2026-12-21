import { useState } from 'react';
import { Badge, Card, Input, Tabs } from '@personal-hub/ui';
import { FiArrowUpRight } from 'react-icons/fi';
import type { ConsoleSnapshot, Report } from './brevo/store';

const external = { target: '_blank', rel: 'noopener noreferrer' };
const base = 'https://app.brevo.com';
export default function BrevoInventory({
  snapshot,
  report,
}: {
  snapshot: ConsoleSnapshot | null;
  report: Report | null;
}) {
  const [tab, setTab] = useState('lists');
  const [query, setQuery] = useState('');
  const api = report?.brevo.details;
  const lists = api?.lists?.data ?? snapshot?.lists ?? [];
  const templates = api?.templates?.data ?? snapshot?.templates ?? [];
  const active = templates.filter((t) => t.active).length;
  if (!snapshot && !api) return null;
  const current =
    tab === 'lists'
      ? api?.lists?.data
      : tab === 'templates'
        ? api?.templates?.data
        : null;
  const day = snapshot
    ? new Intl.DateTimeFormat('fr-FR', {
        dateStyle: 'long',
        timeZone: 'UTC',
      }).format(new Date(snapshot.date))
    : '';
  const source = current
    ? 'API Brevo · ' + report?.checkedAt.slice(0, 10)
    : snapshot
      ? 'Relevé Brevo du ' + day
      : 'Lecture indisponible';
  const matches = templates.filter((t) =>
    [t.name, t.subject, '#' + t.id]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );
  return (
    <>
      {snapshot && (
        <>
          <div className="line">
            <h2>Audience du compte</h2>
            <small>Relevé Brevo du {day}</small>
          </div>
          <div className="schema-counts">
            {[
              [snapshot.contacts, 'Contacts au total'],
              [snapshot.newContacts, 'Nouveaux · 30 j'],
              [snapshot.sent7, 'E-mails envoyés · 7 j'],
              [snapshot.deliveryRate + ' %', 'Livraison · 7 j'],
            ].map(([value, label]) => (
              <Card key={label}>
                <small>{label}</small>
                <strong>{value}</strong>
              </Card>
            ))}
          </div>
        </>
      )}
      <Tabs
        label="Inventaire Brevo"
        value={tab}
        onValueChange={setTab}
        variant="line"
        items={[
          { value: 'lists', label: 'Listes (' + lists.length + ')' },
          { value: 'templates', label: 'Modèles (' + templates.length + ')' },
          ...(snapshot
            ? [
                {
                  value: 'campaigns',
                  label: 'Campagnes (' + snapshot.campaigns.length + ')',
                },
              ]
            : []),
        ]}
      >
        <Card className="note mail-inventory">
          <div className="line">
            <small>{source}</small>
            <a
              href={
                base +
                ({
                  lists: '/contact/list-listing',
                  templates: '/templates/listing',
                  campaigns: '/campaigns/listing',
                }[tab] ?? '/')
              }
              {...external}
            >
              Voir dans Brevo <FiArrowUpRight />
            </a>
          </div>
          {tab === 'lists' && (
            <>
              {lists.map((l) => (
                <div className="mail-row" key={l.id}>
                  <a
                    {...external}
                    href={base + '/contact/list-listing/id/' + l.id}
                  >
                    <small>#{l.id}</small> {l.name} <FiArrowUpRight />
                  </a>
                  <strong>
                    {l.total} {l.total === 1 ? 'contact' : 'contacts'}
                  </strong>
                </div>
              ))}
              <p>
                Un contact peut appartenir à plusieurs listes. La liste Brevo du
                catalogue et les abonnements actifs dans Supabase peuvent avoir
                des effectifs différents.
              </p>
            </>
          )}
          {tab === 'templates' && (
            <>
              <div className="line template-filter">
                <h3>
                  {active} actifs · {templates.length - active} inactifs
                </h3>
                <Input
                  type="search"
                  aria-label="Rechercher un modèle"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Nom, objet ou numéro…"
                />
              </div>
              {!matches.length && <p>Aucun modèle trouvé.</p>}
              {matches.map((t) => (
                <div className="mail-row" key={t.id}>
                  <div>
                    <a
                      href={base + '/templates/email/edit/' + t.id}
                      {...external}
                    >
                      <small>#{t.id}</small> {t.name} <FiArrowUpRight />
                    </a>
                    {t.subject && (
                      <details>
                        <summary>Objet et aperçu</summary>
                        <strong>{t.subject}</strong>
                        {t.intro && <p>{t.intro}</p>}
                      </details>
                    )}
                  </div>
                  <Badge tone={t.active ? 'success' : 'neutral'}>
                    {t.active ? 'Actif' : 'Inactif'}
                  </Badge>
                </div>
              ))}
            </>
          )}
          {tab === 'campaigns' &&
            snapshot?.campaigns.map((c) => (
              <section className="campaign" key={c.id}>
                <div className="line">
                  <h3>
                    #{c.id} · {c.name}
                  </h3>
                  <Badge
                    tone={
                      c.status === 'Envoyée'
                        ? 'success'
                        : c.status === 'Suspendue'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {c.status}
                  </Badge>
                </div>
                {c.recipients != null && (
                  <div className="samples">
                    <span>{c.recipients} destinataires</span>
                    <span>
                      {c.opens} ouvertures ({c.openRate})
                    </span>
                    <span>
                      {c.clicks} clics ({c.clickRate})
                    </span>
                    <span>
                      {c.unsubscribed} désinscriptions ({c.unsubRate})
                    </span>
                  </div>
                )}
              </section>
            ))}
        </Card>
      </Tabs>
    </>
  );
}
