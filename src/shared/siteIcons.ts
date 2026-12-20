/**
 * A UI cache, separate from app state (ADR 0004): each site's favicon as a small PNG data URL,
 * saved the last time the browser's own icon cache had a real one for it. The browser's copy can
 * go missing for a blocked site, so the popup and block page fall back to this one. Stays on
 * this device.
 */
const KEY = 'siteIcons';
const LEGACY_KEY = 'iconPages'; // earlier cache of page addresses, replaced by this one
const MAX_ENTRIES = 200;
const MAX_LENGTH = 50_000; // a 64px PNG is a few KB; anything far bigger is not ours

export type SiteIcons = Record<string, string>;

/** Keeps only entries that are PNG data URLs of a sane size. */
export function parseSiteIcons(raw: unknown): SiteIcons {
  if (typeof raw !== 'object' || raw === null) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === 'string' &&
        entry[1].startsWith('data:image/png;base64,') &&
        entry[1].length <= MAX_LENGTH,
    ),
  );
}

/** Adds or refreshes one host, dropping the oldest entries past the limit. */
export function withSiteIcon(icons: SiteIcons, host: string, dataUrl: string): SiteIcons {
  const next = { ...icons };
  delete next[host];
  next[host] = dataUrl;
  return Object.fromEntries(Object.entries(next).slice(-MAX_ENTRIES));
}

export async function getSiteIcon(host: string): Promise<string | undefined> {
  const stored = await chrome.storage.local.get(KEY);
  return parseSiteIcons(stored[KEY])[host];
}

// Several icons render at once in the popup; queue writes so they don't overwrite each other.
let writes: Promise<void> = Promise.resolve();

export function saveSiteIcon(host: string, dataUrl: string): Promise<void> {
  writes = writes
    .then(async () => {
      const stored = await chrome.storage.local.get(KEY);
      const icons = parseSiteIcons(stored[KEY]);
      if (icons[host] === dataUrl) return;
      await chrome.storage.local.set({ [KEY]: withSiteIcon(icons, host, dataUrl) });
      await chrome.storage.local.remove(LEGACY_KEY);
    })
    .catch(() => {});
  return writes;
}
