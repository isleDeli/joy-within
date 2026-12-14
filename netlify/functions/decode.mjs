// The decode endpoint for Netlify, where there is no long-running server.
// Same behaviour as POST /api/decode in src/server.js, for live links only.
// APIFY_TOKEN and ANTHROPIC_API_KEY come from the site's environment variables.
import { decodePost } from '../../src/decode.js';
import { handleDecode } from '../../src/handle-decode.js';
import { DECODE_LIMIT_MESSAGE, decodeLimitReached, recordDecode } from '../../src/insights.js';
import { scrapePost } from '../../src/scrape.js';
import { blobStore } from './insights.mjs';

export default async (req) => {
  let input;
  try {
    const text = await req.text();
    if (text.length > 10_000) return Response.json({ error: 'Request is too large.' }, { status: 413 });
    input = JSON.parse(text);
  } catch {
    return Response.json({ error: 'Send JSON with a "url".' }, { status: 400 });
  }
  // Each decode spends Apify and Claude credit, so there is a ceiling per day
  // across all visitors. If the count cannot be read, the decode still runs.
  let store = null;
  try {
    store = blobStore();
    if (await decodeLimitReached(store)) return Response.json({ error: DECODE_LIMIT_MESSAGE }, { status: 429 });
  } catch (error) {
    console.error('decode limit check failed', error);
    store = null;
  }
  const { status, body } = await handleDecode(input, { scrape: scrapePost, decode: decodePost });
  if (store && status !== 400) await recordDecode(store, status === 200).catch((error) => console.error(error));
  return Response.json(body, { status });
};

export const config = {
  path: '/api/decode',
  method: 'POST',
  // At most 4 decodes per visitor every 3 minutes.
  rateLimit: { windowLimit: 4, windowSize: 180, aggregateBy: ['ip', 'domain'] },
};
