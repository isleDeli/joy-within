# Joy Within design document

As of 12 December 2026

## Overview

Joy Within is a web app for young adults. When a post makes them feel bad about themselves, they paste the link, see how the post was built to make them feel that way, and leave with one tiny self-love ritual.

**The belief behind it.** The feed says that changing your outside will make you happy. Joy Within says the opposite: being loving and kind to yourself inside is what shows on the outside, and small repeated actions are what build it.

**One-line pitch.** Paste the post that made you feel bad. We show you how it was built to do that, then help you be kinder to yourself.

## Audience and problem

Joy Within is for young adults aged 18 to 25 who scroll a lot and compare themselves to what they see.

- Young adults have unlimited access to media that is engineered to hold attention and sell things, at a stage of life when they are working out who they are.
- Nobody teaches them how those posts work, so the comparison feels like a fact about themselves.
- Getting the look or the things a post sells does not fix the feeling, because what is missing is internal.
- Media literacy tools explain the post but ignore the feeling. Self-love apps address the feeling but never look at the post.

## User flow

The app has six steps: a short grounding pause, then three beats: see it, turn inward, devote. The body is settled first, because a reframe is hard to take in while someone is still upset by the post.

1. **Paste.** The user pastes a TikTok or YouTube link, the app picks the matching scraper, and the user taps how the post made them feel: not pretty enough, not rich enough, behind in life, or left out.
2. **Ground.** Before any analysis, a 10 to 15 second somatic reset invites the user to put the phone down or place a hand over their heart. The scrape starts in the background during this pause.
3. **See it.** Apify scrapes the post, and an AI explains in plain language what is going on in it. While this finishes loading (a scrape took 10 to 14 seconds in tests), a slow wave moves across the screen at about 3 cm per second, and the user is invited to stroke their forearm at the same pace.
4. **Turn inward.** The app shows a short self-compassion reframe matched to the feeling, paired with a 5-second anchor: humming softly on the exhale while reading it. It never tells them the feeling is wrong.
5. **Devote.** The app offers one ritual under two minutes, tied to the feeling and built on soothing touch, breath and warmth instead of generic wellness tasks. They can tap to keep it.
    - Not pretty enough: slow strokes of the face and neck while looking in a mirror.
    - Behind in life: breathing in for 4 and out for 8 with a hand over the heart.
    - Left out: a self-hug with warmth, such as holding a warm cup or a wrap.
    - Not rich enough: ritual still to be written.
6. **My rituals.** Kept rituals sit in a simple list with a running total, shown as "14 moments of self-devotion". The total never resets, so a missed day is not punished the way a broken streak would be.

**Research basis.** The grounding, touch and counting choices draw on the founder's reading: Kerstin Uvnäs-Moberg on oxytocin and stress, Löken et al. on slow stroking touch at 1 to 10 cm per second, Ruth Feldman on bio-behavioural synchrony, and Verónica's somatic framework on pleasure and shame. These sources inform the design; the app itself has not been tested.

## Decode signals

The "see it" step shows three or four findings drawn from the scraped post.

| Signal | Where it comes from | What the user sees |
| --- | --- | --- |
| Paid or sponsored content | Hashtags like #ad, brand tags, discount codes | "Someone was paid to make you want this." |
| Engagement bait | Caption patterns such as "comment YES if…" | "This is designed to get reactions, not to be true." |
| Highlight reel | The account's recent posts all showing peak moments | "You're seeing their best 1%, compared with your 100%." |
| Emotional hooks | Scarcity, urgency, before-and-after framing | "This is built to make you feel behind." |
| Beauty editing cues | Filter or effect tags, beauty hashtags | "This look may not exist offline." |

**What the scrapers return.** Tests on 12 December 2026 showed which signals a single post can support.

- **Paid or sponsored:** TikTok returns `isSponsored`, `isAd`, `hasTikTokShopProduct` and brand mentions; a paid skincare post was flagged correctly. YouTube returns `isPaidContent` and every link in the description.
- **Engagement bait and emotional hooks:** TikTok returns the caption and hashtags. YouTube returns the title, description and a free transcript, so it gives the AI more to read.
- **Beauty editing cues:** TikTok returns `effectStickers` and `isAiGenerated`. YouTube has no equivalent.
- **Highlight reel:** not available from one post. It needs a second scrape of the creator's profile, which doubles the wait, so it is outside the three-hour build.
- **Spoken words on TikTok:** only available when the video has subtitles. AI transcription costs $0.048 per minute and stays off.

## Reframes and rituals

The reframes and rituals are written by the founder, not generated. The AI picks one that matches the feeling and lightly personalises it to the post.

- **Amount to write:** four or five reframes and four or five rituals for each of the four feelings.
- **Reframe:** a few sentences of self-compassion. It accepts that the user may not like what they see right now, and offers kindness anyway.
- **Ritual:** one small action under two minutes that can be repeated daily.
- **Keeping a ritual:** a tap adds it to "My rituals", stored in the browser, with a running total of moments of self-devotion.

Example ritual for "not pretty enough" after a filtered beauty post: "Tonight, when you wash your face, name one thing your body did for you today."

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

Joy Within is a single web page backed by one scrape and one AI call.

| Part | Choice | Notes |
| --- | --- | --- |
| Front end | One web page (Next.js or plain HTML) | Paste box, feeling picker, three result cards, "My rituals" list |
| Scraping | Apify Actors: [clockworks/tiktok-video-scraper](https://apify.com/clockworks/tiktok-video-scraper) for TikTok, [streamers/youtube-scraper](https://apify.com/streamers/youtube-scraper) for YouTube | Both tested on 12 December 2026 with one post each: about 13 seconds per post, $0.003 (TikTok) and $0.004 (YouTube) on the free plan |
| Analysis | One Claude call returning structured output | Input: scraped post and chosen feeling. Output: findings, one reframe, one ritual |
| Storage | Browser local storage | Kept rituals and the running total; no accounts |
| Fallback | Three cached example posts as buttons | The demo works even if a live scrape fails |

## Three-hour build

The build covers TikTok and YouTube links and the six-step flow, in four blocks.

| Time | What gets built |
| --- | --- |
| 0:00 to 0:30 | The page: paste-a-link box, feeling picker and empty result cards |
| 0:30 to 1:30 | Apify scrape for TikTok and YouTube links, then the AI analysis returning three or four findings |
| 1:30 to 2:15 | Reframe and ritual cards, using the founder-written content |
| 2:15 to 3:00 | "My rituals" list, three cached example posts, polish and demo practice |

The "My rituals" list adds about 30 minutes. If time runs short, it is the first thing to cut down to a single "keep" button.

## Safety and wording

Joy Within is a learning tool, not therapy, and the wording has to reflect that.

- **Support line.** Every result page carries a line pointing to real support for anyone who is struggling.
- **Feelings are never wrong.** The app does not say "looks don't matter". It says you can dislike what you see right now and still be compassionate to yourself.
- **Founder-written content.** The AI selects and lightly adapts reframes and rituals; it does not invent advice.
- **No blame on the creator.** The decode explains how a post works without attacking the person who made it.
- **Minimal data.** No accounts; kept rituals stay in the user's own browser.

## Demo script

The demo runs about 60 seconds and uses a cached example post.

1. Open with the problem: "Young adults see thousands of posts a day and nobody teaches them how those posts work."
2. Click an example post and pick "not pretty enough".
3. Walk through the "see it" card: what the post is doing and why.
4. Show the reframe, then the ritual, and tap to keep it so it appears in "My rituals".
5. Close with: "Media literacy tells you the post is fake. Self-compassion tells you that you were always enough."

## Later

These are outside the three-hour build and belong on a "what's next" slide.

- **Share menu.** Send a post to Joy Within straight from the TikTok or YouTube share button, so it is one tap from any post.
- **Browser extension.** Flag posts as you scroll on desktop.
- **More platforms.** Instagram.
- **Accounts and reminders.** Ritual history across devices and gentle daily prompts.
- **MCP server.** A single tool that takes a post link and a feeling and returns the decode and a ritual. Worth building only if the hackathon rewards it.

## Open questions

- [ ] Does the app use the word "devotee", or only "rituals"?
- [ ] Do the three cached demo posts come from TikTok, YouTube, or both?
- [ ] Are the four feelings the right set: not pretty enough, not rich enough, behind in life, left out?
- [ ] Does the hackathon have an MCP track or sponsor prize?
- [ ] Is the name Joy Within already used by another app?
