import { compileDnrRules, findBlockingRule, originPattern, type DnrRule } from '../shared/rules';
import type { Rule } from '../shared/schema';
import { createSerialQueue } from '../shared/serial';

/**
 * Two layers of enforcement (docs/decisions/0002-blocking-with-declarative-net-request.md):
 * 1. DNR redirect rules: Chrome swaps a blocked navigation for the banner before any byte loads.
 * 2. Tab URL fallback: catches in-app navigation (e.g. YouTube home -> /shorts via pushState)
 *    and tabs that were already open when a rule was added.
 */

export const BANNER_PATH = 'src/banner/index.html';
export const bannerUrl = (): string => chrome.runtime.getURL(BANNER_PATH);

const serial = createSerialQueue();

const fingerprint = (rule: DnrRule | chrome.declarativeNetRequest.Rule): string =>
  JSON.stringify([
    rule.id,
    rule.priority,
    rule.action.type,
    'redirect' in rule.action ? (rule.action.redirect?.regexSubstitution ?? null) : null,
    rule.condition.regexFilter ?? null,
  ]);

/**
 * Makes Chrome's dynamic rules match the stored rules. Idempotent: does nothing when they
 * already agree, so it doubles as the periodic self-check (PRD FR-8).
 * Returns true when it had to repair or update the browser's rules.
 */
export function syncDnrRules(rules: readonly Rule[]): Promise<boolean> {
  return serial(async () => {
    const desired = compileDnrRules(
      rules.filter((rule) => rule.enabled),
      bannerUrl(),
    );
    const existing = await chrome.declarativeNetRequest.getDynamicRules();

    const want = desired.map(fingerprint).sort().join('\n');
    const have = existing.map(fingerprint).sort().join('\n');
    if (want === have) return false;

    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: existing.map((rule) => rule.id),
      // DnrRule is a structural subset of chrome.declarativeNetRequest.Rule.
      addRules: desired as chrome.declarativeNetRequest.Rule[],
    });
    return true;
  });
}

function isBannerUrl(url: string): boolean {
  return url.startsWith(chrome.runtime.getURL(''));
}

/** Sends a tab showing a blocked URL to the banner. Returns true if it did. */
export async function enforceTab(
  tabId: number,
  url: string,
  rules: readonly Rule[],
): Promise<boolean> {
  if (isBannerUrl(url) || !findBlockingRule(rules, url)) return false;
  await chrome.tabs.update(tabId, { url: `${bannerUrl()}#${encodeURIComponent(url)}` });
  return true;
}

/**
 * Applies new rules to tabs that are already open. Chrome only reveals the URLs of
 * tabs on sites the user granted access to, which is exactly the set we can block.
 */
export async function enforceOpenTabs(rules: readonly Rule[]): Promise<void> {
  const patterns = [
    ...new Set(
      rules.filter((r) => r.enabled && r.kind === 'block').map((r) => originPattern(r.host)),
    ),
  ];
  if (patterns.length === 0) return;

  const tabs = await chrome.tabs.query({ url: patterns });
  await Promise.all(
    tabs.map((tab) =>
      tab.id !== undefined && tab.url ? enforceTab(tab.id, tab.url, rules) : Promise.resolve(false),
    ),
  );
}

export async function hasSiteAccess(host: string): Promise<boolean> {
  return chrome.permissions.contains({ origins: [originPattern(host)] });
}
