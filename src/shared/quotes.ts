import { z } from 'zod';
import { dayKey } from './time';

/**
 * Quotes for the block page. The service worker refreshes a batch from ZenQuotes once a day
 * (ADR 0006); the banner shows one quote per day from that cache, or from FALLBACK_QUOTES.
 */

export const QuoteSchema = z.object({
  text: z.string().min(1).max(200),
  author: z.string().min(1).max(80),
});
export type Quote = z.infer<typeof QuoteSchema>;

export const QUOTE_CACHE_KEY = 'quoteCache';

export const QuoteCacheSchema = z.object({
  /** Last successful fetch. */
  fetchedAt: z.number(),
  /** Last attempt, successful or not. */
  attemptedAt: z.number(),
  quotes: z.array(QuoteSchema).max(100),
});
export type QuoteCache = z.infer<typeof QuoteCacheSchema>;

/** ZenQuotes' response: [{ q: text, a: author, ... }]. Extra fields are dropped. */
export const ZenQuotesResponseSchema = z.array(z.object({ q: z.string(), a: z.string() }));

/**
 * Built-in quotes, used offline and before the first fetch. Classical authors in public-domain
 * translations; sayings without a known author are credited as proverbs.
 */
export const FALLBACK_QUOTES: readonly Quote[] = [
  { text: 'When walking, walk. When eating, eat.', author: 'Zen proverb' },
  { text: 'Confine yourself to the present.', author: 'Marcus Aurelius' },
  { text: 'While we are postponing, life speeds by.', author: 'Seneca' },
  { text: 'Begin at once to live.', author: 'Seneca' },
  { text: 'The journey of a thousand miles begins with a single step.', author: 'Lao Tzu' },
  { text: 'Muddy water, let stand, becomes clear.', author: 'Lao Tzu' },
  {
    text: 'First say to yourself what you would be; then do what you have to do.',
    author: 'Epictetus',
  },
  {
    text: 'Well-being is attained little by little, and is no little thing.',
    author: 'Zeno of Citium',
  },
];

const MIN_LENGTH = 20;
const MAX_LENGTH = 110;

/** Words that make a quote heavy rather than calm. Matched as whole words. */
const NEGATIVE_WORDS =
  /\b(evil|hate|hatred|death|die|dies|dying|dead|kill|killed|war|wars|fear|afraid|pain|suffer|suffering|enemy|enemies|fail|failure|stupid|fool|fools|sad|sorrow|cry|wrong|worst|hell|lie|lies|liar|cruel|poor|poverty|wound|grief|lonely|weak|sin|sins|blood|anger|angry|regret|misery|despair|hurt)\b/i;

/** Keeps short, calm quotes from the API, and drops ZenQuotes' own notices (rate limits). */
export function filterQuotes(items: readonly { q: string; a: string }[]): Quote[] {
  const seen = new Set<string>();
  const quotes: Quote[] = [];
  for (const item of items) {
    const text = item.q.replace(/\s+/g, ' ').trim();
    const author = item.a.replace(/\s+/g, ' ').trim();
    if (!author || /zenquotes/i.test(author)) continue;
    if (text.length < MIN_LENGTH || text.length > MAX_LENGTH) continue;
    if (NEGATIVE_WORDS.test(text) || seen.has(text)) continue;
    seen.add(text);
    quotes.push({ text, author });
  }
  return quotes;
}

/**
 * The quote for a given day ("2026-12-20"): the same on every blocked page that day, a new one
 * tomorrow. Uses the cached batch, or the built-in list when it is empty.
 */
export function quoteForDay(pool: readonly Quote[], day: string): Quote {
  const list = pool.length > 0 ? pool : FALLBACK_QUOTES;
  let hash = 2166136261; // FNV-1a
  for (const char of day) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return list[hash % list.length] ?? FALLBACK_QUOTES[0]!;
}

/**
 * Today's quote, from storage only (never waits on the network): from the cached ZenQuotes batch
 * when there is one, else a built-in quote.
 */
export async function loadTodaysQuote(): Promise<Quote & { fromApi: boolean }> {
  try {
    const stored = await chrome.storage.local.get(QUOTE_CACHE_KEY);
    const cache = QuoteCacheSchema.safeParse(stored[QUOTE_CACHE_KEY]);
    const pool = cache.success ? cache.data.quotes : [];
    return { ...quoteForDay(pool, dayKey()), fromApi: pool.length > 0 };
  } catch {
    return { ...quoteForDay([], dayKey()), fromApi: false };
  }
}
