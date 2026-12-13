# Joy Within design document

As of 12 December 2026

## Overview

Joy Within is a web app for young adults. When a post makes them feel bad about themselves, it walks them through a three-minute reset: settle the body, see how the post was built to make them feel that way, and choose a kinder story.

**The belief behind it.** The feed says that changing your outside will make you happy. Joy Within says the opposite: being loving and kind to yourself inside is what shows on the outside, and small repeated actions are what build it.

**One-line pitch.** Paste the post that made you feel bad. We show you how it was built to do that, then help you be kinder to yourself.

## Audience and problem

Joy Within is for young adults aged 18 to 25 who scroll a lot and compare themselves to what they see.

- Young adults have unlimited access to media that is engineered to hold attention and sell things, at a stage of life when they are working out who they are.
- Nobody teaches them how those posts work, so the comparison feels like a fact about themselves.
- Getting the look or the things a post sells does not fix the feeling, because what is missing is internal.
- Media literacy tools explain the post but ignore the feeling. Self-love apps address the feeling but never look at the post.

## User flow

The app is built around a three-minute reset with five steps. The body is settled first, because a kinder story is hard to take in while someone is still upset by the post. The post decode is optional and runs in the background while the user does the body steps.

1. **Pause.** The user puts the phone down, notices where their body tightened, and rates how strong the feeling is from 1 to 10. They can paste a TikTok or YouTube link here and tap how the post made them feel: not pretty enough, not rich enough, behind in life, or left out. The scrape and decode start as soon as they move on.
2. **Gentle touch.** Slow, light stroking at about 3 cm per second.
3. **Warm breath.** One hand over the heart and one over the belly, breathing in for 4 and out for 8, for three rounds.
4. **Belief shift.** If a link was pasted, the decode appears here under "What the post was doing". The user then picks or names the old story the post woke up, and writes what is true about them now, humming softly on the exhale. The story matching their chosen feeling is preselected.
5. **Log one joy.** The user rates the feeling again and records one small joy, which can become their daily anchor.

Around the reset, the app has five sections:

- **Today:** a greeting, the button that starts a reset, the daily anchor and the week at a glance.
- **Find a ritual:** the user types what is stressing them and gets one of 11 founder-written rituals of two minutes or less, with crisis support shown when the wording suggests they may not be safe.
- **Journal:** past resets (with the decode findings), joys and free-written notes.
- **Progress:** calm days out of 60. A day counts when the user finishes a reset, writes in the journal or logs a joy.
- **Settings:** name, triggers, anchor, reminders and erasing all data.

First-time setup takes three taps and has no login: a safety check, a trigger picker and a daily anchor.

**Change from the first design.** The first version of this document described six steps (paste, ground, see it, turn inward, devote, my rituals) and a count of "moments of self-devotion" that never resets. The built app merges those into the reset above and counts calm days out of 60 instead. Whether to bring back the never-resetting count is an open question.

**Research basis.** The grounding, touch and counting choices draw on the founder's reading: Kerstin Uvnäs-Moberg on oxytocin and stress, Löken et al. on slow stroking touch at 1 to 10 cm per second, Ruth Feldman on bio-behavioural synchrony, and Verónica's somatic framework on pleasure and shame. Each step in the app has a short "why this helps" note. These sources inform the design; the app itself has not been tested.

## The decode

The decode has two aims: explain this post using its own words, and leave the user better at reading posts without the app.

**What the user sees.** At the belief-shift step, the decode shows:

- **A headline:** one sentence on what the post is doing.
- **Tactics:** each has a plain title, the exact words, tag or label quoted from the post (translated if needed), what that wording is meant to do, and a "Spot it next time" tip naming the pattern to watch for in any post.
- **To be fair:** an honest note on what is genuine, and on what the data cannot show, such as lighting or editing in the video itself.
- **A question to carry with you:** one question the user can ask of any post, such as "Who gains if I walk away from this feeling I need to change how I look?"

A post with nothing manipulative in it gets an honest "nothing here" result, with help for the comparison itself.

**How it works.** The backend does this in two passes.

1. Code reads facts straight off the scraped post: sponsorship labels, disclosure tags such as #ad or "Anzeige", brand mentions, discount codes, urgency wording, engagement bait, beauty effects, AI labels and whether the profile lists a business contact.
2. Claude receives the post and those facts and returns only tactics it can back with quoted evidence. It can name nine tactics: paid promotion, engagement bait, urgency or scarcity, insecurity hook, idealised standard, appearance editing, AI-generated, social proof and aspiration selling.

**What the scrapers return.** Tests on 12 December 2026 showed which signals a single post can support.

- **Paid or sponsored:** TikTok returns `isSponsored`, `isAd`, `hasTikTokShopProduct` and brand mentions; a paid skincare post was flagged correctly. YouTube returns `isPaidContent` and every link in the description.
- **Engagement bait and emotional hooks:** TikTok returns the caption and hashtags. YouTube returns the title, description and a free transcript, so it gives the AI more to read.
- **Beauty editing cues:** TikTok returns `effectStickers` and `isAiGenerated`. YouTube has no equivalent.
- **Highlight reel:** not available from one post. It needs a second scrape of the creator's profile, which doubles the wait, so it is not built.
- **Spoken words on TikTok:** only available when the video has subtitles. AI transcription costs $0.048 per minute and stays off.

## Rituals and kinder stories

The rituals and suggested truths are written by the founder, not generated.

- **Rituals:** 11 rituals of two minutes or less, built on soothing touch, breath and warmth. "Find a ritual" matches what the user typed to one of them by keywords, and offers two or three alternatives.
- **Old stories and truths:** the belief-shift step offers four old stories (I'm falling behind, I'm not enough, everyone has more than me, I'm on the outside), each with a suggested kinder truth such as "I am enough as I am today." Users can write their own.
- **Not built:** the AI does not yet pick or adapt a ritual to the decoded post. Ritual matching is by keywords in the browser.

## What makes it different

Each half of Joy Within exists as a product, but a quick market scan on 12 December 2026 found none that connects a specific post to a specific self-love ritual. The scan covered search results and app listings, so smaller apps may have been missed.

| App | What it does | How Joy Within differs |
| --- | --- | --- |
| [Credexa](https://apps.apple.com/us/app/credexa-media-literacy-ai/id6782740089) | AI credibility verdict and bias rewrite for a shared post, plus daily quests on manipulation techniques | Credexa is about misinformation, not beauty or comparison, and has no emotional side |
| [No Trojan Content Decoder](https://notrojan.com) | Scores a URL, creator, song or brand out of 100 for community impact | It scores the effect on society, not on the person looking |
| [BodyKind](https://apps.apple.com/us/app/bodykind-body-image-support/id6756075418) | Body-image affirmations, guided journal, kindness streak and an SOS mode for hard moments | It never looks at the post or explains why it hurt |
| [Glow Within](https://apps.apple.com/us/app/self-love-rituals-glow-within/id6798629164) | Morning and evening rituals, vision board, AI stylist and workouts for adult women | It still sells looking better, which Joy Within argues against |

**Supporting research.** A 2026 feasibility study of [SoSelf](https://madoc.bib.uni-mannheim.de/72611/1/1-s2.0-S1740144526000124-main.pdf), a 30-day app combining social media literacy with self-compassion, followed 26 young women aged 15 to 21. Self-compassion and body appreciation rose and were still higher a month later. The authors note the two approaches are rarely combined and that full trials are still needed.

**Positioning.** Lead with the comparison moment and the ritual, not with "AI analyses a post". The internal-beauty stance and the founder-written content are the parts others cannot copy.

## Tech stack

Joy Within is two static pages served by a small Node backend that does one scrape and one AI call per decode.

| Part | Choice | Notes |
| --- | --- | --- |
| Front end | Two self-contained HTML files in `frontend/`: a landing page and the app | No build step. Built by a teammate |
| Backend | Node 24 with Express, in `src/` | Serves the front end and `POST /api/decode` |
| Scraping | Apify Actors: [clockworks/tiktok-video-scraper](https://apify.com/clockworks/tiktok-video-scraper) for TikTok, [streamers/youtube-scraper](https://apify.com/streamers/youtube-scraper) for YouTube | About $0.003 to $0.004 per post and 10 to 15 seconds per scrape |
| Analysis | One Claude call (Claude Opus 5.5) returning structured output | Input: scraped post, detected facts and chosen feeling. Output: headline, tactics, fair note, question. About 5 to 8 seconds |
| Storage | Browser local storage | Profile, journal and progress; no accounts |
| Fallback | Three cached example posts | Available on the test page at `/dev`; the app shows sample findings when opened without the backend |

## Build status

As of 12 December 2026.

| Part | Status |
| --- | --- |
| Scrape and decode for TikTok and YouTube links | Working; a live TikTok link was tested through the app |
| Landing page and app (reset, rituals, journal, progress, settings) | Working in the browser |
| Decode shown inside the reset | Working |
| "Spot it next time" tips and the question to carry | Working |
| AI-chosen ritual matched to the decoded post | Not built |
| Profile, journal and ritual endpoints on the backend | Not built; the app keeps these in the browser |
| List of tactics the user has learned to spot | Not built |
| Hosting | Not deployed; runs locally with `npm start` |

The front end's own contract, `frontend/API.md`, still describes an earlier decode shape and needs updating.

## Safety and wording

Joy Within is a learning tool, not therapy, and the wording has to reflect that.

- **Feelings are never wrong.** The app does not say "looks don't matter". It says you can dislike what you see right now and still be compassionate to yourself.
- **Founder-written content.** Rituals and suggested truths are written by the founder; the AI explains the post and does not invent advice.
- **No blame on the creator.** The decode explains how a post works without attacking the person who made it. It calls them "the creator", does not guess their gender, and does not repeat their handle.
- **Creator contact details.** Email addresses are stripped from scraped text before it reaches the AI or the user.
- **Crisis support.** "Get help" is reachable from every screen, and the ritual finder shows crisis support when what someone types suggests they may not be safe.
- **Minimal data.** No accounts; the profile and journal stay in the user's own browser.

## Demo script

The demo runs about 90 seconds.

1. Open with the problem: "Young adults see thousands of posts a day and nobody teaches them how those posts work."
2. Start a reset, paste a post link and pick "not pretty enough".
3. Move through touch and breath briefly while the decode runs in the background.
4. At the belief shift, walk through the decode: the quoted words, the "Spot it next time" tip and the question to carry.
5. Pick the kinder truth, log one joy, and show the reset in the journal.
6. Close with: "Media literacy tells you the post is fake. Self-compassion tells you that you were always enough."

A live decode takes about 20 seconds, so paste the link before talking through the body steps. Keep the test page at `/dev` open as a fallback; its cached examples skip the scrape.

## Later

These are outside the three-hour build and belong on a "what's next" slide.

- **Tactics you have learned to spot.** A list that fills in as the user meets each tactic, alongside their progress.
- **Ritual matched to the post.** Let the AI choose from the founder-written rituals using the decode.
- **Share menu.** Send a post to Joy Within straight from the TikTok or YouTube share button, so it is one tap from any post.
- **Browser extension.** Flag posts as you scroll on desktop.
- **More platforms.** Instagram.
- **Accounts and reminders.** Ritual history across devices and gentle daily prompts.
- **MCP server.** A single tool that takes a post link and a feeling and returns the decode and a ritual. Worth building only if the hackathon rewards it.

## Open questions

- [ ] Does the app use the word "devotee", or only "rituals"?
- [ ] Does progress count calm days out of 60, as built, or moments of self-devotion that never reset, as first designed?
- [ ] Should the demo use a live link or a cached example post?
- [ ] Are the four feelings the right set: not pretty enough, not rich enough, behind in life, left out?
- [ ] Does the hackathon have an MCP track or sponsor prize?
- [ ] Is the name Joy Within already used by another app?
