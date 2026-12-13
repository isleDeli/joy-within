import { DecodeError, FEELINGS } from './decode.js';
import { ScrapeError } from './scrape.js';

// The decode request, independent of any web framework, so the Express server
// and the Netlify Function share one implementation.
// Input: { url } for a live post or { exampleId } for a cached one, plus an
// optional { feeling }. Returns { status, body }.
export async function handleDecode(input, { scrape, decode, getExample = null }) {
  const { url, exampleId, feeling = null } = input ?? {};

  if (feeling !== null && !Object.hasOwn(FEELINGS, feeling)) {
    return { status: 400, body: { error: `Unknown feeling. Use one of: ${Object.keys(FEELINGS).join(', ')}.` } };
  }
  if (!url && !exampleId) {
    return { status: 400, body: { error: 'Send a "url" to a TikTok or YouTube post, or an "exampleId".' } };
  }
  if (exampleId && !getExample) {
    return { status: 400, body: { error: 'Example posts are not available here. Send a "url".' } };
  }

  try {
    const started = Date.now();
    let post;
    let source;
    if (exampleId) {
      const example = await getExample(String(exampleId));
      if (!example) return { status: 404, body: { error: 'No example post with that id.' } };
      post = example.post;
      source = 'example';
    } else {
      post = await scrape(String(url));
      source = 'live';
    }
    const scrapedAt = Date.now();

    const decoded = await decode(post, { feeling });
    return {
      status: 200,
      body: {
        source,
        feeling,
        post,
        decode: decoded,
        timings: { scrapeMs: scrapedAt - started, decodeMs: Date.now() - scrapedAt },
      },
    };
  } catch (error) {
    if (error instanceof ScrapeError || error instanceof DecodeError) {
      if (error.status >= 500) console.error(error.name, error.message, error.cause ?? '');
      return { status: error.status, body: { error: error.message } };
    }
    console.error(error);
    return { status: 500, body: { error: 'Something went wrong. Try again.' } };
  }
}
