import { ApifyClient } from 'apify-client';
import { normalizeTikTok, normalizeYouTube } from './normalize.js';

// Both Actors were tested on 12 December 2026: one post in about 13 seconds.
const ACTORS = {
  tiktok: {
    id: 'clockworks/tiktok-video-scraper',
    input: (url) => ({ postURLs: [url], downloadSubtitlesOptions: 'DOWNLOAD_SUBTITLES' }),
    normalize: normalizeTikTok,
  },
  youtube: {
    id: 'streamers/youtube-scraper',
    input: (url) => ({
      startUrls: [{ url }],
      maxResults: 1,
      transcriptionAndSubtitle: 'ALWAYS_SUBTITLES',
      subtitlesLanguage: 'en',
      subtitlesFormat: 'plaintext',
    }),
    normalize: normalizeYouTube,
  },
};

const HOSTS = {
  tiktok: /(^|\.)tiktok\.com$/,
  youtube: /(^|\.)(youtube\.com|youtu\.be)$/,
};

// An error the caller can show to the person who pasted the link.
export class ScrapeError extends Error {
  constructor(message, { status = 502, cause } = {}) {
    super(message, { cause });
    this.name = 'ScrapeError';
    this.status = status;
  }
}

export function detectPlatform(rawUrl) {
  let url;
  try {
    url = new URL(String(rawUrl).trim());
  } catch {
    throw new ScrapeError('That does not look like a link. Paste the full link to a TikTok or YouTube post.', { status: 400 });
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new ScrapeError('Paste a web link that starts with https://.', { status: 400 });
  }
  const host = url.hostname.toLowerCase();
  const platform = Object.keys(HOSTS).find((name) => HOSTS[name].test(host));
  if (!platform) {
    throw new ScrapeError('Only TikTok and YouTube links are supported right now.', { status: 400 });
  }
  return { platform, url: url.toString() };
}

export async function scrapePost(rawUrl, { token = process.env.APIFY_TOKEN, waitSecs = 90 } = {}) {
  const { platform, url } = detectPlatform(rawUrl);
  if (!token) {
    throw new ScrapeError('APIFY_TOKEN is not set, so live links cannot be scraped. Add it to .env.', { status: 500 });
  }

  const actor = ACTORS[platform];
  const client = new ApifyClient({ token });

  let run;
  try {
    // log: null stops the client from streaming the Actor's own log to stdout.
    run = await client.actor(actor.id).call(actor.input(url), { waitSecs, log: null });
  } catch (cause) {
    throw new ScrapeError('The scraper could not be started. Check the Apify token and account credit.', { cause });
  }
  if (run.status !== 'SUCCEEDED') {
    throw new ScrapeError(`The scraper did not finish (status: ${run.status}). Try again or use an example post.`);
  }

  const { items } = await client.dataset(run.defaultDatasetId).listItems({ limit: 1 });
  const item = items[0];
  // No item means nothing was scraped. The error-field check is defensive: it
  // has not been observed in testing, only successful runs have.
  if (!item || item.error || item.errorCode) {
    throw new ScrapeError('That post could not be read. It may be private, deleted or region-locked.', { status: 404 });
  }

  return actor.normalize(item);
}
