// Turns raw Apify results into one small, platform-neutral "post" shape, so the
// decode step never has to know which scraper produced the data.

// Long transcripts are capped so one very long video cannot dominate the
// request. The cap is reported on the post (transcriptTruncated) and passed on
// to the model, so nothing is cut silently.
const MAX_TRANSCRIPT_CHARS = 20000;

const tagName = (tag) =>
  String(typeof tag === 'string' ? tag : (tag?.name ?? ''))
    .replace(/^#/, '')
    .trim()
    .toLowerCase();

const unique = (list) => [...new Set(list.filter(Boolean))];

// Contact details are not needed to decode a post and should never be echoed
// back to a viewer, so email addresses are removed from all text. Whether the
// profile lists a business contact is kept as a plain yes/no.
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const BUSINESS_CONTACT = /(mgmt|management|business|collab|booking|agency)[\w.+-]*@|@[\w.-]*(agency|mgmt|management)|\b(management|agency|business|booking)\s+(contact|inquir|enquir)/i;
const redactEmails = (text) => String(text ?? '').replace(EMAIL, '[email removed]');
const hasBusinessContact = (text) => BUSINESS_CONTACT.test(String(text ?? ''));

export function normalizeTikTok(item) {
  const author = item.authorMeta ?? {};
  return {
    platform: 'tiktok',
    url: item.webVideoUrl ?? item.submittedVideoUrl ?? null,
    title: null,
    caption: redactEmails(item.text),
    hashtags: unique((item.hashtags ?? []).map(tagName)),
    mentions: unique((item.mentions ?? []).map(String)),
    links: author.bioLink ? [String(author.bioLink)] : [],
    effects: unique((item.effectStickers ?? []).map((effect) => effect?.name)),
    author: {
      handle: author.name ?? null,
      displayName: author.nickName ?? null,
      followers: author.fans ?? null,
      verified: Boolean(author.verified),
      bio: redactEmails(author.signature),
      hasBusinessContact: hasBusinessContact(author.signature),
      sellsProducts: Boolean(author.ttSeller || author.commerceUserInfo?.commerceUser),
    },
    stats: {
      views: item.playCount ?? null,
      likes: item.diggCount ?? null,
      comments: item.commentCount ?? null,
      shares: item.shareCount ?? null,
      saves: item.collectCount ?? null,
    },
    flags: {
      platformMarkedAd: Boolean(item.isAd),
      platformMarkedSponsored: Boolean(item.isSponsored),
      hasShopProduct: Boolean(item.hasTikTokShopProduct),
      aiGenerated: Boolean(item.isAiGenerated),
    },
    durationSeconds: item.videoMeta?.duration ?? null,
    postedAt: item.createTimeISO ?? null,
    transcript: null,
    transcriptTruncated: false,
  };
}

export function normalizeYouTube(item) {
  const subtitle = (item.subtitles ?? []).find((entry) => entry?.plaintext);
  const fullTranscript = subtitle?.plaintext?.replace(/\s*\n\s*/g, ' ').trim() ?? null;
  const transcriptTruncated = Boolean(fullTranscript && fullTranscript.length > MAX_TRANSCRIPT_CHARS);

  // Timestamp links point back at the video itself and say nothing about the post.
  const links = unique(
    (item.descriptionLinks ?? [])
      .map((link) => link?.url)
      .filter((url) => url && !/youtube\.com\/(watch|hashtag)/.test(url)),
  );

  return {
    platform: 'youtube',
    url: item.url ?? null,
    title: item.title ?? '',
    caption: redactEmails(item.text),
    hashtags: unique((item.hashtags ?? []).map(tagName)),
    mentions: [],
    links,
    effects: [],
    author: {
      handle: item.channelUsername ?? null,
      displayName: item.channelName ?? null,
      followers: item.numberOfSubscribers ?? null,
      verified: false,
      bio: '',
      hasBusinessContact: hasBusinessContact(item.text),
      sellsProducts: false,
    },
    stats: {
      views: item.viewCount ?? null,
      likes: item.likes ?? null,
      comments: item.commentsCount ?? null,
      shares: null,
      saves: null,
    },
    flags: {
      platformMarkedAd: false,
      platformMarkedSponsored: Boolean(item.isPaidContent),
      hasShopProduct: false,
      aiGenerated: false,
    },
    durationSeconds: parseDuration(item.duration),
    postedAt: item.date ?? null,
    transcript: fullTranscript === null ? null : redactEmails(fullTranscript.slice(0, MAX_TRANSCRIPT_CHARS)),
    transcriptTruncated,
  };
}

// "00:02:54" -> 174
function parseDuration(duration) {
  if (typeof duration !== 'string') return null;
  const parts = duration.split(':').map(Number);
  if (parts.some(Number.isNaN)) return null;
  return parts.reduce((total, part) => total * 60 + part, 0);
}
