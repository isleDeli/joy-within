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

Design stage. No app code yet.

## Documents

- [Design document](docs/design-document.md): audience, user flow, decode signals, tech stack, three-hour build plan, safety, demo script, and open questions.

## Planned stack

- One web page (Next.js or plain HTML)
- Apify for scraping the post: `clockworks/tiktok-video-scraper` for TikTok and `streamers/youtube-scraper` for YouTube, both tested
- Claude for the analysis
- Browser local storage for kept rituals
