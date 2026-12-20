# Podhum

> Enough scrolling. Back to what matters.

A Chrome extension that blocks distracting websites, or only the section of a site that distracts you, and shows a focus page where the site would have loaded. It runs in Chrome and other Chromium browsers such as Brave.

_Podhum_ (போதும்) is Tamil for "enough". Block distractions, not the internet.

![Podhum demo: block only linkedin.com/feed from the popup, and the next visit shows a calm focus page](docs/launch/store/demo.gif)

[Install Podhum](https://podhum.vercel.app/#get)

## Why

People who use website blockers complain that they are easy to bypass, block a whole platform when one feed is the problem, flash the blocked page before hiding it, charge for basic features and ask for access to every site. I built Podhum to answer those complaints, and the [decision records](docs/decisions/) explain each choice.

## Features (Phase 1)

- Block the site you are on with one click, or only one section of it, such as `youtube.com/shorts`.
- Chrome redirects a blocked page before it loads, so it never flashes on screen ([ADR 0002](docs/decisions/0002-blocking-with-declarative-net-request.md)).
- Moving inside a single-page app counts too: going from the YouTube home page to Shorts shows the focus page.
- The focus page names the rule that blocked the site and counts how many times you were stopped today.
- It talks like a Tamil friend: a Tanglish line written for the site you tried to open, bundled with the extension and never fetched. Prefer calm quotes? Switch to Motivational in Settings ([ADR 0007](docs/decisions/0007-tanglish-block-messages.md)).
- Allow rules beat block rules, so `youtube.com/feed/subscriptions` can stay open while the rest of YouTube is blocked.
- You can pause or delete any rule, and undo a delete.
- Every 5 minutes the extension compares Chrome's rules with its saved rules and repairs any difference.
- Nothing leaves your device. There is no account or server, the extension never reads your history, and it asks for access one site at a time ([ADR 0003](docs/decisions/0003-per-site-host-permissions.md)).
- Dark and light themes follow your system setting, or the one you pick in Settings. Everything works from the keyboard and respects reduced motion.

## Launch kit

The install website and privacy policy are in [site/](site/). Vercel builds the site and a downloadable extension ZIP with `npm run build:site`.

The website offers the built extension and its MIT-licensed source as separate downloads. To update a manual installation, replace the files in the same folder and click **Reload** on the extensions page.

## Getting started

Requires Node 22+.

```bash
npm install
npm run build
```

Then in Chrome:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `dist/` folder.
3. Pin Podhum, open any site, and click **Block**.

In Brave, use `brave://extensions` for the same steps.

While developing, `npm run dev` rebuilds on every change. Reload the extension on `chrome://extensions` to pick up the new build.

To work on the UI without loading the extension, run `npm run preview:ui` and open `http://localhost:5173/src/popup/index.html` or `http://localhost:5173/src/banner/index.html#https://reddit.com`. A mock of the Chrome APIs, included only in development builds, makes the pages work in a normal tab.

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

- Only the service worker writes state. The popup and banner send typed messages, and the service worker validates each one with zod before handling it ([ADR 0004](docs/decisions/0004-local-first-storage-with-validated-schema.md)).
- Rule matching, regex compilation and state changes are pure functions, so the unit tests run without Chrome.
- One Vite config builds the popup, banner and service worker ([ADR 0005](docs/decisions/0005-plain-vite-multi-entry-build.md)).

## Permissions

| Permission                            | Why                                                    |
| ------------------------------------- | ------------------------------------------------------ |
| `storage`                             | Save rules and daily counts on this device             |
| `declarativeNetRequestWithHostAccess` | Redirect blocked pages to the banner before they load  |
| `activeTab`                           | Read the current tab's address when you open the popup |
| `alarms`                              | Run the 5-minute self-check                            |
| `favicon`                             | Show site icons from the browser's own icon cache      |
| `https://zenquotes.io/*`              | Fetch the daily batch of quotes for the focus page     |
| Site access (optional, per site)      | Requested only when you block that site                |

The only network request Podhum makes on its own is that once-a-day quote fetch. It sends no cookies, no referrer and nothing about your rules or browsing. Site icons come from the browser's local icon cache, and a small copy of each is kept on your device so blocked sites keep their icon.

## Roadmap (MVP)

- [x] Phase 1: blocking engine, popup and focus page
- [ ] Phase 2: focus timer and daily time limits
- [ ] Phase 3: schedules, site packs, commitment mode and an emergency pass
- [ ] Phase 4: dashboard, onboarding, insights and a privacy page
- [ ] Phase 5: end-to-end tests, backup and export

## License

MIT. See [LICENSE](LICENSE).
