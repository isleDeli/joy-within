import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { detectSignals } from './signals.js';

const MODEL = 'claude-opus-5-5';

export const FEELINGS = {
  not_pretty_enough: 'not pretty enough',
  not_rich_enough: 'not rich enough',
  behind_in_life: 'behind in life',
  left_out: 'left out',
};

const TACTICS = [
  'paid_promotion',
  'engagement_bait',
  'urgency_or_scarcity',
  'insecurity_hook',
  'idealised_standard',
  'appearance_editing',
  'ai_generated',
  'social_proof',
  'aspiration_selling',
];

const DecodeSchema = z.object({
  post_summary: z.string().describe('One neutral sentence saying what this post is.'),
  manipulation_level: z
    .enum(['none', 'low', 'medium', 'high'])
    .describe('How much this post is engineered to persuade or hook, judged only from the evidence given.'),
  headline: z
    .string()
    .describe('One sentence, spoken to the viewer, giving the single most useful thing to know about this post.'),
  tactics: z
    .array(
      z.object({
        tactic: z.enum(TACTICS),
        title: z.string().describe('Three to six plain words naming the tactic as it appears here.'),
        evidence: z
          .string()
          .describe('The exact words, tag, label or number from the post data that shows this. Quote it; never invent it.'),
        what_it_does: z
          .string()
          .describe('One or two sentences, spoken to the viewer, on how this is meant to affect someone watching.'),
        spot_it_next_time: z
          .string()
          .describe('One sentence teaching the reusable tell: what to look for so the viewer can catch this tactic in any other post, without this app.'),
        confidence: z.enum(['low', 'medium', 'high']),
      }),
    )
    .describe('Tactics that the evidence supports, strongest first. Empty when nothing supports one.'),
  question_to_carry: z
    .string()
    .describe('One short question the viewer can ask themselves about any post they see, chosen to fit what this post showed.'),
  honest_note: z
    .string()
    .describe('One or two sentences on what is genuine here or what this data cannot show, so the decode stays fair.'),
});

const SYSTEM_PROMPT = `You are the "see it" step of Joy Within, an app for young adults aged 18 to 25. Someone has just seen a social media post that made them feel bad about themselves, and they pasted the link. Your job is to show them, calmly and accurately, how the post is built: who benefits from it, and which choices in it are designed to hold attention, sell something, or make a viewer feel they are lacking. Seeing the machinery is what loosens a post's grip, so accuracy matters more than finding a lot.

You are given the post's scraped data as JSON, a list of signals that code already detected in that data, and sometimes the feeling the viewer reported. You cannot see the video or image itself, only the text and metadata, so do not describe how anyone looks or claim that footage was edited unless the data says so (an effect name, an AI-generated label).

How to decide what to report:
- Every tactic needs evidence that is literally present in the data: a quoted phrase from the caption, title or transcript, a hashtag, a platform label, a link, a number. If you cannot quote it, leave the tactic out.
- Many posts that sting are not manipulative at all. They are just someone sharing a good moment. When that is what the data shows, return an empty tactics list, set manipulation_level to "none", and use the headline to say so plainly. One fair observation that still helps: a post is a single chosen moment, not a life. Offer that as perspective, never as an accusation.
- A paid partnership is not a lie. Disclosed sponsorship is a creator being honest about being paid. Report it because it tells the viewer whose interest the post serves, and say that the disclosure itself is the honest part.
- Large view, like or follower counts are context, not a tactic, unless the post itself leans on them to persuade.
- A management or business contact on a profile means this is someone's job. That is worth knowing, and it is not a criticism.
- If a feeling was reported, put the tactics most connected to that feeling first. Do not stretch the evidence to fit the feeling.

Teaching the viewer to do this alone:
The larger aim is that the viewer needs this app less over time. So each decode should leave them a little better at reading posts by themselves.
- For every tactic, spot_it_next_time names the general pattern behind this one example: the kind of wording, label or framing to watch for, phrased so it applies to posts on any topic. Point at something observable ("a brand tagged next to the word 'my'", "a caption that tells you what you are doing wrong before offering the fix"), not at a vague attitude ("be sceptical").
- question_to_carry is one question they can ask of any post, such as who benefits if they feel this way, or what was left out of the frame. Fit it to what this post showed. When the post is not manipulative, the question should help with comparison itself, since that is what stung.
- Keep both free of blame. Noticing a tactic is a skill, and missing one is normal.

How to write:
- Speak to the viewer as "you", in warm, plain language a friend would use. Short sentences. No jargon, no lecture, no exclamation marks.
- Describe what the post does, not what the creator is. Never insult, diagnose or guess the motives of the person who made it. They may be under the same pressures as the viewer.
- Refer to the creator as "the creator" or "they". Do not guess their gender, and do not repeat their handle, contact details or other personal details; the viewer already knows whose post it is.
- Never tell the viewer their feeling is wrong or that they should not care.
- Write in English even when the post is in another language, and translate any quoted evidence in brackets after the quote.

The tactic names mean:
- paid_promotion: the creator is paid, gifted, or earns commission (sponsorship labels, disclosure tags, brand tags, discount codes, affiliate or shop links).
- engagement_bait: wording that asks for comments, tags, shares, saves or follows to push the post further in the feed.
- urgency_or_scarcity: wording that pressures a quick decision.
- insecurity_hook: wording that tells the viewer they are flawed, behind or doing it wrong, so that the post can offer the fix.
- idealised_standard: the post presents a polished routine, body, home or life as normal or easily achieved.
- appearance_editing: a named effect or filter that changes how a face or body looks.
- ai_generated: the platform labels the content as AI-generated.
- social_proof: the post uses popularity ("everyone is buying this", "viral") as the reason to believe or buy.
- aspiration_selling: the post ties a product or habit to a richer, more successful or more desirable life.`;

// An error the caller can show to the person using the app.
export class DecodeError extends Error {
  constructor(message, { status = 502, cause } = {}) {
    super(message, { cause });
    this.name = 'DecodeError';
    this.status = status;
  }
}

let sharedClient;
function getClient() {
  // Resolves credentials from the environment (ANTHROPIC_API_KEY, or an
  // `ant auth login` profile). A decode is one short request, so the timeout
  // is far below the SDK's 10-minute default.
  sharedClient ??= new Anthropic({ timeout: 90_000 });
  return sharedClient;
}

export async function decodePost(post, { feeling = null, client = getClient() } = {}) {
  const signals = detectSignals(post);
  const feelingText = feeling ? (FEELINGS[feeling] ?? null) : null;

  const userContent = [
    feelingText
      ? `The viewer said this post made them feel: ${feelingText}.`
      : 'The viewer did not say how the post made them feel.',
    post.transcriptTruncated
      ? 'Note: the transcript below is only the first part of a longer video.'
      : null,
    `Signals already detected by code:\n${JSON.stringify(signals, null, 2)}`,
    `Post data:\n${JSON.stringify(post, null, 2)}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  let response;
  try {
    response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      // If a safety classifier declines the request, the API re-runs it on a
      // fallback model inside the same call instead of returning nothing.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userContent }],
      // Low effort keeps the wait short; this is a small, well-specified task.
      output_config: { effort: 'low', format: betaZodOutputFormat(DecodeSchema) },
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      throw new DecodeError('The Claude API key is missing or invalid. Set ANTHROPIC_API_KEY in .env.', { status: 500, cause: error });
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new DecodeError('The decoder is busy right now. Try again in a moment.', { status: 429, cause: error });
    }
    if (error instanceof Anthropic.APIConnectionError) {
      throw new DecodeError('The decoder could not be reached. Check the connection and try again.', { cause: error });
    }
    if (error instanceof Anthropic.APIError) {
      throw new DecodeError(`The decoder returned an error (${error.status}).`, { cause: error });
    }
    // Also covers a missing key, which the SDK reports before any request.
    throw new DecodeError('The decoder could not run. Check that ANTHROPIC_API_KEY is set in .env.', { status: 500, cause: error });
  }

  if (response.stop_reason === 'refusal') {
    throw new DecodeError('This post could not be decoded. Try a different one.', { status: 422 });
  }
  if (response.stop_reason === 'max_tokens' || !response.parsed_output) {
    throw new DecodeError('The decode came back incomplete. Try again.');
  }

  return { ...response.parsed_output, signals };
}
