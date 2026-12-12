// Try the backend from the terminal.
//   npm run decode -- <link or example id> [feeling] [--scrape-only]
import { decodePost, FEELINGS } from '../src/decode.js';
import { getExample, listExamples } from '../src/examples.js';
import { scrapePost } from '../src/scrape.js';
import { detectSignals } from '../src/signals.js';

const args = process.argv.slice(2);
const scrapeOnly = args.includes('--scrape-only');
const [target, feeling = null] = args.filter((arg) => !arg.startsWith('--'));

if (!target) {
  console.log('Usage: npm run decode -- <link or example id> [feeling] [--scrape-only]\n');
  console.log('Example ids:');
  for (const example of await listExamples()) console.log(`  ${example.id}  (${example.label})`);
  console.log(`\nFeelings: ${Object.keys(FEELINGS).join(', ')}`);
  process.exit(1);
}
if (feeling && !Object.hasOwn(FEELINGS, feeling)) {
  console.error(`Unknown feeling "${feeling}". Use one of: ${Object.keys(FEELINGS).join(', ')}`);
  process.exit(1);
}

try {
  const started = Date.now();
  const example = await getExample(target);
  const post = example ? example.post : await scrapePost(target);
  console.error(`Post loaded (${example ? 'example' : 'live scrape'}) in ${Date.now() - started} ms`);

  if (scrapeOnly) {
    console.log(JSON.stringify({ post, signals: detectSignals(post) }, null, 2));
  } else {
    const decodeStarted = Date.now();
    const decoded = await decodePost(post, { feeling });
    console.error(`Decoded in ${Date.now() - decodeStarted} ms`);
    console.log(JSON.stringify(decoded, null, 2));
  }
} catch (error) {
  console.error(`${error.name}: ${error.message}`);
  process.exit(1);
}
