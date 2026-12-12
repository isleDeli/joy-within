# Joy Within: backend contract for the frontend

The app (`app.html`) talks to the backend through one small object, `api`, near the top of its script. Today it saves everything in the browser (guest mode). To switch it to the real backend, set one line:

```js
const API_BASE = 'https://your-backend.example.com';
```

Every call then goes to `API_BASE` over HTTPS with JSON bodies and `credentials: 'include'` (cookie sessions work). Any non-2xx response is treated as an error and the user sees "Couldn't save. Check your connection and try again."

## Endpoints

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/profile` | — | `Profile` or `null` if the user hasn't onboarded |
| PUT | `/profile` | `Profile` | the saved `Profile` |
| GET | `/entries` | — | `Entry[]` (any order; the app sorts) |
| POST | `/entries` | `Entry` without `id` | the saved `Entry` with its `id` |
| DELETE | `/entries/:id` | — | `204 No Content` |
| POST | `/decode` | `{ "url": string, "feeling": string }` | `Decode` |
| POST | `/ritual` | `{ "stressor": string }` | `RitualPick` |
| DELETE | `/me` | — | `204 No Content` (erase all of this user's data) |

Guest mode must keep working with no login, since the hackathon disqualifies a login wall before the core value. A simple approach is an anonymous session cookie on the first request, with an optional sign-in later to keep data across devices.

## Data shapes

```ts
type Profile = {
  name: string;                 // may be ""
  safe: boolean;                // answer to the safety check
  triggers: string[];           // presets ("Social media comparison", "Shame spikes",
                                // "Overworking or pushing past my limits") or the user's own words
  anchor: { what: string; time: string /* "HH:MM" */; on: boolean };
  checkins: { am: boolean; pm: boolean };
  startedAt: number;            // ms since epoch; day 1 of the 60 days
};

type Entry = ResetEntry | JoyEntry | NoteEntry | RitualEntry;

type ResetEntry = {
  id: string;
  type: "reset";
  t: number;                    // ms since epoch, when the reset started
  before: number;               // 1–10, how strong the feeling was at step 1
  after: number;                // 1–10, at step 5
  story: string;                // old story picked or typed at step 4, may be ""
  truth: string;                // the kinder belief the user wrote
  joy: string;                  // the joy logged at step 5
  feeling: string;              // "Not pretty enough" | "Not rich enough" |
                                // "Behind in life" | "Left out" | ""
  postUrl: string | null;       // optional link pasted at step 1
  findings: Finding[] | null;   // copied from /decode when a link was given
};

type JoyEntry = {
  id: string;
  type: "joy";
  t: number;
  text: string;
  anchor: boolean;              // true when it was the daily anchor check-off
};

type NoteEntry = {
  id: string;
  type: "note";                 // a free-written journal entry
  t: number;
  text: string;                 // may contain line breaks
  prompt: string | null;        // e.g. "What did my body feel today?"
};

type RitualEntry = {
  id: string;
  type: "ritual";               // a ritual done from "Find a ritual"
  t: number;
  text: string;                 // ritual title
  stressor: string;             // what the user typed
  ritualId: string;
};

type Ritual = { id: string; title: string; minutes: number; steps: string[]; why: string };
type RitualPick = {
  crisis: boolean;              // true if the stressor suggests self-harm or danger;
                                // the app then shows crisis support above the ritual
  ritual: Ritual;               // best match
  alternatives: Ritual[];       // 2 or 3, shown by "Show me another"
};

type Decode = {
  findings: Finding[];          // 3 or 4 is ideal
  story?: string;               // optional suggested old story, one of the
                                // four the app shows, preselected at step 4
};

type Finding = { kind: string; text: string };
// kind examples: "Paid or sponsored", "Engagement bait", "Highlight reel",
// "Emotional hook", "Beauty editing"
```

## How `/decode` is used

At step 1 the user can paste a TikTok link and pick a feeling. The app calls `/decode` in the background while they do steps 2 and 3 (about 100 seconds), and shows the findings at step 4, above "What old story did that post wake up?". If the call fails, the app shows a gentle "Couldn't read this post" note and the reset carries on. So the scrape plus the model call can take up to a minute without hurting the flow.

Suggested pipeline: an Apify TikTok scraper Actor fetches caption, hashtags, brand tags and the account's recent posts, then one Claude call with structured output returns `findings` (plain language, no blame on the creator) and an optional `story`.

## How `/ritual` is used

"Find a ritual" (and the box on Today) sends what the user typed. The prototype matches it against 11 founder-written rituals by keywords (`RITUALS` in app.html). A Claude call that picks from the same library, rather than inventing advice, fits the design doc's rule that the AI selects and lightly adapts founder-written content. Always run a crisis check and set `crisis: true` when needed.

## Notes

- Calm days are counted on the client: any day with at least one entry of any type.
- Users can type their own trigger, anchor, old story and joy, so store these as free text, not enums.
- The "Reminders" switches only store preferences today; sending them needs push or email on your side.
- Hosting the app on its own domain (Vercel, Netlify) avoids any cross-site restrictions. If the API lives on another domain, allow the app's origin in CORS with credentials.
