import { randomUUID, timingSafeEqual } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

// Anonymous usage counts and feedback, so we can see whether Joy Within helps.
//
// What is recorded: which step happened (a visit, a reset started or finished,
// a decode), which link the person arrived from (?from=…), the before and
// after numbers of a reset, and feedback the person chooses to send.
// What is never recorded: names, IP addresses, the links people paste, or
// anything they write in a reset or journal.
//
// Every event is one tiny record whose key holds all of its data, e.g.
//   events/2026-12-14/reset_finished/nosurf/6-4/<id>
// so counting is a key listing and two visitors can never overwrite each other.

export const EVENTS = ['visit', 'app_open', 'reset_started', 'reset_finished'];
export const HELPED = ['yes', 'a_little', 'no'];
const NOTE_MAX = 500;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const day = (date) => date.toISOString().slice(0, 10);
// Where the visitor came from: the ?from= value on the link they followed.
const cleanSource = (from) => (/^[a-z0-9_-]{1,24}$/.test(String(from ?? '').toLowerCase()) ? String(from).toLowerCase() : 'direct');
const cleanLevel = (n) => (Number.isInteger(n) && n >= 0 && n <= 10 ? String(n) : 'x');

// Stores: { put(key, value), get(key), list(prefix) -> keys }.
export function memoryStore() {
  const data = new Map();
  return {
    put: async (key, value) => void data.set(key, value),
    get: async (key) => data.get(key) ?? null,
    list: async (prefix) => [...data.keys()].filter((key) => key.startsWith(prefix)),
  };
}

// For `npm start` on your own computer: one JSON file, ignored by git.
export function fileStore(file) {
  const load = async () => {
    try {
      return JSON.parse(await readFile(file, 'utf8'));
    } catch {
      return {};
    }
  };
  let queue = Promise.resolve();
  return {
    put: (key, value) =>
      (queue = queue.then(async () => {
        const all = await load();
        all[key] = value;
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(file, JSON.stringify(all, null, 1));
      })),
    get: async (key) => (await load())[key] ?? null,
    list: async (prefix) => Object.keys(await load()).filter((key) => key.startsWith(prefix)),
  };
}

// POST /api/event  { name, from?, before?, after? }
export async function recordEvent(input, store, { now = new Date() } = {}) {
  const { name, from, before, after } = input ?? {};
  if (!EVENTS.includes(name)) return { status: 400, body: { error: 'Unknown event.' } };
  const levels = name === 'reset_finished' ? `${cleanLevel(before)}-${cleanLevel(after)}` : 'x-x';
  await store.put(`events/${day(now)}/${name}/${cleanSource(from)}/${levels}/${randomUUID()}`, 1);
  return { status: 200, body: { ok: true } };
}

// POST /api/feedback  { id, helped, note?, from?, before?, after? }
// Sending again with the same id replaces the earlier record, so a note can be
// added after the first tap without counting the person twice.
export async function recordFeedback(input, store, { now = new Date() } = {}) {
  const { id, helped, note = '', from, before, after } = input ?? {};
  if (!HELPED.includes(helped)) return { status: 400, body: { error: `"helped" must be one of: ${HELPED.join(', ')}.` } };
  if (!UUID.test(String(id ?? ''))) return { status: 400, body: { error: 'Send an "id".' } };
  const text = String(note ?? '').replace(EMAIL, '[email removed]').trim().slice(0, NOTE_MAX);
  await store.put(`feedback/${day(now)}/${helped}/${cleanSource(from)}/${String(id).toLowerCase()}`, {
    note: text,
    before: cleanLevel(before),
    after: cleanLevel(after),
    at: now.toISOString(),
  });
  return { status: 200, body: { ok: true } };
}

// The decode costs money on every call, so there is a ceiling per day across
// all visitors (DECODE_DAILY_LIMIT, 150 unless set). Returns true when reached.
export async function decodeLimitReached(store, { now = new Date(), limit = Number(process.env.DECODE_DAILY_LIMIT) || 150 } = {}) {
  return (await store.list(`events/${day(now)}/decode_live/`)).length >= limit;
}
export async function recordDecode(store, ok, { now = new Date() } = {}) {
  await store.put(`events/${day(now)}/decode_live/${ok ? 'ok' : 'failed'}/x-x/${randomUUID()}`, 1);
}
export const DECODE_LIMIT_MESSAGE = 'Joy Within has decoded as many posts as it can today. You can still do the reset without a link, and decoding will be back tomorrow.';

function keyMatches(given, expected) {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(String(expected ?? ''));
  return a.length === b.length && timingSafeEqual(a, b);
}

// GET /api/insights?days=14  with header  Authorization: Bearer <INSIGHTS_KEY>
export async function readInsights({ authorization, days = 14 }, store, { now = new Date(), key = process.env.INSIGHTS_KEY } = {}) {
  if (!key) return { status: 503, body: { error: 'Set INSIGHTS_KEY in the environment to turn this page on.' } };
  if (!keyMatches(String(authorization ?? '').replace(/^Bearer\s+/i, ''), key)) {
    return { status: 401, body: { error: 'That key is not right.' } };
  }
  const span = Math.min(Math.max(Number(days) || 14, 1), 90);
  const dates = Array.from({ length: span }, (_, i) => day(new Date(now.getTime() - i * 86_400_000)));

  const byDay = [];
  const bySource = {};
  const totals = {};
  const shift = { resets: 0, settled: 0, same: 0, stirred: 0, sum: 0 };
  for (const date of dates) {
    const counts = {};
    for (const eventKey of await store.list(`events/${date}/`)) {
      const [, , name, source, levels] = eventKey.split('/');
      const label = name === 'decode_live' ? `decode_${source}` : name;
      counts[label] = (counts[label] ?? 0) + 1;
      totals[label] = (totals[label] ?? 0) + 1;
      if (name !== 'decode_live') {
        bySource[source] ??= {};
        bySource[source][name] = (bySource[source][name] ?? 0) + 1;
      }
      const [before, after] = levels.split('-').map(Number);
      if (name === 'reset_finished' && Number.isFinite(before) && Number.isFinite(after)) {
        shift.resets += 1;
        shift.sum += before - after;
        shift[before > after ? 'settled' : before === after ? 'same' : 'stirred'] += 1;
      }
    }
    byDay.push({ date, counts });
  }

  const feedback = { yes: 0, a_little: 0, no: 0 };
  const notes = [];
  for (const date of dates) {
    for (const feedbackKey of await store.list(`feedback/${date}/`)) {
      const [, , helped, source] = feedbackKey.split('/');
      feedback[helped] = (feedback[helped] ?? 0) + 1;
      const record = await store.get(feedbackKey);
      if (record?.note) notes.push({ date, helped, from: source, before: record.before, after: record.after, note: record.note });
    }
  }

  return {
    status: 200,
    body: {
      days: span,
      totals,
      averageShift: shift.resets ? Number((shift.sum / shift.resets).toFixed(2)) : null,
      shift: { resets: shift.resets, settled: shift.settled, same: shift.same, stirred: shift.stirred },
      bySource,
      byDay,
      feedback,
      notes: notes.slice(0, 100),
    },
  };
}
