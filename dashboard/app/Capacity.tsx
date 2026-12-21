import { useState } from 'react';
import CapacityLog from './CapacityLog';
import { traffic, weekly, level, type RecordData } from './capacity/model';
import Link from 'next/link';
import { Card, Progress, Badge } from '@personal-hub/ui';
import { FiArrowUpRight, FiArrowRight } from 'react-icons/fi';

const reports = [
  [
    'vercel',
    'Vercel',
    '61,9 %',
    'Écritures ISR sur 30 jours',
    '124 k unités sur 200 k',
    61.8975,
  ],
  [
    'supabase',
    'Supabase',
    '94,9 %',
    'Fichiers à l’instant du relevé',
    '948,5 Mo sur 1 Go de référence',
    94.8515,
  ],
] as const;
const format = (n: number) =>
  n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const report = (key: string) =>
  '/?section=docs&doc=' +
  encodeURIComponent('reports/' + key + '-2026-12-21.md');

export default function Capacity({ measures }: { measures: RecordData[] }) {
  const data = traffic(measures);
  const comparison = weekly(measures, new Date().toISOString().slice(0, 10));
  const [scale, setScale] = useState(100);
  return (
    <div className="capacity">
      <CapacityLog initial={measures} />
      <Link href="/?section=docs&doc=reports%2Fcontinuite.md">
        Point 01 · Procédure de continuité et suivi <FiArrowRight />
      </Link>
      <Link href={report('isr')}>
        Point 02 · Tests ISR et mesures avant / après <FiArrowRight />
      </Link>
      <Link href={report('images')}>
        Point 03 · Images, stockage et mesures CPU <FiArrowRight />
      </Link>
      <Link href={report('lectures')}>
        Point 04 · Appels REST et vitrines vendeur <FiArrowRight />
      </Link>
      <Link href={report('trafic')}>
        Point 05 · Trafic soutenable et essais locaux <FiArrowRight />
      </Link>
      <div className="line">
        <Badge>Relevé du 21 déc. 2026</Badge>
        <span>Référence historique · jauges figées</span>
      </div>
      <div className="capacity-pair">
        {reports.map(([key, name, value, label, amount, percent]) => (
          <Card key={key}>
            <h2>{name}</h2>
            <strong>{value}</strong>
            <p>{label}</p>
            <Progress label={label} value={percent} />
            <p>{amount}</p>
            <Link href={report(key)}>
              Lire le rapport {name} <FiArrowRight />
            </Link>
          </Card>
        ))}
      </div>
      <Card className="note">
        <h2>Avant la prochaine campagne</h2>
        <p>
          Vérifier l’éligibilité à Hobby pour les ventes et limiter les imports
          lourds. Les 94,9 % représentent le volume des fichiers au jour de
          l’audit. Sur le cycle du 27 novembre au 27 décembre 2026, Supabase
          indique 94,4 % de stockage moyen, 25,8 % de sorties hors cache et 12,3
          % de sorties en cache au 21 décembre.
        </p>
        <Link href={report('capacite')}>
          Ouvrir la feuille de route en 5 étapes <FiArrowRight />
        </Link>
      </Card>
      <Card>
        <h2>Budget de trafic à 70 %</h2>
        <p>
          Vercel sur 30 jours au {data.at.slice(0, 10)} · Supabase extrapolé sur
          le cycle se terminant le {data.cycle ?? '—'}
        </p>
        {data.budget !== null && (
          <p>
            <strong>{format(data.budget)} requêtes CDN</strong> · limite estimée
            selon {data.peak.name}. Les visites ne sont pas mesurées.
          </p>
        )}
        {data.metrics.some((m) => m.pct === null) && (
          <p className="over">
            Projection partielle · certaines mesures sont absentes.
          </p>
        )}
        <p className={(data.storage ?? 0) >= 700 ? 'over' : ''}>
          Stockage indépendant du trafic ·{' '}
          {data.photos == null
            ? 'relevé manquant'
            : format(data.photos) +
              ' photos supplémentaires de 500 ko avant 700 Mo'}
        </p>
        <label className="line" htmlFor="load-factor">
          Charge relative{' '}
          <b>
            × {(scale / 100).toLocaleString('fr-FR')}{' '}
            {data.cdn != null &&
              '· ≈ ' +
                format(Math.round((data.cdn * scale) / 100)) +
                ' requêtes CDN'}
          </b>
        </label>
        <input
          id="load-factor"
          type="range"
          min="50"
          max="300"
          step="5"
          value={scale}
          onChange={(e) => setScale(Number(e.target.value))}
        />
        <div aria-live="polite">
          {data.metrics.map(({ name, pct: base }) => {
            if (base == null) return <p key={name}>{name} · indisponible</p>;
            const pct = (base * scale) / 100;
            return (
              <div className="capacity-row" key={name}>
                <div className="line">
                  <span>{name}</span>
                  <b className={pct >= 85 ? 'over' : ''}>
                    {level(pct)} · {format(pct)} %
                  </b>
                </div>
                <Progress label={name} value={Math.min(100, pct)} />
              </div>
            );
          })}
        </div>
        <p>
          Seuil interne de vigilance à 70 %. La simulation suppose un coût
          constant par requête. Les robots, les modifications du catalogue et le
          cache peuvent changer le résultat.
        </p>
      </Card>
      <Card>
        <h2>Deux semaines comparables</h2>
        <p>
          {comparison.days} / 14 relevés quotidiens Vercel · coût par millier de
          requêtes CDN, semaine précédente puis sept derniers jours UTC
          complets.
        </p>
        {comparison.rates.map(({ name, unit, current, previous }) => (
          <div className="line" key={name}>
            <span>
              {name} ({unit})
            </span>
            <b>
              {previous == null
                ? '—'
                : previous.toLocaleString('fr-FR', {
                    maximumFractionDigits: 4,
                  })}{' '}
              →{' '}
              {current == null
                ? '—'
                : current.toLocaleString('fr-FR', { maximumFractionDigits: 4 })}
            </b>
          </div>
        ))}
        <p>
          Une valeur manque si un jour est absent ou si le trafic est nul.
          Utiliser les relevés « hier UTC » du journal.
        </p>
      </Card>
      <Card>
        <h2>Relever les compteurs</h2>
        <div className="capacity-links">
          {[
            [
              'Vercel · Usage',
              'https://vercel.com/circular-modas-projects/~/usage',
            ],
            [
              'ISR',
              'https://vercel.com/circular-modas-projects/circular.moda/observability/isr',
            ],
            [
              'Fonctions',
              'https://vercel.com/circular-modas-projects/circular.moda/observability/vercel-functions',
            ],
            [
              'Supabase · Usage',
              'https://supabase.com/dashboard/org/xsxsigarjevpmeokagbn/usage',
            ],
            [
              'Storage',
              'https://supabase.com/dashboard/project/mygfywownbtwjjosadvd/storage/buckets',
            ],
          ].map(([name, url]) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              {name}
              <FiArrowUpRight />
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
}
