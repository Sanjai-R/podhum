# 0005. Plain Vite multi-entry build instead of an extension plugin

- Status: Accepted
- Date: 2026-12-20

## Context

A Chrome extension is several programs in one package: HTML pages (popup, banner) and a service worker, wired together by `manifest.json`. The manifest needs fixed file paths, while bundlers like hashed names.

## Decision

One `vite.config.ts` with three inputs: `popup`, `banner` and `service-worker`.

- The service worker is emitted at a fixed path (`dist/service-worker.js`). Everything else gets hashed names under `dist/assets/`.
- `public/manifest.json` is copied unchanged and references the built paths.
- Vendor code is split into readable `react` and `zod` chunks. React is never imported by the worker.
- `npm run dev` rebuilds on change (`vite build --watch`). `npm run preview:ui` serves the pages in a normal browser with a development-only Chrome API mock (`src/dev/`), which production builds strip.

## Alternatives considered

| Option            | Why not                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| CRXJS Vite plugin | Hot reload inside the extension, but its maintenance has been uneven, and it hides how entries and manifest connect |
| WXT               | See ADR 0001                                                                                                        |

## Consequences

- After a rebuild, reload the extension on `chrome://extensions`. There is no hot reload inside Chrome.
- Every build step is in one readable config file.
