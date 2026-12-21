import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'dotenv';

const directory = path.resolve('.local');
const snapshot = path.join(directory, 'brevo.json');
const dedicated = path.join(directory, 'brevo.key');
const ref = 'mygfywownbtwjjosadvd';
const options = { cache: 'no-store', redirect: 'error' } as const;
type Config = Record<string, string>;

// The server accepts no SQL, URL or list identifier from the browser.
const totalsQuery = `
select
 (select count(*) from public.catalogue_subscriptions where status='active') as active,
 (select count(*) from public.catalogue_subscriptions where status='active' and next_send_at<=now()) as due,
 (select count(*) from public.catalogue_subscriptions where status='unsubscribed') as unsubscribed,
 (select count(*) from public.catalogue_subscriptions where status='blocked') as blocked,
 count(*) filter (where brevo_message_id is not null) as tracked,
 count(*) filter (where status='delivered') as delivered,
 count(*) filter (where status='error') as errors, count(*) filter (where status='error' and last_error ilike '%API Key is not enabled%') as disabled_key,
 count(*) filter (where status='error' and last_error ilike '%Brevo API error (401)%') as unauthorized,
 count(*) filter (where status='error' and last_error ilike '%IP address%') as ip,
 count(*) filter (where status='error' and last_error ilike '%not configured%') as config,
 count(*) filter (where status='error' and last_error ilike '%Brevo API error (400)%') as rejected,
 count(*) filter (where status='error' and last_error ilike '%Brevo API error (403)%') as forbidden
from public.catalogue_delivery_cycles where created_at>=now()-interval '30 days'`;
function number(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
    throw Error('Invalid count');
  return value;
}
function id(value?: string) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
async function totals(env: Config) {
  if (
    !env.SUPABASE_ACCESS_TOKEN ||
    new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin !==
      'https://' + ref + '.supabase.co'
  )
    throw Error('Configuration');
  const response = await fetch(
    'https://api.supabase.com/v1/projects/' + ref + '/database/query/read-only',
    {
      ...options,
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.SUPABASE_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(18000),
      body: JSON.stringify({ query: totalsQuery }),
    }
  );
  if (!response.ok) throw Error('Supabase unavailable');
  const [row] = await response.json();
  return {
    active: number(row.active),
    due: number(row.due),
    unsubscribed: number(row.unsubscribed),
    blocked: number(row.blocked),
    tracked: number(row.tracked),
    delivered: number(row.delivered),
    errors: number(row.errors),
    disabledKey: number(row.disabled_key),
    unauthorized: number(row.unauthorized),
    ip: number(row.ip),
    config: number(row.config),
    rejected: number(row.rejected),
    forbidden: number(row.forbidden),
  };
}
class ApiFailure extends Error {}
async function get(key: string, endpoint: string) {
  const r = await fetch('https://api.brevo.com/v3/' + endpoint, {
    ...options,
    headers: { 'api-key': key, accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) {
    const message = (await r.json().catch(() => null))?.message;
    throw new ApiFailure(
      message === 'API Key is not enabled'
        ? 'Clé désactivée par Brevo'
        : r.status === 401
          ? 'Authentification refusée'
          : r.status === 403
            ? 'Accès refusé'
            : r.status === 404
              ? 'Liste introuvable'
              : 'API indisponible (' + r.status + ')'
    );
  }
  return r.json();
}
async function list(key: string, listId: number) {
  const data = await get(key, 'contacts/lists/' + listId);
  if (data.id !== listId || typeof data.name !== 'string')
    throw Error('Invalid list');
  return { id: listId, name: data.name, total: number(data.totalSubscribers) };
}
async function verifyWebhook(key: string) {
  const data = await get(key, 'webhooks?type=transactional');
  if (!Array.isArray(data.webhooks)) throw Error('Invalid response');
  return data.webhooks.some((hook: { url: string }) => {
    const url = new URL(hook.url);
    return (
      ['https://circular.moda', 'https://www.circular.moda'].includes(
        url.origin
      ) &&
      url.pathname.replace(/\/$/, '') === '/api/webhooks/brevo-transactional'
    );
  });
}
async function activity(key: string) {
  const report = await get(key, 'smtp/statistics/aggregatedReport?days=30');
  return {
    requests: number(report.requests),
    delivered: number(report.delivered),
    clicks: number(report.clicks),
  };
}
async function campaigns(
  key: string
): Promise<{ id: number; name: string; status: string }[]> {
  const result = await get(
    key,
    'emailCampaigns?limit=5&sort=desc&excludeHtmlContent=true'
  );
  if (!Array.isArray(result.campaigns)) throw Error('Invalid response');
  return result.campaigns
    .slice(0, 5)
    .map((item: { id: number; name: string; status: string }) => {
      if (typeof item.name !== 'string' || typeof item.status !== 'string')
        throw Error('Invalid campaign');
      return { id: number(item.id), name: item.name, status: item.status };
    });
}
async function check<T>(action: () => Promise<T>) {
  try {
    return { data: await action(), error: null };
  } catch (e) {
    return {
      data: null,
      error: e instanceof ApiFailure ? e.message : 'Lecture indisponible',
    };
  }
}
async function keyFrom(env: Config) {
  try {
    return { key: (await readFile(dedicated, 'utf8')).trim(), dedicated: true };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  return { key: env.BREVO_API_KEY, dedicated: false };
}
export async function inspectBrevo(env: Config, key: string) {
  const catalogId = id(env.BREVO_CATALOGUE_LIST_ID ?? '3');
  const userId = id(env.BREVO_USERS_LIST_ID);
  const catalogue = await check(async () => {
    if (!key) throw new ApiFailure('Clé absente');
    if (!catalogId) throw new ApiFailure('Identifiant de liste invalide');
    return list(key, catalogId);
  });
  if (!catalogue.data) return { catalogId, userId, catalogue, details: null };
  const [users, webhook, stats, marketing, lists, templates, sender] =
    await Promise.all([
      userId ? check(() => list(key, userId)) : null,
      check(() => verifyWebhook(key)),
      check(() => activity(key)),
      check(() => campaigns(key)),
      check(() => allLists(key)),
      check(() => allTemplates(key)),
      env.BREVO_SENDER_EMAIL
        ? check(async () => {
            const data = await get(key, 'senders');
            return data.senders.some(
              (s: { email: string; active: boolean }) =>
                s.email.toLowerCase() ===
                  env.BREVO_SENDER_EMAIL.toLowerCase() && s.active === true
            );
          })
        : null,
    ]);
  return {
    catalogId,
    userId,
    catalogue,
    details: { users, webhook, stats, marketing, lists, templates, sender },
  };
}
async function save(file: string, body: string) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const tmp = file + '.' + randomUUID();
  await writeFile(tmp, body, { mode: 0o600 });
  await rename(tmp, file);
}
export async function refreshBrevo() {
  const env = parse(await readFile(path.resolve('../.env.local'), 'utf8'));
  const { key, dedicated } = await keyFrom(env);
  const [supabase, brevo] = await Promise.all([
    check(() => totals(env)),
    inspectBrevo(env, key),
  ]);
  const report = {
    checkedAt: new Date().toISOString(),
    dedicated,
    cap: id(env.BREVO_DAILY_SEND_CAP ?? '250'),
    supabase,
    brevo,
  };
  await save(snapshot, JSON.stringify(report));
  return report;
}
export type Report = Awaited<ReturnType<typeof refreshBrevo>>;
export async function readBrevo(): Promise<Report | null> {
  try {
    return JSON.parse(await readFile(snapshot, 'utf8'));
  } catch {
    return null;
  }
}

// Only persist a dedicated key after Brevo confirms access to the configured list.
export async function connectDedicated(value: string) {
  const key = value.trim();
  if (!/^xkeysib-[A-Za-z0-9_-]{20,500}$/.test(key))
    return 'Format de clé API Brevo invalide.';
  const env = parse(await readFile(path.resolve('../.env.local'), 'utf8'));
  const listId = id(env.BREVO_CATALOGUE_LIST_ID ?? '3');
  if (!listId) return 'Vérifiez la liste catalogue.';
  const verified = await check(() => list(key, listId));
  if (!verified.data) return verified.error;
  await save(dedicated, key);
  return null;
}

type MailList = { id: number; name: string; total: number };
type Template = {
  id: number;
  name: string;
  active: boolean;
  subject?: string;
  intro?: string;
};
type Campaign = {
  id: number;
  name: string;
  status: string;
  recipients?: number;
  opens?: number;
  openRate?: string;
  clicks?: number;
  clickRate?: string;
  unsubscribed?: number;
  unsubRate?: string;
};
export type ConsoleSnapshot = {
  date: string;
  contacts: number;
  newContacts: number;
  sent7: number;
  deliveryRate: number;
  lists: MailList[];
  templates: Template[];
  campaigns: Campaign[];
};
export async function readConsole(): Promise<ConsoleSnapshot | null> {
  try {
    return JSON.parse(
      await readFile(path.join(directory, 'brevo-console.json'), 'utf8')
    );
  } catch {
    return null;
  }
}
async function inventory<T>(
  key: string,
  endpoint: string,
  field: string,
  pick: (item: Record<string, unknown>) => T
) {
  const items: T[] = [];
  for (let offset = 0; offset < 10000; offset += 50) {
    const response = await get(key, endpoint + '?limit=50&offset=' + offset);
    const rows = response[field];
    if (!Array.isArray(rows)) throw Error('Invalid inventory');
    items.push(...rows.map(pick));
    if (rows.length < 50 || items.length >= response.count) return items;
  }
  throw Error('Incomplete inventory');
}
function nameOf(value: unknown) {
  if (typeof value !== 'string') throw Error('Invalid name');
  return value;
}
function allLists(key: string) {
  return inventory<MailList>(key, 'contacts/lists', 'lists', (row) => ({
    id: number(row.id),
    name: nameOf(row.name),
    total: number(row.totalSubscribers),
  }));
}
function allTemplates(key: string) {
  return inventory<Template>(key, 'smtp/templates', 'templates', (row) => {
    if (typeof row.isActive !== 'boolean') throw Error('Invalid status');
    return {
      id: number(row.id),
      name: nameOf(row.name),
      active: row.isActive,
      subject: typeof row.subject === 'string' ? row.subject : undefined,
    };
  });
}
