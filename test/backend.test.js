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
  const server = createApp({ scrape: fakeScrape, decode: fakeDecode }).listen(0);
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
