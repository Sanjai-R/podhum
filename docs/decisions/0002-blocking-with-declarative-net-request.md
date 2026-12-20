# 0002. Block with declarativeNetRequest redirects plus a tab-URL fallback

- Status: Accepted
- Date: 2026-12-20

## Context

Two of the most common complaints about existing blockers (PRD P04, P08) are that blocked pages still load, or flash for a moment before being hidden. Manifest V3 removed blocking `webRequest`, and the service worker can be asleep when a navigation starts. Single-page apps such as YouTube also change URLs with `history.pushState`, which never triggers a network request.

## Decision

Two layers:

1. **declarativeNetRequest (DNR) dynamic rules.** Each block rule compiles to a `redirect` rule on `main_frame` requests. Chrome applies it inside the network stack, before any response byte is rendered and without waking the service worker. The redirect uses `regexSubstitution` to append the original URL to the banner's fragment (`banner.html#<url>`), so the banner can explain what was blocked. Allow rules compile to `allow` actions with higher priority than every block rule.
2. **Tab URL fallback.** `chrome.tabs.onUpdated` reports in-page URL changes (pushState) and the service worker redirects the tab if the new URL is blocked. The same check runs on open tabs whenever rules or permissions change.

A self-check alarm every 5 minutes compares Chrome's dynamic rules with storage and repairs any drift (PRD FR-8, P29).

## Alternatives considered

| Option                                   | Why not                                                                            |
| ---------------------------------------- | ---------------------------------------------------------------------------------- |
| Content script hides the page            | Page flashes before the script runs; scripts can be slow on heavy sites            |
| DNR `block` action                       | No flash, but shows Chrome's error page instead of a calm, explanatory banner      |
| DNR `urlFilter` instead of `regexFilter` | 30,000-rule limit instead of 1,000, but cannot pass the original URL to the banner |
| `webNavigation` events for SPAs          | Requires a permission that shows the "Read your browsing history" install warning  |

## Consequences

- At most 1,000 regex rules. Fine for personal lists; site packs (Phase 3) may compile to `urlFilter` rules.
- The banner page must be listed in `web_accessible_resources` so Chrome may redirect web pages to it.
- `regexFilter` is RE2. `toRegexFilter()` mirrors `matchesUrl()`, and unit tests assert they agree on the same URLs.
- The fallback can briefly show the SPA's new view before redirecting. The v1.1 content modules will tighten this for YouTube.
