import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getExample, listExamples } from '../src/examples.js';
import { detectPlatform, ScrapeError } from '../src/scrape.js';
import { createApp } from '../src/server.js';
import { detectSignals } from '../src/signals.js';

const types = (signals) => signals.map((signal) => signal.type);

test('detectPlatform recognises TikTok and YouTube links', () => {
  assert.equal(detectPlatform('https://www.tiktok.com/@someone/video/123').platform, 'tiktok');
  assert.equal(detectPlatform('https://vm.tiktok.com/ZMabc/').platform, 'tiktok');
  assert.equal(detectPlatform('https://www.youtube.com/watch?v=abc').platform, 'youtube');
  assert.equal(detectPlatform('https://youtu.be/abc').platform, 'youtube');
  assert.equal(detectPlatform('  https://youtube.com/shorts/abc  ').platform, 'youtube');
});

test('detectPlatform rejects other input with a 400', () => {
  for (const bad of ['not a link', 'https://instagram.com/p/abc', 'https://nottiktok.com/x', 'javascript:alert(1)', '']) {
    assert.throws(() => detectPlatform(bad), (error) => error instanceof ScrapeError && error.status === 400, bad);
  }
});

test('the sponsored example normalises and is flagged as paid', async () => {
  const { post } = await getExample('tiktok-sponsored-skincare');
  assert.equal(post.platform, 'tiktok');
  assert.equal(post.flags.platformMarkedSponsored, true);
  assert.deepEqual(post.mentions, ['@anua_global']);
  assert.ok(post.hashtags.includes('skincareroutine'));

  const signals = detectSignals(post);
  const paid = signals.filter((signal) => signal.type === 'paid_promotion');
  assert.ok(paid.length >= 3, 'platform label, caption disclosure and brand tag');
  assert.ok(paid.some((signal) => /anzeige/i.test(signal.evidence)));
  assert.ok(types(signals).includes('professional_creator'));
  // "Green Screen" is not a beauty effect and must not be reported as one.
  assert.ok(!types(signals).includes('appearance_editing'));
});

test('the everyday example has no paid, bait or urgency signals', async () => {
  const { post } = await getExample('tiktok-everyday-skincare');
  const found = types(detectSignals(post));
  for (const type of ['paid_promotion', 'engagement_bait', 'urgency', 'appearance_editing']) {
    assert.ok(!found.includes(type), `${type} should not be detected`);
  }
});

test('the YouTube example keeps its transcript and drops self-links', async () => {
  const { post } = await getExample('youtube-product-tutorial');
  assert.equal(post.platform, 'youtube');
  assert.equal(post.durationSeconds, 174);
  assert.match(post.transcript, /welcome to Apify/);
  assert.equal(post.transcriptTruncated, false);
  assert.ok(post.links.every((link) => !/youtube\.com\/(watch|hashtag)/.test(link)));
  assert.ok(post.links.includes('https://apify.it/3TaYn3a'));
});

test('email addresses are removed but a business contact is still noted', async () => {
  const { normalizeTikTok } = await import('../src/normalize.js');
  const post = normalizeTikTok({
    text: 'collabs: hello@brand.example',
    authorMeta: { name: 'someone', signature: 'beauty 🌸\nmgmt@agency.example' },
  });
  assert.ok(!/@\w+\.example/.test(JSON.stringify(post)));
  assert.equal(post.author.hasBusinessContact, true);
  assert.ok(types(detectSignals(post)).includes('professional_creator'));
});

test('signals catch discount codes, urgency, bait and beauty filters', () => {
  const post = {
    title: null,
    caption: 'You need this serum!! Use code GLOW20 for 20% off, last chance. Comment "LINK" if you want it',
    hashtags: ['ad'],
    mentions: ['@brand'],
    links: ['https://amzn.to/abc'],
    effects: ['Bold Glamour'],
    author: { bio: '', hasBusinessContact: false, sellsProducts: false },
    flags: { platformMarkedAd: false, platformMarkedSponsored: false, hasShopProduct: false, aiGenerated: true },
  };
  const found = types(detectSignals(post));
  for (const type of ['paid_promotion', 'urgency', 'engagement_bait', 'emotional_hook', 'ai_generated', 'appearance_editing']) {
    assert.ok(found.includes(type), `${type} should be detected`);
  }
});

test('the API validates input and returns a decode for an example', async (t) => {
  const fakeDecode = async (post, { feeling }) => ({ headline: `decoded ${post.platform}`, feeling });
  const fakeScrape = async () => { throw new ScrapeError('nope', { status: 404 }); };
  // An in-memory store, so tests never write to the real usage counts.
  const { memoryStore } = await import('../src/insights.js');
  const server = createApp({ scrape: fakeScrape, decode: fakeDecode, insightsStore: memoryStore() }).listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}`;
  const post = (body) => fetch(`${base}/api/decode`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  assert.equal((await post({})).status, 400);
  assert.equal((await post({ exampleId: 'tiktok-sponsored-skincare', feeling: 'sad' })).status, 400);
  assert.equal((await post({ exampleId: 'missing' })).status, 404);
  assert.equal((await post({ url: 'https://www.tiktok.com/@a/video/1' })).status, 404);

  const ok = await post({ exampleId: 'tiktok-sponsored-skincare', feeling: 'not_pretty_enough' });
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.source, 'example');
  assert.equal(body.decode.headline, 'decoded tiktok');
  assert.equal(body.decode.feeling, 'not_pretty_enough');
  assert.equal(body.post.flags.platformMarkedSponsored, true);

  const examples = await (await fetch(`${base}/api/examples`)).json();
  assert.equal(examples.length, (await listExamples()).length);
});

test('insights: events, feedback and the private summary', async () => {
  const { memoryStore, recordEvent, recordFeedback, readInsights, recordDecode, decodeLimitReached } = await import('../src/insights.js');
  const store = memoryStore();
  const now = new Date('2026-12-14T10:00:00Z');
  const at = { now };

  assert.equal((await recordEvent({ name: 'visit', from: 'NoSurf' }, store, at)).status, 200);
  assert.equal((await recordEvent({ name: 'reset_started', from: 'nosurf' }, store, at)).status, 200);
  assert.equal((await recordEvent({ name: 'reset_finished', from: 'nosurf', before: 7, after: 4 }, store, at)).status, 200);
  assert.equal((await recordEvent({ name: 'reset_finished', from: 'https://evil.example/?x', before: 5, after: 6 }, store, at)).status, 200);
  assert.equal((await recordEvent({ name: 'made_up' }, store, at)).status, 400);

  const id = '3f2b8c1e-0d4a-4b6f-9a1c-2e5d7f8a9b0c';
  assert.equal((await recordFeedback({ id, helped: 'yes' }, store, at)).status, 200);
  // The same id again replaces the first record; the email is stripped.
  assert.equal((await recordFeedback({ id, helped: 'yes', note: 'It helped. Write to me at someone@example.com', before: 7, after: 4 }, store, at)).status, 200);
  assert.equal((await recordFeedback({ id, helped: 'maybe' }, store, at)).status, 400);
  assert.equal((await recordFeedback({ id: 'not-an-id', helped: 'no' }, store, at)).status, 400);

  await recordDecode(store, true, at);
  await recordDecode(store, false, at);
  assert.equal(await decodeLimitReached(store, { now, limit: 3 }), false);
  assert.equal(await decodeLimitReached(store, { now, limit: 2 }), true);

  // Switched off without a key, refused with the wrong one.
  assert.equal((await readInsights({ authorization: 'Bearer x' }, store, { now, key: '' })).status, 503);
  assert.equal((await readInsights({ authorization: 'Bearer wrong' }, store, { now, key: 'right-key' })).status, 401);

  const { status, body } = await readInsights({ authorization: 'Bearer right-key', days: 7 }, store, { now, key: 'right-key' });
  assert.equal(status, 200);
  assert.deepEqual(body.totals, { visit: 1, reset_started: 1, reset_finished: 2, decode_ok: 1, decode_failed: 1 });
  assert.deepEqual(body.bySource.nosurf, { visit: 1, reset_started: 1, reset_finished: 1 });
  assert.deepEqual(body.bySource.direct, { reset_finished: 1 });
  assert.deepEqual(body.shift, { resets: 2, settled: 1, same: 0, stirred: 1 });
  assert.equal(body.averageShift, 1);
  assert.deepEqual(body.feedback, { yes: 1, a_little: 0, no: 0 });
  assert.equal(body.notes.length, 1);
  assert.equal(body.notes[0].note, 'It helped. Write to me at [email removed]');
});

test('server: a visitor is slowed down after 4 live decodes, and the daily ceiling holds', async () => {
  const { memoryStore, recordDecode } = await import('../src/insights.js');
  const { createApp } = await import('../src/server.js');
  const fakes = { scrape: async () => ({ platform: 'tiktok' }), decode: async () => ({ headline: 'ok' }) };
  const post = (port, body) => fetch(`http://127.0.0.1:${port}/api/decode`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  let server = createApp({ ...fakes, insightsStore: memoryStore() }).listen(0);
  try {
    const { port } = server.address();
    const statuses = [];
    for (let i = 0; i < 5; i += 1) statuses.push((await post(port, { url: 'https://www.tiktok.com/@a/video/1' })).status);
    assert.deepEqual(statuses, [200, 200, 200, 200, 429]);
  } finally {
    server.close();
  }

  const full = memoryStore();
  for (let i = 0; i < 150; i += 1) await recordDecode(full, true);
  server = createApp({ ...fakes, insightsStore: full }).listen(0);
  try {
    const response = await post(server.address().port, { url: 'https://www.tiktok.com/@a/video/1' });
    assert.equal(response.status, 429);
    assert.match((await response.json()).error, /back tomorrow/);
  } finally {
    server.close();
  }
});
