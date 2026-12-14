// Anonymous usage counts, feedback, and the private results for Netlify,
// stored in Netlify Blobs. Same behaviour as the matching routes in src/server.js.
import { getStore } from '@netlify/blobs';
import { readInsights, recordEvent, recordFeedback } from '../../src/insights.js';

export function blobStore() {
  const blobs = getStore({ name: 'insights', consistency: 'strong' });
  return {
    put: (key, value) => blobs.setJSON(key, value),
    get: (key) => blobs.get(key, { type: 'json' }),
    list: async (prefix) => (await blobs.list({ prefix })).blobs.map((blob) => blob.key),
  };
}

export default async (req) => {
  const url = new URL(req.url);
  try {
    if (req.method === 'GET' && url.pathname === '/api/insights') {
      const result = await readInsights(
        { authorization: req.headers.get('authorization'), days: url.searchParams.get('days') },
        blobStore(),
      );
      return Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
    }
    if (req.method === 'POST' && (url.pathname === '/api/event' || url.pathname === '/api/feedback')) {
      const text = await req.text();
      if (text.length > 2000) return Response.json({ error: 'Request is too large.' }, { status: 413 });
      let input;
      try {
        input = JSON.parse(text);
      } catch {
        return Response.json({ error: 'Send JSON.' }, { status: 400 });
      }
      const result = await (url.pathname === '/api/event' ? recordEvent : recordFeedback)(input, blobStore());
      return Response.json(result.body, { status: result.status });
    }
    return Response.json({ error: 'Not found.' }, { status: 404 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
};

export const config = {
  path: ['/api/event', '/api/feedback', '/api/insights'],
  // At most 40 of these per visitor per minute.
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
