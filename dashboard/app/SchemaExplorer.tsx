import { useState } from 'react';
import { Badge, Button, Card, DataTable, Input, Tabs } from '@personal-hub/ui';
import { FiArrowRight, FiDatabase, FiRefreshCw } from 'react-icons/fi';
import type { Snapshot } from './schema/store';

const labels: Record<string, string> = {
  products: 'Produits du catalogue',
  users: 'Profils et vendeurs',
  categories: 'Catégories',
  colors: 'Couleurs',
  genders: 'Genres',
  catalogue_delivery_cycles: 'Cycles d’envoi du catalogue',
  catalogue_subscriptions: 'Abonnements au catalogue',
  instagram_product_posts: 'Publications Instagram',
  monetization_interest_requests: 'Demandes liées aux offres payantes',
  product_interest_requests: 'Demandes de mise en relation',
  seller_usernames: 'Identifiants des vendeurs',
  whatsapp_message_logs: 'Journal des messages WhatsApp',
};
function timestamp(iso: string) {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
  }).format(new Date(iso));
}

export default function SchemaExplorer({
  initial,
}: {
  initial: Snapshot | null;
}) {
  const [schema, setSchema] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState('products');
  const [view, setView] = useState('tables');
  async function refresh() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch('/schema', {
        method: 'POST',
        headers: { 'X-Moda-Schema': 'refresh' },
      });
      if (!response.ok) throw Error();
      setSchema(await response.json());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  const tables = schema?.tables ?? [];
  const links = tables.flatMap((t) =>
    t.links.map((l) => ({ ...l, source: t.name }))
  );
  const term = filter.trim().toLowerCase();
  const matches = tables.filter((t) =>
    [t.name, labels[t.name], ...t.columns.map((c) => c.name)].some((v) =>
      v?.toLowerCase().includes(term)
    )
  );
  const active = matches.find((t) => t.name === selected) ?? matches[0];
  const inbound = links.filter(
    (l) => l.schema === 'public' && l.table === active?.name
  );
  function jump(name: string) {
    setSelected(name);
    setFilter('');
    setView('tables');
  }
  function target(name: string, column: string, namespace = 'public') {
    const label = name + '.' + column;
    if (namespace !== 'public' || !tables.some((t) => t.name === name))
      return (
        <code>
          {namespace}.{label}
        </code>
      );
    return (
      <button type="button" className="reference" onClick={() => jump(name)}>
        {label}
      </button>
    );
  }
  return (
    <div className="schema">
      <Card className="schema-summary">
        <div role="status">
          <strong>Schéma public</strong>
          <p>
            {schema
              ? 'Copie locale du ' + timestamp(schema.checkedAt) + ' (Manille)'
              : 'Aucune copie locale. Actualisez pour charger le schéma.'}
          </p>
          {failed && (
            <p role="alert">
              Lecture de Supabase impossible.{' '}
              {schema ? 'La dernière copie reste affichée. ' : ''}Vérifiez la
              connexion et l’accès API du projet.
            </p>
          )}
        </div>
        <Button
          loading={busy}
          disabled={busy}
          variant="outline"
          onClick={refresh}
        >
          <FiRefreshCw />
          Actualiser la structure
        </Button>
      </Card>
      {schema && (
        <>
          <div className="schema-counts">
            {[
              [tables.length, 'Tables'],
              [
                tables.reduce((sum, t) => sum + t.columns.length, 0),
                'Colonnes',
              ],
              [links.length, 'Relations'],
            ].map(([n, label]) => (
              <Card key={label}>
                <small>{label}</small>
                <strong>{n}</strong>
              </Card>
            ))}
          </div>
          <Tabs
            variant="line"
            value={view}
            onValueChange={setView}
            label="Structure Supabase"
            items={[
              { value: 'tables', label: 'Tables et colonnes' },
              { value: 'relations', label: 'Relations' },
            ]}
          >
            {view === 'tables' ? (
              <div className="schema-grid">
                <Card className="schema-list">
                  <Input
                    type="search"
                    aria-label="Filtrer les tables et colonnes"
                    placeholder="Table ou colonne…"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  />
                  <nav aria-label="Tables du schéma public">
                    {matches.map((t) => (
                      <button
                        key={t.name}
                        aria-pressed={active?.name === t.name}
                        onClick={() => setSelected(t.name)}
                      >
                        <span>{t.name}</span>
                        <small>{t.columns.length}</small>
                      </button>
                    ))}
                  </nav>
                  {!active && <p>Aucune table trouvée.</p>}
                </Card>
                {active && (
                  <Card className="schema-detail" key={active.name}>
                    <div className="line">
                      <h2>
                        <FiDatabase />
                        {active.name}
                      </h2>
                      <Badge tone={active.rls ? 'neutral' : 'warning'}>
                        {active.rls ? 'RLS activée' : 'RLS désactivée'}
                      </Badge>
                    </div>
                    <p>
                      {labels[active.name]} · {active.columns.length} colonnes
                    </p>
                    {inbound.length > 0 && (
                      <div className="inbound">
                        <small>Référencée par</small>
                        {inbound.map((l) => (
                          <span key={l.source + l.column + l.target}>
                            {target(l.source, l.column)}
                          </span>
                        ))}
                      </div>
                    )}
                    <DataTable
                      rows={active.columns}
                      rowKey={(c) => c.name}
                      caption="Définition des colonnes"
                      pageSize={50}
                      columns={[
                        {
                          id: 'name',
                          header: 'Colonne',
                          cell: (c) => (
                            <>
                              <code>{c.name}</code>{' '}
                              {c.primary && (
                                <Badge tone="info">Clé primaire</Badge>
                              )}
                            </>
                          ),
                        },
                        {
                          id: 'type',
                          header: 'Type',
                          cell: (c) => <code>{c.type}</code>,
                        },
                        {
                          id: 'null',
                          header: 'NULL admis',
                          cell: (c) => (c.nullable ? 'Oui' : 'Non'),
                        },
                        {
                          id: 'link',
                          header: 'Référence',
                          cell: (c) =>
                            active.links.some((l) => l.column === c.name)
                              ? active.links
                                  .filter((l) => l.column === c.name)
                                  .map((l) => (
                                    <div key={l.schema + l.table + l.target}>
                                      {target(l.table, l.target, l.schema)}
                                    </div>
                                  ))
                              : '—',
                        },
                      ]}
                    />
                  </Card>
                )}
              </div>
            ) : (
              <Card className="note">
                <DataTable
                  caption="Clés étrangères déclarées dans le schéma public"
                  rows={links}
                  pageSize={30}
                  rowKey={(l) =>
                    [l.source, l.column, l.schema, l.table, l.target].join('.')
                  }
                  searchLabel="Rechercher une relation"
                  searchText={(l) =>
                    [l.source, l.column, l.schema, l.table, l.target].join(' ')
                  }
                  columns={[
                    {
                      id: 'from',
                      header: 'Colonne source',
                      cell: (l) => target(l.source, l.column),
                    },
                    { id: 'arrow', header: '', cell: () => <FiArrowRight /> },
                    {
                      id: 'to',
                      header: 'Colonne cible',
                      cell: (l) => target(l.table, l.target, l.schema),
                    },
                  ]}
                />
              </Card>
            )}
          </Tabs>
        </>
      )}
      <p className="schema-foot">
        Lecture des métadonnées uniquement. L’indicateur RLS précise si la
        sécurité au niveau des lignes est activée. Les règles d’accès ne sont
        pas évaluées.
      </p>
    </div>
  );
}
