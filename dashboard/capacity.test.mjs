import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { level, alerts, checked, baseline } from './app/capacity/model.ts';
test('Seuils de capacité et données manquantes', () => {
  assert.deepEqual([69, 70, 85, 90, 100].map(level), [
    'Normal',
    'Vigilance',
    'Préalerte',
    'Critique',
    'Plafond atteint',
  ]);
  assert.equal(alerts(baseline).length, 0);
  assert.deepEqual(alerts({ kind: 'health', values: [200, null] }), [
    'Catalogue · indisponible',
  ]);
  assert.match(
    alerts({ ...baseline, values: [180000, ...baseline.values.slice(1)] })[0],
    /Critique/
  );
});
test('Rejet des faux relevés, cycles périmés et valeurs hors domaine', () => {
  for (const x of [
    null,
    {},
    { kind: 'health', values: [200, 200] },
    { kind: 'vercel', values: [0] },
    {
      kind: 'billing',
      values: [1, 2, 3],
      start: '2000-01-01',
      end: '2000-01-31',
    },
    { ...baseline, values: Array(10).fill(-1) },
    { ...baseline, values: Array(10).fill('1') },
  ])
    assert.throws(() => checked(x));
  assert.equal(checked(baseline).values.length, 10);
});
test('Secours autonome avec contact public', async () => {
  const page = await readFile('../operations/secours/index.html', 'utf8');
  assert.doesNotMatch(page, /<script|<link|<img|url\(|supabase|vercel/i);
  assert.match(page, /https:\/\/wa.me\//);
});
import { forecast } from './app/capacity/model.ts';
test('Projection des transferts sur le cycle réel, sans extrapoler le stockage ou les fenêtres glissantes', () => {
  const row = {
    kind: 'billing',
    at: '2026-12-11T00:00:00Z',
    start: '2026-12-01',
    end: '2026-12-31',
    values: [4, 0, 0.9],
  };
  assert.equal(forecast(row).length, 1);
  assert.match(forecast(row)[0], /72 h/);
  assert.deepEqual(forecast({ ...row, kind: 'vercel' }), []);
  assert.deepEqual(forecast({ ...row, at: '2026-12-01T01:00:00Z' }), []);
});

import { traffic, weekly } from './app/capacity/model.ts';
test('Le trafic limite les écritures ISR et reste distinct du volume des fichiers', () => {
  const result = traffic([{ kind: 'project', values: [948.5] }, baseline]);
  assert.equal(result.budget, 91364);
  assert.equal(result.photos, 0);
  assert.equal(result.metrics.at(-1).pct, null);
  const cycle = traffic([
    {
      kind: 'billing',
      values: [1, 0.5, 0.94],
      start: '2026-12-01',
      end: '2026-12-30',
      at: '2026-12-06',
    },
  ]);
  assert.equal(cycle.peak.pct, 120);
  assert.equal(cycle.budget, 47126);
  assert.equal(traffic([{ kind: 'project', values: [582.124] }]).photos, 235);
});
test('Deux semaines UTC complètes, sans doublons ni extrapolation des jours absents', () => {
  const days = Array.from({ length: 14 }, (_, i) => ({
    kind: 'daily',
    at: new Date(Date.UTC(2026, 11, 21 - i)).toISOString(),
    values: [i < 7 ? 10 : 20, 0, null, 0, 0, 100],
  }));
  const result = weekly([...days, days[0]], '2026-12-21');
  assert.equal(result.days, 14);
  assert.equal(result.rates[0].current, 100);
  assert.equal(result.rates[0].previous, 200);
  assert.equal(result.rates[2].previous, null);
  assert.equal(weekly(days.slice(1), '2026-12-21').rates[0].current, null);
});
