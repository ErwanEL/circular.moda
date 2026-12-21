export const vercel = [
  ['ISR Writes', 'unités', 200000, 123795],
  ['CPU actif', 's', 14400, 5899.23],
  ['Transfert origine', 'Go', 10, 3.64979],
  ['ISR Reads', 'unités', 1000000, 192074],
  ['Stockage déploiements', 'Mo', 10000, 951.473],
  ['Requêtes CDN', 'requêtes', 1000000, 80789],
  ['Mémoire', 'Go·h', 360, 16.49232],
  ['Transfert public', 'Go', 100, 2.45242],
  ['Invocations', 'appels', 1000000, 24282],
  ['Stockage fonctions', 'Mo', 10000, 128.106],
] as const;
export const groups = {
  vercel: vercel.map(([name, unit, max]) => ({ name, unit, max: Number(max) })),
  billing: ['Egress hors cache', 'Cached Egress', 'Stockage moyen'].map(
    (name, i) => ({ name, unit: 'Go', max: i === 2 ? 1 : 5 })
  ),
  daily: [
    ...vercel.map(([name, unit]) => ({ name, unit, max: 0 })),
    { name: 'Déploiements', unit: 'nombre', max: 0 },
    { name: 'Robots', unit: 'requêtes', max: 0 },
  ],
  project: [
    'Fichiers',
    'Base',
    'Objets',
    'Produits créés hier UTC',
    'REST hier UTC',
    'Storage hier UTC',
  ].map((name, i) => ({
    name,
    unit: i < 2 ? 'Mo' : 'nombre',
    max: [1000, 500][i] ?? 0,
  })),
  health: ['Accueil', 'Catalogue'].map((name) => ({
    name,
    unit: 'HTTP',
    max: 0,
  })),
};
export type Kind = keyof typeof groups;
export type RecordData = {
  kind: Kind;
  at: string;
  values: (number | null)[];
  start?: string;
  end?: string;
};
export const baseline: RecordData = {
  kind: 'vercel',
  at: '2026-12-21',
  values: vercel.map((v) => v[3]),
};
export function level(pct: number) {
  return pct >= 100
    ? 'Plafond atteint'
    : pct >= 90
      ? 'Critique'
      : pct >= 85
        ? 'Préalerte'
        : pct >= 70
          ? 'Vigilance'
          : 'Normal';
}
export function checked(input: RecordData, manual = true): RecordData {
  const { kind, values, start, end } = input;
  if (
    !(manual ? ['vercel', 'billing', 'daily'] : Object.keys(groups)).includes(
      kind
    ) ||
    !Array.isArray(values) ||
    values.length !== groups[kind].length ||
    values.some(
      (v) => v !== null && (!Number.isFinite(v) || v < 0 || v > 1e15)
    ) ||
    (manual && values.every((v) => v === null))
  )
    throw Error('Mesures invalides');
  const at = manual ? new Date().toISOString() : input.at;
  if (!Number.isFinite(Date.parse(at))) throw Error('Date invalide');
  if (kind === 'billing') {
    const valid = (s?: string) =>
      !!s &&
      /^\d{4}-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().slice(0, 10) === s;
    if (
      !valid(start) ||
      !valid(end) ||
      start! > at.slice(0, 10) ||
      end! < at.slice(0, 10) ||
      start! >= end!
    )
      throw Error('Cycle invalide');
    return { at, kind, values, start, end };
  }
  return { at, kind, values };
}
export function alerts(row: RecordData) {
  return row.values.flatMap((v, i) => {
    const { name, max } = groups[row.kind][i];
    if (v === null) return [name + ' · indisponible'];
    if (row.kind === 'health')
      return v === 200 ? [] : [name + ' · contrôle en échec (' + v + ')'];
    if (!max) return [];
    const pct = (100 * v) / max;
    return pct >= 70
      ? [
          name +
            ' · ' +
            level(pct) +
            ' · ' +
            pct.toFixed(1).replace('.', ',') +
            ' %',
        ]
      : [];
  });
}

// Only cumulative egress follows a cycle. Do not extrapolate average storage.
export function forecast(row: RecordData) {
  if (row.kind !== 'billing' || !row.start || !row.end) return [];
  const day = 86400000;
  const elapsed = (Date.parse(row.at) - Date.parse(row.start)) / day;
  const total = (Date.parse(row.end) - Date.parse(row.start)) / day + 1;
  if (elapsed < 1 || elapsed >= total) return [];
  return row.values.slice(0, 2).flatMap((v, i) => {
    if (v === null || v === 0) return [];
    const { name, max } = groups.billing[i];
    if (v >= max) return [];
    const projection = ((v * total) / elapsed / max) * 100;
    const hours = (((max - v) * elapsed) / v) * 24;
    if (projection < 70) return [];
    return [
      name +
        ' · projection linéaire en fin de cycle ' +
        Math.round(projection) +
        ' %' +
        (projection >= 100 && hours <= 72
          ? ' · épuisement estimé sous 72 h'
          : ''),
    ];
  });
}
