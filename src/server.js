import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { decodePost, DecodeError, FEELINGS } from './decode.js';
import { getExample, listExamples } from './examples.js';
import { scrapePost, ScrapeError } from './scrape.js';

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
    const { url, exampleId, feeling = null } = req.body ?? {};

    if (feeling !== null && !Object.hasOwn(FEELINGS, feeling)) {
      return res.status(400).json({ error: `Unknown feeling. Use one of: ${Object.keys(FEELINGS).join(', ')}.` });
    }
    if (!url && !exampleId) {
      return res.status(400).json({ error: 'Send a "url" to a TikTok or YouTube post, or an "exampleId".' });
    }

    try {
      const started = Date.now();
      let post;
      let source;
      if (exampleId) {
        const example = await getExample(String(exampleId));
        if (!example) return res.status(404).json({ error: 'No example post with that id.' });
        post = example.post;
        source = 'example';
      } else {
        post = await scrape(String(url));
        source = 'live';
      }
      const scrapedAt = Date.now();

      const decoded = await decode(post, { feeling });
      res.json({
        source,
        feeling,
        post,
        decode: decoded,
        timings: { scrapeMs: scrapedAt - started, decodeMs: Date.now() - scrapedAt },
      });
    } catch (error) {
      if (error instanceof ScrapeError || error instanceof DecodeError) {
        if (error.status >= 500) console.error(error.name, error.message, error.cause ?? '');
        return res.status(error.status).json({ error: error.message });
      }
      console.error(error);
      res.status(500).json({ error: 'Something went wrong. Try again.' });
    }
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
