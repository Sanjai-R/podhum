import {
  QUOTE_CACHE_KEY,
  QuoteCacheSchema,
  ZenQuotesResponseSchema,
  filterQuotes,
  type QuoteCache,
} from '../shared/quotes';

const ENDPOINT = 'https://zenquotes.io/api/quotes';
const REFRESH_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 60 * 1000;
const MIN_USABLE = 5;
const TIMEOUT_MS = 8000;

async function readCache(): Promise<QuoteCache | null> {
  const stored = await chrome.storage.local.get(QUOTE_CACHE_KEY);
  const parsed = QuoteCacheSchema.safeParse(stored[QUOTE_CACHE_KEY]);
  return parsed.success ? parsed.data : null;
}

/**
 * Refreshes the quote batch at most once a day, and retries at most once an hour after a failure.
 * The request carries no user data: no cookies, no referrer, no rule or history information.
 * Called from the worker's boot and its 5-minute self-check; failures keep the old cache.
 */
export async function refreshQuotes(now: number = Date.now()): Promise<void> {
  const cache = await readCache();
  if (cache && cache.quotes.length > 0 && now - cache.fetchedAt < REFRESH_MS) return;
  if (cache && now - cache.attemptedAt < RETRY_MS) return;

  let quotes: QuoteCache['quotes'] = [];
  try {
    const response = await fetch(ENDPOINT, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) {
      const body = ZenQuotesResponseSchema.safeParse(await response.json());
      if (body.success) quotes = filterQuotes(body.data).slice(0, 100);
    }
  } catch {
    // Offline or blocked: keep what we have and try again later.
  }

  // Too few usable quotes (offline, rate limited): keep the old batch and retry in an hour.
  const next: QuoteCache =
    quotes.length >= MIN_USABLE
      ? { fetchedAt: now, attemptedAt: now, quotes }
      : { fetchedAt: cache?.fetchedAt ?? 0, attemptedAt: now, quotes: cache?.quotes ?? [] };
  await chrome.storage.local.set({ [QUOTE_CACHE_KEY]: next });
}
