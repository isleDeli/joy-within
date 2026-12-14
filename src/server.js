import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { decodePost, FEELINGS } from './decode.js';
import { getExample, listExamples } from './examples.js';
import { handleDecode } from './handle-decode.js';
import {
  DECODE_LIMIT_MESSAGE,
  decodeLimitReached,
  fileStore,
  readInsights,
  recordDecode,
  recordEvent,
  recordFeedback,
} from './insights.js';
import { scrapePost } from './scrape.js';

export function createApp({ scrape = scrapePost, decode = decodePost, insightsStore, insightsKey } = {}) {
  const app = express();
  app.use(express.json({ limit: '10kb' }));
  // The landing page and web app at /, and a plain page for testing the API at /dev.
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  app.use(express.static(path.join(root, 'frontend')));
  app.use('/dev', express.static(path.join(root, 'public')));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      liveScraping: Boolean(process.env.APIFY_TOKEN),
      decoder: Boolean(process.env.ANTHROPIC_API_KEY),
    });
  });

  app.get('/api/feelings', (_req, res) => {
    res.json(Object.entries(FEELINGS).map(([id, label]) => ({ id, label })));
  });

  app.get('/api/examples', async (_req, res) => {
    res.json(await listExamples());
  });

  // Body: { url } for a live post or { exampleId } for a cached one, plus an
  // optional { feeling }. Returns the normalised post and its decode.
  // Live decodes cost money, so each visitor gets 4 every 3 minutes and there
  // is a ceiling per day across everyone. Example posts are not limited.
  const store = insightsStore ?? fileStore(path.join(root, 'data', 'insights.json'));
  const recent = new Map();
  const tooFast = (ip) => {
    const cutoff = Date.now() - 180_000;
    const times = (recent.get(ip) ?? []).filter((time) => time > cutoff);
    if (times.length >= 4) return true;
    recent.set(ip, [...times, Date.now()]);
    return false;
  };
  app.post('/api/decode', async (req, res) => {
    const live = Boolean(req.body?.url);
    if (live && tooFast(req.ip)) {
      return res.status(429).json({ error: 'That is a lot of posts in a few minutes. Take a breath and try again shortly.' });
    }
    if (live && (await decodeLimitReached(store))) return res.status(429).json({ error: DECODE_LIMIT_MESSAGE });
    const { status, body } = await handleDecode(req.body, { scrape, decode, getExample });
    if (live && status !== 400) await recordDecode(store, status === 200);
    res.status(status).json(body);
  });

  // Anonymous usage counts and feedback (see src/insights.js for what is kept).
  app.post('/api/event', async (req, res) => {
    const { status, body } = await recordEvent(req.body, store);
    res.status(status).json(body);
  });
  app.post('/api/feedback', async (req, res) => {
    const { status, body } = await recordFeedback(req.body, store);
    res.status(status).json(body);
  });
  app.get('/api/insights', async (req, res) => {
    const { status, body } = await readInsights(
      { authorization: req.get('authorization'), days: req.query.days },
      store,
      insightsKey ? { key: insightsKey } : {},
    );
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  return app;
}

// Start listening only when run directly (not when imported by tests).
if (import.meta.main) {
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () => {
    console.log(`Joy Within API listening on http://localhost:${port}`);
    if (!process.env.APIFY_TOKEN) console.log('  APIFY_TOKEN is not set: only example posts can be decoded.');
    if (!process.env.ANTHROPIC_API_KEY) console.log('  ANTHROPIC_API_KEY is not set: decoding will fail until it is added to .env.');
  });
}
