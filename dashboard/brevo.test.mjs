import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, stat, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('Brevo en lecture seule, erreurs isolées, aucune fiche individuelle', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'moda-brevo-'));
  const cwd = process.cwd();
  t.after(async () => {
    process.chdir(cwd);
    await rm(root, { recursive: true, force: true });
  });
  await mkdir(path.join(root, 'dashboard'));
  process.chdir(path.join(root, 'dashboard'));
  await writeFile(
    '../.env.local',
    'BREVO_API_KEY=disabled\nBREVO_SENDER_EMAIL=test@example.org\nBREVO_USERS_LIST_ID=4'
  );
  const { refreshBrevo, readBrevo, connectDedicated } = await import(
    './app/brevo/store.ts'
  );
  const key = 'xkeysib-' + 'test'.repeat(10);
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen.push(url);
    if (options.headers['api-key'] !== key)
      return Response.json(
        { message: 'API Key is not enabled' },
        { status: 401 }
      );
    const p = new URL(url).pathname;
    if (p === '/v3/contacts/lists/3')
      return Response.json({
        id: 3,
        name: 'Catalogue',
        totalSubscribers: 18,
        extra: 'private',
      });
    if (p === '/v3/contacts/lists/4')
      return Response.json({ id: 4, name: 'Users', totalSubscribers: 6 });
    if (p === '/v3/contacts/lists')
      return Response.json({
        lists: [{ id: 3, name: 'Catalogue', totalSubscribers: 18 }],
      });
    if (p === '/v3/smtp/templates')
      return Response.json({
        templates: [
          {
            id: 3,
            name: 'Bienvenue',
            isActive: true,
            subject: 'Hola',
            htmlContent: 'private',
          },
        ],
      });
    if (p === '/v3/webhooks')
      return Response.json({
        webhooks: [
          {
            url: 'https://www.circular.moda/api/webhooks/brevo-transactional?secret=private',
          },
        ],
      });
    if (p === '/v3/senders')
      return Response.json({
        senders: [{ email: 'test@example.org', active: true }],
      });
    if (p === '/v3/emailCampaigns')
      return Response.json({
        campaigns: [
          { id: 5, status: 'sent', name: 'Catalogue', htmlContent: 'private' },
        ],
      });
    if (p === '/v3/smtp/statistics/aggregatedReport')
      return Response.json({ requests: 10, delivered: 9, clicks: 1 });
    return Response.json({}, { status: 403 });
  });
  const denied = await refreshBrevo();
  assert.match(denied.brevo.catalogue.error, /désactivée/);
  assert.equal(seen.length, 1);
  assert.equal(await connectDedicated(key), null);
  const report = await refreshBrevo();
  assert.equal(report.dedicated, true);
  assert.equal(report.brevo.details.sender.data, true);
  assert.equal(report.brevo.details.webhook.data, true);
  assert.equal(report.brevo.details.stats.data.delivered, 9);
  assert.equal(report.brevo.details.marketing.data.length, 1);
  assert.equal(report.brevo.details.users.data.total, 6);
  assert.equal(report.brevo.details.templates.data[0].subject, 'Hola');
  assert.equal(report.brevo.details.lists.data[0].total, 18);
  assert.equal(report.supabase.data, null);
  assert.doesNotMatch(
    JSON.stringify(await readBrevo()),
    /xkeysib|private|example.org/
  );
  assert.equal((await stat('.local/brevo.key')).mode & 0o777, 0o600);
  assert.ok(seen.every((url) => url.startsWith('https://api.brevo.com/v3/')));
  assert.ok(await connectDedicated(key + 'rejected'));
  assert.equal((await refreshBrevo()).brevo.catalogue.data.id, 3);
});
