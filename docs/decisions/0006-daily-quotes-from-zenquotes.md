# 0006. Daily quotes from ZenQuotes, cached, with a built-in fallback

- Status: Accepted
- Date: 2026-12-20

## Context

The focus page shows one short, calm quote under the headline. The user asked for quotes from a public API rather than a fixed list, while site icons stay local.

Options checked on 2026-12-20:

| API                        | Content                  | Browser access                                      |
| -------------------------- | ------------------------ | --------------------------------------------------- |
| ZenQuotes (`zenquotes.io`) | Inspirational quotes     | No CORS header: needs host access to `zenquotes.io` |
| DummyJSON                  | Demo dataset, mixed tone | CORS allowed, no permission                         |
| Quotable                   | General quotes           | Did not respond (service offline)                   |

## Decision

Use ZenQuotes.

- The service worker fetches `https://zenquotes.io/api/quotes` (50 quotes) at most once a day, from its boot and its 5-minute self-check. After a failure it retries at most once an hour.
- The response is validated with zod, then `filterQuotes()` keeps quotes of 20 to 110 characters with no heavy words (evil, death, fear and similar), and drops ZenQuotes' own notices such as its rate-limit message.
- The filtered batch is cached in `chrome.storage.local` under `quoteCache`, separate from app state. The banner shows one quote per day, chosen from the date, so every blocked page that day shows the same line. It reads only from storage and never waits on the network. With no usable cache it uses 8 built-in public-domain quotes.
- The request sends no cookies, no referrer and no user data.
- The banner credits "via ZenQuotes" with a link, as ZenQuotes' free terms require.

## Alternatives considered

| Option               | Why not                                                             |
| -------------------- | ------------------------------------------------------------------- |
| DummyJSON            | No permission needed, but a demo dataset with mixed tone            |
| Fetch on every block | Slower banner, and ZenQuotes limits free use to 5 requests per 30 s |
| Built-in list only   | No network at all, but the user asked for an API                    |

## Consequences

- Chrome shows "Read and change your data on zenquotes.io" at install.
- The extension now makes one network request a day. The README permissions section says so.
- A keyword filter is crude: it can let a gloomy quote through or drop a fine one. The built-in list guarantees the tone when the API is unavailable.
