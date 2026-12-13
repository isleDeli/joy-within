# Changelog

## v3.1: decode a post
- New "Decode a post" section (sidebar, plus a paste box at the top of Today): paste a TikTok or YouTube link and see the breakdown from the real backend (`POST /api/decode`): headline, how engineered it is, what it plays on, each tactic with its quoted evidence, and a fairness note.
- A grounding pause with the 3 cm a second glow while the post loads.
- Then three guided steps: how it feels (feeling words, own words, strength), what it says about you (old story and a kinder truth), and a journal entry with prompts.
- Saved as a new `decode` journal entry; the Journal gets a Decodes filter, and Progress counts their old stories.
- Saved example posts from `GET /api/examples` (Express only; on Netlify a labelled sample takes their place). When no decode endpoint exists at all, a labelled sample breakdown keeps the demo working; a timeout shows a real error instead.

## v3: the app
- Split into a landing page and a real web app with a dashboard (Today, Find a ritual, Journal, Progress, Settings).
- Guest setup in three taps, with no login wall and no Continue buttons: tap an option or type and press Enter.
- Find a ritual: type what's stressing you and get one ritual of two minutes or less, with crisis support when needed.
- Journal composer with prompts, plus quick joy logging and a daily joy anchor.
- Optional post decode inside the reset, shown at the belief-shift step.
- "Why this helps" research notes on each step, and a science section on the landing page.
- Backend contract (`API.md`) so the frontend switches from browser storage to the API with one line.
- Demo tools: restart from the beginning, fill a sample week.

## v2: the reset
- Five-step, three-minute reset: pause, gentle touch at 3 cm a second, warm breath, belief shift, log one joy.
- Safety check with crisis resources, a trigger picker and a 60-day practice tracker.

## v1: the landing page
- Golden-hour photo hero generated with ElevenLabs, with a scroll-driven example of a post being decoded.
- Phone demo: pick a post and a feeling, see how the post was built, get a reframe and a ritual.
