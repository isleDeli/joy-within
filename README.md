# Joy Within

Paste the post that made you feel bad. Joy Within shows you how it was built to do that, then helps you be kinder to yourself.

Joy Within is a hackathon project: a web app for young adults that connects media literacy to self-love. The feed says that changing your outside will make you happy. Joy Within says the opposite: being loving and kind to yourself inside is what shows on the outside, and small repeated rituals are what build it.

## How it works

1. **Paste** a TikTok or YouTube link and tap how the post made you feel.
2. **Ground:** a 10 to 15 second pause to settle your body before any analysis.
3. **See it:** the app explains what the post is doing, such as a paid ad, engagement bait, or a highlight reel.
4. **Turn inward:** a short self-compassion reframe matched to the feeling, read while humming softly on the exhale.
5. **Devote:** one ritual under two minutes, built on soothing touch, breath and warmth, that you can keep.
6. **My rituals:** a list of kept rituals with a running total of moments of self-devotion that never resets.

## Status

The backend works: it scrapes a TikTok or YouTube link and decodes the post. There is no front end yet, and the reframe and ritual steps are not built.

## Run the backend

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
4. `src/decode.js` sends the post and those signals to Claude, which returns the tactics it can back with quoted evidence. A post with nothing manipulative in it gets an honest "nothing here" result.

## Documents

- [Design document](docs/design-document.md): audience, user flow, decode signals, tech stack, three-hour build plan, safety, demo script, and open questions.

## Planned stack

- One web page (Next.js or plain HTML)
- Apify for scraping the post: `clockworks/tiktok-video-scraper` for TikTok and `streamers/youtube-scraper` for YouTube, both tested
- Claude for the analysis
- Browser local storage for kept rituals
