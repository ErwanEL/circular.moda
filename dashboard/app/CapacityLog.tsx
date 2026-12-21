import { useState } from 'react';
import { Card, Button } from '@personal-hub/ui';
import {
  forecast,
  alerts,
  groups,
  baseline,
  type RecordData,
} from './capacity/model';

const labels = {
  project: 'Supabase · projet',
  billing: 'Supabase · cycle en cours',
  health: 'Disponibilité',
  vercel: 'Vercel · 30 jours glissants',
  daily: 'Vercel · hier UTC',
};
export default function CapacityLog({ initial }: { initial: RecordData[] }) {
  const [rows, setRows] = useState(initial);
  const [kind, select] = useState<'vercel' | 'billing' | 'daily'>('vercel');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const latest = (k: RecordData['kind']) => rows.find((r) => r.kind === k);
  const times = (r: RecordData) => r.at.slice(0, 16).replace('T', ' ') + ' UTC';
  return (
    <Card>
      <h2>Journal de surveillance</h2>
      <p>
        Contrôle local du projet et du site. Saisie manuelle pour Vercel et la
        facturation Supabase. Seuils à 70, 85 et 90 % sur les références Hobby
        et Free. Recharger la page après chaque collecte.
      </p>
      {(['health', 'project', 'vercel', 'billing', 'daily'] as const).map(
        (k) => {
          const row = latest(k);
          if (!row) return <p key={k}>{labels[k]} · Relevé manquant</p>;
          const warnings = [...alerts(row), ...forecast(row)];
          if (row.end && row.end < new Date().toISOString().slice(0, 10))
            warnings.unshift('Cycle terminé · relever la nouvelle période');
          return (
            <details key={k} open={warnings.length > 0}>
              <summary>
                {labels[k]} · {times(row)}{' '}
                {Date.now() - Date.parse(row.at) > 36 * 3600000
                  ? '· À actualiser'
                  : ''}
              </summary>
              {row.start && (
                <p>
                  Du {row.start} au {row.end}
                </p>
              )}
              {warnings.map((w) => (
                <p className="over" key={w}>
                  {w}
                </p>
              ))}
              {groups[k].map(({ name, unit, max }, i) => (
                <div className="line" key={name}>
                  <span>{name}</span>
                  <b>
                    {row.values[i]?.toLocaleString('fr-FR') ?? '—'}{' '}
                    {max > 0 ? ' / ' + max.toLocaleString('fr-FR') : ''} {unit}
                  </b>
                </div>
              ))}
            </details>
          );
        }
      )}
      <details>
        <summary>Ajouter un relevé manuel</summary>
        <select
          aria-label="Type de relevé"
          value={kind}
          onChange={(e) => {
            select(e.target.value as typeof kind);
            setMessage('');
          }}
        >
          {(['vercel', 'billing', 'daily'] as const).map((k) => (
            <option key={k} value={k}>
              {labels[k]}
            </option>
          ))}
        </select>
        <form
          key={kind}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = new FormData(form);
            const values = groups[kind].map((_, i) =>
              data.get('v' + i) ? Number(data.get('v' + i)) : null
            );
            setBusy(true);
            try {
              const response = await fetch('/capacity', {
                method: 'POST',
                headers: {
                  'x-moda-capacity': 'save',
                  'content-type': 'application/json',
                },
                body: JSON.stringify({
                  kind,
                  values,
                  start: data.get('start'),
                  end: data.get('end'),
                }),
              });
              if (!response.ok) throw Error();
              const row: RecordData = await response.json();
              setRows((old) => [row, ...old]);
              setMessage('Relevé enregistré localement.');
              form.reset();
            } catch {
              setMessage(
                'Échec de la saisie. Vérifier les valeurs et la période.'
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <p>
            Laisser vide toute valeur inconnue. Chaque saisie remplace la vue
            courante et conserve les relevés antérieurs.
          </p>
          {kind === 'billing' && (
            <>
              <label>
                Début du cycle UTC <input required name="start" type="date" />
              </label>{' '}
              <label>
                Dernier jour UTC <input required name="end" type="date" />
              </label>
            </>
          )}
          {groups[kind].map(({ name, unit }, i) => (
            <label className="line" key={name}>
              {name} ({unit})
              <input type="number" min="0" step="any" name={'v' + i} />
            </label>
          ))}
          <Button disabled={busy} type="submit">
            Enregistrer
          </Button>
        </form>
      </details>
      <details>
        <summary>Historique · 180 derniers relevés au maximum</summary>
        {rows.slice(0, 180).map((row, i) => (
          <details key={i}>
            <summary>
              {times(row)} · {labels[row.kind]}
            </summary>
            {row.start && (
              <p>
                {row.start} → {row.end}
              </p>
            )}
            {row.values.map((v, j) => (
              <p key={j}>
                {groups[row.kind][j].name} · {v ?? '—'}{' '}
                {groups[row.kind][j].unit}
              </p>
            ))}
          </details>
        ))}
      </details>
      <Button
        variant="outline"
        onClick={() =>
          setMessage(
            'Test local uniquement · ' +
              alerts({
                ...baseline,
                values: [180000, ...baseline.values.slice(1)],
              })[0]
          )
        }
      >
        Tester une alerte
      </Button>
      <p role="status">{message}</p>
    </Card>
  );
}
