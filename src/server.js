import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { decodePost, FEELINGS } from './decode.js';
import { getExample, listExamples } from './examples.js';
import { handleDecode } from './handle-decode.js';
import { scrapePost } from './scrape.js';

export function createApp({ scrape = scrapePost, decode = decodePost } = {}) {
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
  app.post('/api/decode', async (req, res) => {
    const { status, body } = await handleDecode(req.body, { scrape, decode, getExample });
    res.status(status).json(body);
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
