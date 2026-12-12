// Checks that need no AI: facts read straight off the scraped post. They are
// handed to the model as evidence, so the decode starts from what is actually
// there instead of from what a model expects a "manipulative" post to contain.

// Disclosure tags creators use for paid work, including the German ones seen in
// testing ("Anzeige", "Werbung").
const DISCLOSURE_TAGS = new Set([
  'ad', 'ads', 'advert', 'advertisement', 'sponsored', 'sponsoredpost', 'sponsor',
  'paidpartnership', 'paidpartner', 'partner', 'partnership', 'brandpartner',
  'gifted', 'prgift', 'pr', 'collab', 'affiliate', 'affiliatelink', 'ambassador',
  'anzeige', 'werbung', 'publicidad', 'publi', 'reklame',
]);

const DISCLOSURE_WORDS = /\b(anzeige|werbung|sponsored by|paid partnership|in partnership with|#ad\b|gifted by|affiliate link)/i;
const DISCOUNT_CODE = /\b(use|with|code|promo code|discount code)\s+(?:my\s+)?(?:code\s+)?["“']?([A-Z0-9]{4,15})["”']?\b/;
const PERCENT_OFF = /\b\d{1,2}\s?%\s?(off|rabatt|discount)\b/i;
const URGENCY = /\b(last chance|limited time|only \d+ left|selling out|sold out soon|before it'?s gone|hurry|ends (today|tonight|soon)|don'?t miss)\b/i;
const ENGAGEMENT_BAIT = /\b(comment\s+["“']?\w+["”']?\s+(if|for|to)|tag (a|someone|your)|share (this )?(with|if)|like (this )?if|follow for (more|part)|part \d+ (if|when)|save this (for|so))\b/i;
const TRANSFORMATION = /\b(before (and|&|\/) after|glow ?up|transformation|changed my life|life[- ]changing|what i wish i knew|you need this|you'?re doing it wrong)\b/i;
const AFFILIATE_HOSTS = /(amzn\.to|amazon\.[a-z.]+\/shop|ltk\.|liketk\.it|shopmy\.us|rstyle\.me|bit\.ly|linktr\.ee|go\.magik\.ly|howl\.me|shop-links\.co)/i;
const BEAUTY_EFFECT = /(beauty|filter|smooth|retouch|slim|face|makeup|glow|skin|bold glamour|teeth)/i;

const firstMatch = (pattern, text) => text.match(pattern)?.[0] ?? null;

export function detectSignals(post) {
  const text = [post.title, post.caption].filter(Boolean).join('\n');
  const signals = [];
  const add = (type, detail, evidence) => signals.push({ type, detail, evidence });

  if (post.flags.platformMarkedSponsored) {
    add('paid_promotion', 'The platform itself labels this post as paid or sponsored content.', 'platform sponsored label');
  }
  if (post.flags.platformMarkedAd) {
    add('paid_promotion', 'The platform delivered this post as an advertisement.', 'platform ad label');
  }
  if (post.flags.hasShopProduct) {
    add('paid_promotion', 'A product for sale is attached to this post.', 'attached shop product');
  }

  const disclosureTags = post.hashtags.filter((tag) => DISCLOSURE_TAGS.has(tag));
  if (disclosureTags.length) {
    add('paid_promotion', 'The creator uses a paid-content disclosure hashtag.', disclosureTags.map((tag) => `#${tag}`).join(' '));
  }
  const disclosureWord = firstMatch(DISCLOSURE_WORDS, text);
  if (disclosureWord) {
    add('paid_promotion', 'The caption contains a paid-content disclosure.', disclosureWord);
  }
  if (post.mentions.length && (post.flags.platformMarkedSponsored || disclosureTags.length || disclosureWord)) {
    add('paid_promotion', 'A brand account is tagged alongside the disclosure.', post.mentions.join(' '));
  }

  const code = text.match(DISCOUNT_CODE);
  if (code) add('paid_promotion', 'The caption offers a discount code, which usually pays the creator per sale.', code[0]);
  const percentOff = firstMatch(PERCENT_OFF, text);
  if (percentOff) add('paid_promotion', 'The caption advertises a discount.', percentOff);

  const affiliateLinks = post.links.filter((link) => AFFILIATE_HOSTS.test(link));
  if (affiliateLinks.length) {
    add('paid_promotion', 'The post links out through shopping or link-shortener services that can pay commission.', affiliateLinks.slice(0, 3).join(' '));
  }

  const urgency = firstMatch(URGENCY, text);
  if (urgency) add('urgency', 'The wording pushes the viewer to act quickly.', urgency);

  const bait = firstMatch(ENGAGEMENT_BAIT, text);
  if (bait) add('engagement_bait', 'The wording asks for comments, tags, shares or follows, which boosts the post in the feed.', bait);

  const transformation = firstMatch(TRANSFORMATION, text);
  if (transformation) add('emotional_hook', 'The wording frames the viewer as incomplete or behind until they change.', transformation);

  if (post.flags.aiGenerated) {
    add('ai_generated', 'The platform labels this post as AI-generated.', 'platform AI-generated label');
  }

  const beautyEffects = post.effects.filter((effect) => BEAUTY_EFFECT.test(effect));
  if (beautyEffects.length) {
    add('appearance_editing', 'The video uses an effect that can change how a face or body looks.', beautyEffects.join(', '));
  }

  if (post.author.hasBusinessContact || post.author.sellsProducts) {
    add('professional_creator', 'The creator runs this account as a business (management contact or shop).', 'business contact or shop on the profile');
  }

  return signals;
}
