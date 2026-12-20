# Intent — Focus Blocker

> Block distractions, not the internet.

A calm, private Chrome extension that blocks distracting websites, or just the distracting part of them, and replaces them with a focus banner instead of an error page.

_"Intent" is a working name._

## Why

Existing blockers are easy to bypass, block whole platforms when only part is distracting, flash the blocked page before hiding it, paywall basic features, and ask for broad permissions without explaining them. Intent is designed around those complaints; see the [decision records](docs/decisions/).

## Features (Phase 1)

- **One-click blocking** of the current site, or just one section (`youtube.com/shorts`).
- **No flash:** Chrome redirects blocked navigations before the page loads ([ADR 0002](docs/decisions/0002-blocking-with-declarative-net-request.md)).
- **Single-page app aware:** catches in-app navigation such as YouTube home → Shorts.
- **Focus banner** that explains which rule blocked the page and counts distractions avoided today.
- **Allow rules** that always win over block rules.
- **Pause, delete, undo** for every rule.
- **Self-healing:** a 5-minute self-check repairs browser rules if they drift from storage.
- **Private by design:** no account, no server, no browsing history, site access requested one site at a time ([ADR 0003](docs/decisions/0003-per-site-host-permissions.md)).
- Dark and light themes that follow the system, keyboard accessible, reduced-motion aware.

## Getting started

Requires Node 22+.

```bash
npm install
npm run build
```

Then in Chrome:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `dist/` folder.
3. Pin Intent, open any site, and click **Block**.

For development, `npm run dev` rebuilds on every change. Reload the extension on `chrome://extensions` afterwards.

To work on UI without loading the extension, run `npm run preview:ui` and open `http://localhost:5173/src/popup/index.html` or `http://localhost:5173/src/banner/index.html#https://reddit.com`. A development-only mock stands in for the Chrome APIs.

## Scripts

| Script                    | What it does                         |
| ------------------------- | ------------------------------------ |
| `npm run build`           | Production build to `dist/`          |
| `npm run dev`             | Rebuild on change                    |
| `npm run preview:ui`      | Serve pages with a mocked Chrome API |
| `npm test`                | Unit tests (Vitest)                  |
| `npm run typecheck`       | TypeScript, strict                   |
| `npm run lint` / `format` | ESLint / Prettier                    |
| `npm run check`           | Everything CI runs                   |
| `npm run icons`           | Regenerate PNG icons from code       |

## Architecture

```
src/
  background/   service worker: message handlers, DNR sync, tab enforcement
  shared/       pure logic (rules, reducers), zod schemas, storage, messaging
  popup/        toolbar popup (React)
  banner/       page shown instead of a blocked site (React)
  ui/           shared components and icons
  styles/       Tailwind entry and design tokens
  dev/          Chrome API mock for UI preview (never shipped)
```

- Only the service worker writes state. Pages send typed messages, which are validated with zod before they are handled ([ADR 0004](docs/decisions/0004-local-first-storage-with-validated-schema.md)).
- Rule matching, regex compilation and state transitions are pure functions, unit tested without Chrome.
- One Vite config builds all entry points ([ADR 0005](docs/decisions/0005-plain-vite-multi-entry-build.md)).

## Permissions

| Permission                            | Why                                                    |
| ------------------------------------- | ------------------------------------------------------ |
| `storage`                             | Save rules and daily counts on this device             |
| `declarativeNetRequestWithHostAccess` | Redirect blocked pages to the banner before they load  |
| `activeTab`                           | Read the current tab's address when you open the popup |
| `alarms`                              | Run the 5-minute self-check                            |
| Site access (optional, per site)      | Requested only when you block that site                |

## Roadmap (MVP)

- [x] **Phase 1:** foundation, blocking engine, popup, banner
- [ ] **Phase 2:** focus timer and daily time limits
- [ ] **Phase 3:** schedules, site packs, commitment mode, emergency pass
- [ ] **Phase 4:** dashboard, onboarding, insights, privacy page
- [ ] **Phase 5:** end-to-end tests, backup and export, Chrome Web Store readiness

## License

To be decided.
