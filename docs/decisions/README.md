# Architecture decision records

Short records of decisions that shaped this project: the context, what was chosen, what was rejected, and the consequences. Format: [Michael Nygard's ADR template](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).

| #                                                         | Decision                                                             | Status   |
| --------------------------------------------------------- | -------------------------------------------------------------------- | -------- |
| [0001](0001-tech-stack.md)                                | TypeScript, React, Vite and Tailwind                                 | Accepted |
| [0002](0002-blocking-with-declarative-net-request.md)     | Block with declarativeNetRequest redirects plus a tab-URL fallback   | Accepted |
| [0003](0003-per-site-host-permissions.md)                 | Ask for site access per rule, not for all sites                      | Accepted |
| [0004](0004-local-first-storage-with-validated-schema.md) | Local-first storage, validated with zod, migrated on read            | Accepted |
| [0005](0005-plain-vite-multi-entry-build.md)              | Plain Vite multi-entry build instead of an extension plugin          | Accepted |
| [0006](0006-daily-quotes-from-zenquotes.md)               | Daily quotes from ZenQuotes, cached, with a built-in fallback        | Accepted |
| [0007](0007-tanglish-block-messages.md)                   | Tanglish block messages from a bundled dataset, with a style setting | Accepted |
