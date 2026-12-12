# Joy Within

When a post makes you feel less, Joy Within helps you notice what it did to your body, settle it with touch and breath, and choose a kinder story. Built for young adults who scroll and compare.

Made for Merry Shipmas 2026 (Open Build).

## What's here

| Path | What it is |
|---|---|
| `index.html` | Landing page: photo hero, scroll-driven example breakdown, the five-step reset, the science, dashboard preview |
| `app.html` | The web app: guest setup, Today dashboard, Find a ritual, the three-minute reset, Journal, Progress, Settings, crisis support, demo tools |
| `API.md` | The backend contract the app expects (endpoints and data shapes) |
| `versions/v1/` | v1: landing page with the decode demo |
| `versions/v2/` | v2: the reset protocol and the practice tracker on one page |
| `assets/` | The hero photo source files (the pages embed it, so they don't need these to run) |

Both pages are single, self-contained HTML files. No build step, no dependencies. Fonts load from Google Fonts.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy

Any static host works. With Vercel:

```bash
npx vercel --prod
```

Netlify, Cloudflare Pages or GitHub Pages also work: point them at the repo root with no build command.

## Connect the backend

The app keeps data in the browser (guest mode) until a backend is set. In `app.html`, find:

```js
const API_BASE='';
```

Set it to the backend URL. Every save and load then goes over HTTP using the endpoints in `API.md`, including `POST /decode` (Apify scrape plus a Claude call) and `POST /ritual` (pick a ritual for what the user typed).

Guest mode must keep working with no login wall.

## Before submitting

1. In `index.html` and `app.html`, uncomment the Merry Shipmas `/u.js` line just above `</body>` and put in your project slug.
2. Hide or remove the Demo tools box in `app.html` for real users (search for `class="demo"` and `Demo tools`).

## Demo tips

- `app.html#restart` wipes the demo and opens the welcome screen.
- Demo tools → Fill a sample week adds six days of resets, joys and journal entries so Progress has something to show.

## Safety

Joy Within is a self-care tool, not therapy or a substitute for professional care. "Get help now" is reachable from every screen, and the ritual finder shows crisis support when what someone types suggests they may not be safe (988 Suicide & Crisis Lifeline in the US).
