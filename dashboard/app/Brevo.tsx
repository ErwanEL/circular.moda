import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button, Card, Input } from '@personal-hub/ui';
import { FiArrowUpRight, FiRefreshCw } from 'react-icons/fi';
import BrevoInventory from './BrevoInventory';
import type { Report, ConsoleSnapshot } from './brevo/store';

const external = { target: '_blank', rel: 'noreferrer' };
function Row({ title, value }: { title: string; value: string | number }) {
  return (
    <div className="mail-row">
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}
export default function Brevo({
  initial,
  consoleData,
}: {
  initial: Report | null;
  consoleData: ConsoleSnapshot | null;
}) {
  const [report, setReport] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [edit, setEdit] = useState(false);
  async function refresh(key?: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/brevo', {
        method: 'POST',
        headers: {
          'X-Moda-Brevo': 'refresh',
          'Content-Type': 'application/json',
        },
        body: key ? JSON.stringify({ key }) : undefined,
      });
      if (response.status === 422) {
        setError((await response.json()).error);
        return;
      }
      if (!response.ok) throw Error();
      setReport(await response.json());
      setEdit(false);
    } catch {
      setError('Actualisation impossible. Vérifiez le serveur du dashboard.');
    } finally {
      setBusy(false);
    }
  }
  const db = report?.supabase.data;
  const api = report?.brevo;
  const detail = api?.details;
  const catalogue = api?.catalogue.data;
  return (
    <div className="mail">
      <BrevoInventory snapshot={consoleData} report={report} />
      <Card className="schema-summary note">
        <div role="status">
          <h2>Catalogue mensuel</h2>
          <p>
            {report
              ? 'Vérifié le ' +
                new Intl.DateTimeFormat('fr-FR', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                  timeZone: 'UTC',
                }).format(new Date(report.checkedAt)) +
                ' UTC'
              : 'Actualisez pour vérifier les deux services.'}
          </p>
        </div>
        <Button
          variant="outline"
          loading={busy}
          disabled={busy}
          onClick={() => refresh()}
        >
          <FiRefreshCw />
          Actualiser les API
        </Button>
      </Card>
      {error && <p role="alert">{error}</p>}
      {report && api && (
        <>
          <div className="schema-counts">
            {[
              ['Abonnements actifs', db?.active],
              ['Envois dus', db?.due],
              ['Cycles en erreur · 30 j', db?.errors],
            ].map(([label, count]) => (
              <Card key={label}>
                <small>{label}</small>
                <strong>{count ?? '—'}</strong>
              </Card>
            ))}
          </div>
          {db && db.ip > 0 && (
            <Card className="mail-warning">
              <h3>Contrôle des adresses IP à vérifier</h3>
              <p>
                Sur 30 jours, {db.unauthorized} cycles indiquent un refus HTTP
                401 et {db.ip} mentionnent une adresse IP. Comparez les refus
                Brevo avec les sorties réseau de Vercel avant toute
                modification.
              </p>
              <div className="samples">
                <a
                  {...external}
                  href="https://app.brevo.com/security/authorised_ips"
                >
                  Adresses IP Brevo <FiArrowUpRight />
                </a>
                <a
                  {...external}
                  href="https://vercel.com/circular-modas-projects/circular.moda/logs"
                >
                  Logs Vercel <FiArrowUpRight />
                </a>
              </div>
            </Card>
          )}
          <div className="columns">
            <Card>
              <div className="line">
                <h2>Brevo</h2>
                <Badge tone={catalogue ? 'success' : 'warning'}>
                  {catalogue ? 'Liste accessible' : api.catalogue.error}
                </Badge>
              </div>
              <p>
                {report.dedicated
                  ? 'Clé dédiée au dashboard'
                  : 'Clé locale du site'}{' '}
                · requêtes en lecture seule
              </p>
              <Row
                title={'Liste catalogue n° ' + (api.catalogId ?? '—')}
                value={
                  catalogue
                    ? catalogue.name + ' · ' + catalogue.total + ' contacts'
                    : 'Non vérifiée'
                }
              />
              <Row
                title="Liste utilisateurs"
                value={
                  !api.userId
                    ? 'ID non configuré sur le site local'
                    : (detail?.users?.data?.name ??
                      detail?.users?.error ??
                      'Non vérifiée')
                }
              />
              <Row
                title="Expéditeur actif"
                value={
                  detail?.sender?.data == null
                    ? (detail?.sender?.error ?? 'Non vérifié')
                    : detail.sender.data
                      ? 'Oui'
                      : 'Non trouvé'
                }
              />
              <Row
                title="Webhook du site"
                value={
                  detail?.webhook.data == null
                    ? (detail?.webhook.error ?? 'Non vérifié')
                    : detail.webhook.data
                      ? 'Présent'
                      : 'Non trouvé'
                }
              />
              <Button
                variant="outline"
                disabled={busy}
                aria-expanded={edit}
                onClick={() => setEdit(!edit)}
              >
                {edit ? 'Annuler' : 'Connecter une clé dédiée'}
              </Button>
              <div className="samples">
                <a href="https://app.brevo.com/settings/keys/api" {...external}>
                  Clés API Brevo <FiArrowUpRight />
                </a>
                <a
                  href="https://app.brevo.com/settings/keys/smtp"
                  {...external}
                >
                  Réglages SMTP <FiArrowUpRight />
                </a>
              </div>
              {edit && (
                <form
                  method="post"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const key = String(
                      new FormData(form).get('key') ?? ''
                    ).trim();
                    form.reset();
                    if (key) void refresh(key);
                  }}
                >
                  <p>
                    Utilisez une clé Brevo de lecture du compte Moda Circular.
                    Après vérification de la liste, la clé sera conservée
                    localement dans <code>dashboard/.local/brevo.key</code>,
                    hors Git. Les clés du site et de Vercel restent inchangées.
                  </p>
                  <a
                    href="https://help.brevo.com/hc/en-us/articles/40159485019794-Create-and-manage-your-API-keys"
                    {...external}
                  >
                    Guide des clés Brevo <FiArrowUpRight />
                  </a>
                  <Input
                    name="key"
                    required
                    type="password"
                    autoComplete="off"
                    aria-label="Clé API Brevo"
                    placeholder="Clé API Brevo"
                    maxLength={508}
                  />
                  <Button type="submit" disabled={busy}>
                    Vérifier et enregistrer localement
                  </Button>
                </form>
              )}
            </Card>
            <Card>
              <div className="line">
                <h2>Supabase</h2>
                <Badge tone={db ? 'success' : 'warning'}>
                  {db ? 'Totaux vérifiés' : 'Indisponible'}
                </Badge>
              </div>
              <p>Abonnements et cycles du catalogue</p>
              <Row title="Désinscrits" value={db?.unsubscribed ?? '—'} />
              <Row title="Bloqués" value={db?.blocked ?? '—'} />
              <Row
                title="Cycles avec identifiant Brevo · 30 j"
                value={db?.tracked ?? '—'}
              />
              <Row title="Statut livré · 30 j" value={db?.delivered ?? '—'} />
              <Link className="more" href="/?section=schema">
                Explorer les tables <FiArrowUpRight />
              </Link>
            </Card>
          </div>
          {detail && (
            <div className="columns">
              <Card>
                <h2>Transactionnel · 30 jours</h2>
                <p>Ensemble du compte Brevo, tous usages confondus.</p>
                {detail.stats.data ? (
                  <>
                    <Row title="Requêtes" value={detail.stats.data.requests} />
                    <Row title="Livrés" value={detail.stats.data.delivered} />
                    <Row title="Clics" value={detail.stats.data.clicks} />
                  </>
                ) : (
                  <p>{detail.stats.error}</p>
                )}
              </Card>
              <Card>
                <h2>Campagnes marketing</h2>
                <p>Cinq dernières campagnes du compte</p>
                {detail.marketing.data?.length ? (
                  detail.marketing.data.map((c) => (
                    <Row key={c.id} title={c.name} value={c.status} />
                  ))
                ) : (
                  <p>{detail.marketing.error ?? 'Aucune campagne.'}</p>
                )}
              </Card>
            </div>
          )}
          <Card className="note">
            <h2>Parcours du catalogue</h2>
            <ol>
              <li>
                Le site inscrit le contact dans Brevo et enregistre son échéance
                dans <code>catalogue_subscriptions</code>.
              </li>
              <li>
                Le planning Vercel prévoit un passage à 13 h UTC chaque jour. La
                limite locale est de {report.cap ?? '—'} abonnements par
                passage.
              </li>
              <li>
                Le site demande l’envoi à Brevo et enregistre le résultat dans{' '}
                <code>catalogue_delivery_cycles</code>.
              </li>
              <li>
                Le webhook transactionnel transmet les événements de livraison,
                de blocage et de désinscription.
              </li>
            </ol>
            <Link
              className="more"
              href="/?section=docs&doc=docs-site%2Fcontent%2Ffeatures%2Fnewsletter-catalogue.mdx"
            >
              Lire la documentation du catalogue <FiArrowUpRight />
            </Link>
          </Card>
        </>
      )}
    </div>
  );
}
