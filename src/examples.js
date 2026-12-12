import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeTikTok, normalizeYouTube } from './normalize.js';

// Example posts scraped ahead of time, so the app can be shown without waiting
// on (or depending on) a live scrape.
const FIXTURES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');
const NORMALIZERS = { tiktok: normalizeTikTok, youtube: normalizeYouTube };

let cache;

async function loadExamples() {
  if (cache) return cache;
  const files = (await readdir(FIXTURES_DIR)).filter((file) => file.endsWith('.json')).sort();
  const examples = new Map();
  for (const file of files) {
    const fixture = JSON.parse(await readFile(path.join(FIXTURES_DIR, file), 'utf8'));
    examples.set(fixture.id, {
      id: fixture.id,
      label: fixture.label,
      platform: fixture.platform,
      post: NORMALIZERS[fixture.platform](fixture.raw),
    });
  }
  cache = examples;
  return cache;
}

export async function listExamples() {
  return [...(await loadExamples()).values()].map(({ id, label, platform, post }) => ({ id, label, platform, url: post.url }));
}

export async function getExample(id) {
  return (await loadExamples()).get(id) ?? null;
}
