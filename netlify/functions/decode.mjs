// The decode endpoint for Netlify, where there is no long-running server.
// Same behaviour as POST /api/decode in src/server.js, for live links only.
// APIFY_TOKEN and ANTHROPIC_API_KEY come from the site's environment variables.
import { decodePost } from '../../src/decode.js';
import { handleDecode } from '../../src/handle-decode.js';
import { scrapePost } from '../../src/scrape.js';

export default async (req) => {
  let input;
  try {
    const text = await req.text();
    if (text.length > 10_000) return Response.json({ error: 'Request is too large.' }, { status: 413 });
    input = JSON.parse(text);
  } catch {
    return Response.json({ error: 'Send JSON with a "url".' }, { status: 400 });
  }
  const { status, body } = await handleDecode(input, { scrape: scrapePost, decode: decodePost });
  return Response.json(body, { status });
};

export const config = {
  path: '/api/decode',
  method: 'POST',
};
