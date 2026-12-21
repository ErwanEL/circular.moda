import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';

export async function replay({ target, counts, secret, image, publish }) {
  assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/);
  const request = (path, options) =>
    fetch(target + path, {
      ...options,
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
  for (let i = 0; i < 50; i++) {
    try {
      const res = await request('/');
      await res.arrayBuffer();
      if (res.ok) break;
    } catch {
      /* startup */
    }
    if (i === 49) throw Error('Local site unavailable');
    await wait(200);
  }
  let id = 100;
  const references = {};
  let errors = 0;
  for (const factor of [1, 1.25, 1.5, 2]) {
    for (const phase of ['cold', 'warm', 'robot']) {
      const before = { ...counts };
      const durations = [];
      const start = performance.now();
      let calls = 0;
      const tasks = [];
      for (let round = 0; round < 5; round++) {
        if (phase === 'cold') {
          const record = publish(++id);
          const res = await request('/api/revalidate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-revalidate-secret': secret,
            },
            body: JSON.stringify({ type: 'INSERT', record }),
          });
          assert.equal((await res.json()).ok, true);
        }
        const slug =
          'vestido-' +
          id +
          '-00000000-0000-4000-8000-' +
          String(id).padStart(12, '0');
        const paths = [
          '/',
          '/products',
          '/products/' + slug,
          '/api/image?' + new URLSearchParams({ url: image(id), h: '800' }),
          '/@luna-demo',
        ];
        for (const path of paths) {
          await wait(
            Math.max(
              0,
              start + (calls++ * 1000) / (10 * factor) - performance.now()
            )
          );
          tasks.push(
            (async () => {
              const t = performance.now();
              try {
                const res = await request(path, {
                  headers: {
                    'User-Agent':
                      phase === 'robot' ? 'Googlebot' : 'Circular-local',
                  },
                });
                const bytes = Buffer.from(await res.arrayBuffer());
                if (
                  res.status !== 200 ||
                  (path.startsWith('/api/')
                    ? res.headers.get('content-type') !== 'image/webp'
                    : !bytes.includes('Vestido'))
                )
                  throw Error('Unexpected response ' + res.status + ' ' + path);
              } catch (e) {
                console.error(e.message);
                errors++;
              }
              durations.push(performance.now() - t);
            })()
          );
          if (errors) break;
        }
        await Promise.all(tasks);
        if (errors) throw Error('Error budget exceeded');
      }
      const p95 = durations.sort((a, b) => a - b)[
        Math.ceil(durations.length * 0.95) - 1
      ];
      references[phase] ??= p95;
      console.log(
        'REPLAY',
        JSON.stringify({
          factor,
          phase,
          calls,
          errors,
          p95: Math.round(p95 * 10) / 10,
          rest: counts.rest - before.rest,
          storage: counts.storage - before.storage,
          ms: Math.round(performance.now() - start),
        })
      );
      if (p95 >= references[phase] * 2) throw Error('Latency budget exceeded');
    }
  }
}
