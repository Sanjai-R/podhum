import { z } from 'zod';
import dataset from './data/podhum-meme-messages.json';

/**
 * Tanglish block-page messages (ADR 0007). The dataset ships inside the extension, so messages
 * work offline and never wait on the network. Each site has its own list; "default" covers the rest.
 */

/** Shown only when the dataset has nothing usable for a site, not even in "default". */
export const FALLBACK_MESSAGE = 'Scroll pannadhu podhum. Velaiya paaru.';

export const LAST_MESSAGE_KEY = 'lastMemeMessage';

const DEFAULT_CATEGORY = 'default';

/** Short links and old names that belong to a site in the dataset. */
const ALIASES: Readonly<Record<string, string>> = {
  'twitter.com': 'x.com',
  't.co': 'x.com',
  'youtu.be': 'youtube.com',
  'instagr.am': 'instagram.com',
  'redd.it': 'reddit.com',
  'lnkd.in': 'linkedin.com',
};

const EntrySchema = z.object({
  template: z.string(),
  message: z.string().trim().min(1).max(300),
});

/** Site (or "default") -> its messages. Template names stay internal and are dropped here. */
export type Catalog = ReadonlyMap<string, readonly string[]>;

/** Keeps every valid entry and skips the rest, so one broken entry never hides a whole list. */
export function parseCatalog(raw: unknown): Catalog {
  const catalog = new Map<string, string[]>();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return catalog;
  for (const [key, entries] of Object.entries(raw)) {
    if (!Array.isArray(entries)) continue;
    const messages = entries.flatMap((entry: unknown) => {
      const parsed = EntrySchema.safeParse(entry);
      return parsed.success ? [parsed.data.message] : [];
    });
    if (messages.length > 0) catalog.set(key.trim().toLowerCase(), messages);
  }
  return catalog;
}

export const CATALOG: Catalog = parseCatalog(dataset);

/** "https://M.YouTube.com/watch" or "www.youtube.com." -> "m.youtube.com" / "youtube.com". */
export function normalizeHost(input: string): string {
  let host = input.trim().toLowerCase();
  try {
    if (host.includes('://')) host = new URL(host).hostname;
  } catch {
    return '';
  }
  return host.replace(/\.+$/, '').replace(/^www\./, '');
}

/**
 * The dataset list for a host: the host itself or any parent domain, after aliases, so
 * m.youtube.com, old.reddit.com and twitter.com all find their site. Null when none matches.
 */
export function categoryFor(host: string, catalog: Catalog): string | null {
  const labels = normalizeHost(host).split('.').filter(Boolean);
  for (let i = 0; i < labels.length - 1; i++) {
    const candidate = labels.slice(i).join('.');
    const site = ALIASES[candidate] ?? candidate;
    if (site !== DEFAULT_CATEGORY && catalog.has(site)) return site;
  }
  return null;
}

/** A random message, never the one shown last time when there is another to choose. */
export function pickMessage(
  messages: readonly string[],
  last: string | null,
  random: () => number = Math.random,
): string {
  const choices = messages.length > 1 ? messages.filter((m) => m !== last) : messages;
  if (choices.length === 0) return FALLBACK_MESSAGE;
  return choices[Math.min(Math.floor(random() * choices.length), choices.length - 1)]!;
}

/** The message for a blocked host: its site's list, else "default", else the built-in line. */
export function messageFor(
  host: string,
  catalog: Catalog,
  last: string | null,
  random: () => number = Math.random,
): string {
  const site = categoryFor(host, catalog);
  const messages = (site && catalog.get(site)) || catalog.get(DEFAULT_CATEGORY) || [];
  return pickMessage(messages, last, random);
}

/**
 * The next message for a blocked host, remembering it so the following block page shows a
 * different one. Reads and writes storage only; any failure still returns a message.
 */
export async function nextMessage(host: string): Promise<string> {
  let last: string | null = null;
  try {
    const stored = await chrome.storage.local.get(LAST_MESSAGE_KEY);
    const value: unknown = stored[LAST_MESSAGE_KEY];
    last = typeof value === 'string' ? value : null;
  } catch {
    // No memory of the last message; a repeat is possible but harmless.
  }
  const message = messageFor(host, CATALOG, last);
  chrome.storage.local.set({ [LAST_MESSAGE_KEY]: message }).catch(() => undefined);
  return message;
}
