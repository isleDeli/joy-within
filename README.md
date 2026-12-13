# Joy Within

Paste the post that made you feel bad. Joy Within shows you how it was built to do that, then helps you be kinder to yourself.

Joy Within is a hackathon project: a web app for young adults that connects media literacy to self-love. The feed says that changing your outside will make you happy. Joy Within says the opposite: being loving and kind to yourself inside is what shows on the outside, and small repeated rituals are what build it.

## How it works

The app is built around a three-minute reset.

1. **Pause:** put the phone down and rate the feeling. Optionally paste a TikTok or YouTube link and tap how the post made you feel.
2. **Gentle touch:** slow, light stroking to settle the body.
3. **Warm breath:** hands on heart and belly, in for 4 and out for 8.
4. **Belief shift:** see what the post was doing, in its own quoted words, with a tip for spotting each tactic next time and one question to carry with you. Then name the old story it woke up and write what is true about you.
5. **Log one joy:** rate the feeling again and record one small joy.

Around the reset there is a ritual finder, a journal, and a progress view of calm days.

## Status

Working locally: the landing page, the app, and the scrape and decode of a pasted TikTok or YouTube link inside the reset. The app keeps the profile, journal and rituals in the browser; the backend only does the decode. It is not deployed yet.

## Run it

Needs Node 24 or later.

```bash
npm install
```

```bash
cp .env.example .env
```

Fill in `APIFY_TOKEN` and `ANTHROPIC_API_KEY` in `.env`, then:

```bash
npm start
```

Then open http://localhost:3000 for the landing page and http://localhost:3000/app.html for the app. Inside the app's reset, a pasted TikTok or YouTube link is scraped and decoded by this backend; everything else the app saves stays in the browser. A plain page for testing the API alone is at http://localhost:3000/dev.

| Request | What it does |
| --- | --- |
| `GET /api/health` | Says whether the two keys are set |
| `GET /api/examples` | Lists the cached example posts |
| `GET /api/feelings` | Lists the feelings a user can pick |
| `POST /api/decode` | Body `{ "url": "<TikTok or YouTube link>", "feeling": "not_pretty_enough" }` or `{ "exampleId": "tiktok-sponsored-skincare" }`. Returns the post and its decode. `feeling` is optional. |

To try it from the terminal:

```bash
npm run decode -- tiktok-sponsored-skincare not_pretty_enough
```

Replace the example id with a real link to scrape live. Add `--scrape-only` to see the scraped post and detected signals without calling Claude. Run the tests with `npm test`.

### How the decode works

1. `src/scrape.js` picks the Apify Actor from the link and runs it.
2. `src/normalize.js` turns the result into one post shape for both platforms.
3. `src/signals.js` reads facts straight off the post: sponsorship labels, disclosure tags, discount codes, urgency wording, engagement bait, beauty effects.
4. `src/decode.js` sends the post and those signals to Claude, which returns the tactics it can back with quoted evidence, a "spot it next time" tip for each, and one question to carry. A post with nothing manipulative in it gets an honest "nothing here" result.

Email addresses are stripped from scraped text, and the decode does not repeat the creator's handle.

## Documents

- [Design document](docs/design-document.md): audience, user flow, the decode, tech stack, build status, safety, demo script, and open questions.
- [Front end notes](frontend/README.md) and [changelog](frontend/CHANGELOG.md).

## Stack

- Front end: two self-contained HTML files in `frontend/`, served by the backend
- Backend: Node and Express in `src/`
- Apify for scraping the post: `clockworks/tiktok-video-scraper` for TikTok and `streamers/youtube-scraper` for YouTube
- Claude for the decode
- Browser local storage for the profile, journal and progress
