import type { Rule } from './schema';

/**
 * Pure rule logic: parsing user input, matching URLs, and compiling Chrome
 * declarativeNetRequest (DNR) rules. No chrome.* calls here, so it is unit tested in Node.
 */

export interface SitePattern {
  host: string;
  path: string;
}

/** DNR priorities: any allow rule outranks any block rule (PRD FR-4). */
const ALLOW_PRIORITY_BASE = 10_000;
const MAX_SPECIFICITY = 9_000;

const HOST_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/;

/**
 * Turns what a user types ("https://www.YouTube.com/shorts/", "*.reddit.com")
 * into a normalized { host, path }. Returns null for anything that is not a website.
 */
export function parsePattern(input: string): SitePattern | null {
  let text = input.trim();
  if (!text) return null;

  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(text);
  if (scheme) {
    if (!/^https?$/i.test(scheme[1] ?? '')) return null;
    text = text.slice(scheme[0].length);
  }
  if (text.startsWith('*.')) text = text.slice(2);

  let url: URL;
  try {
    url = new URL(`https://${text}`);
  } catch {
    return null;
  }
  if (url.username || url.password || url.port) return null;

  const host = url.hostname
    .toLowerCase()
    .replace(/\.$/, '')
    .replace(/^www\./, '');
  if (!HOST_RE.test(host)) return null;

  const path = url.pathname.replace(/\/+$/, '');
  return { host, path };
}

export function patternLabel(pattern: SitePattern): string {
  return pattern.host + pattern.path;
}

export function samePattern(a: SitePattern, b: SitePattern): boolean {
  return a.host === b.host && a.path.toLowerCase() === b.path.toLowerCase();
}

/** Host of an http(s) URL without "www.", or null for other schemes and invalid input. */
export function hostOf(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.hostname
      .toLowerCase()
      .replace(/\.$/, '')
      .replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function matchesUrl(pattern: SitePattern, url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (host !== pattern.host && !host.endsWith(`.${pattern.host}`)) return false;
  if (!pattern.path) return true;

  const path = parsed.pathname.toLowerCase();
  const prefix = pattern.path.toLowerCase();
  return path === prefix || path.startsWith(`${prefix}/`);
}

/** Longer host + path = more specific; the most specific matching rule decides. */
export function specificity(pattern: SitePattern): number {
  return Math.min(pattern.host.length + pattern.path.length, MAX_SPECIFICITY);
}

export type RuleActivity = (rule: Rule) => boolean;

/** Phase 1: a rule is active when enabled. Schedules and focus sessions extend this later. */
export const isEnabled: RuleActivity = (rule) => rule.enabled;

/**
 * The rule that blocks `url`, or null if the URL is allowed.
 * Any active allow rule that matches wins over every block rule.
 */
export function findBlockingRule<R extends Rule>(
  rules: readonly R[],
  url: string,
  isActive: RuleActivity = isEnabled,
): R | null {
  const matching = rules.filter((rule) => isActive(rule) && matchesUrl(rule, url));
  if (matching.some((rule) => rule.kind === 'allow')) return null;

  let best: R | null = null;
  for (const rule of matching) {
    if (!best || specificity(rule) > specificity(best)) best = rule;
  }
  return best;
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * RE2-compatible regex (the engine DNR uses) equivalent to matchesUrl().
 * The unit tests check both agree on the same URLs.
 */
export function toRegexFilter(pattern: SitePattern): string {
  const host = escapeRegex(pattern.host);
  const path = pattern.path ? escapeRegex(pattern.path) : '';
  return `^https?://(?:[^/?#@]+\\.)?${host}(?::[0-9]+)?${path}(?:[/?#].*)?$`;
}

/** Shape of the subset of chrome.declarativeNetRequest.Rule this extension creates. */
export interface DnrRule {
  id: number;
  priority: number;
  action: { type: 'redirect'; redirect: { regexSubstitution: string } } | { type: 'allow' };
  condition: {
    regexFilter: string;
    isUrlFilterCaseSensitive: false;
    resourceTypes: ['main_frame'];
  };
}

/**
 * Block rules redirect the top-level navigation to the banner before the page loads,
 * passing the original URL in the fragment (\0 = the whole match). Allow rules punch holes.
 */
export function compileDnrRules(rules: readonly Rule[], bannerUrl: string): DnrRule[] {
  return rules.map((rule) => {
    const condition = {
      regexFilter: toRegexFilter(rule),
      isUrlFilterCaseSensitive: false as const,
      resourceTypes: ['main_frame'] as ['main_frame'],
    };
    if (rule.kind === 'allow') {
      return {
        id: rule.id,
        priority: ALLOW_PRIORITY_BASE + specificity(rule),
        action: { type: 'allow' as const },
        condition,
      };
    }
    return {
      id: rule.id,
      priority: 1 + specificity(rule),
      action: {
        type: 'redirect' as const,
        redirect: { regexSubstitution: `${bannerUrl}#\\0` },
      },
      condition,
    };
  });
}

/** Chrome match pattern covering a host and all its subdomains, for permission requests. */
export function originPattern(host: string): string {
  return `*://*.${host}/*`;
}

/**
 * Reads the blocked URL out of the banner's fragment. DNR substitution inserts it raw;
 * the tab-update fallback inserts it percent-encoded. Accepts both.
 */
export function parseBlockedUrl(hash: string): string | null {
  let value = hash.startsWith('#') ? hash.slice(1) : hash;
  if (/^https?%3a/i.test(value)) {
    try {
      value = decodeURIComponent(value);
    } catch {
      return null;
    }
  }
  return hostOf(value) ? value : null;
}
