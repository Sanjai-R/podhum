# 0001. TypeScript, React, Vite and Tailwind

- Status: Accepted
- Date: 2026-12-20

## Context

The extension has three surfaces (popup, block banner, later a dashboard) that share a design system, plus a background service worker with non-trivial logic (rule matching, scheduling, timers). The product promises a premium UI and reliability. It is also a portfolio project, so the stack should be one that reviewers recognise and that scales past the MVP.

## Decision

- **TypeScript (strict)** everywhere, including `noUncheckedIndexedAccess`.
- **React 19** for UI surfaces.
- **Vite 8** (Rolldown) as the bundler.
- **Tailwind CSS 4** with semantic design tokens declared once in `src/styles/global.css`.
- **Vitest** for unit tests, **ESLint** + **Prettier** for code quality.

## Alternatives considered

| Option               | Why not                                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Preact               | About 40 KB smaller, but React is more recognisable and popup size is not a bottleneck at this scale                                    |
| Vanilla JS, no build | Fastest to start, but no types and hand-rolled UI state would not scale to the dashboard                                                |
| WXT framework        | Productive, but hides the extension internals (manifest, entry points, service worker lifecycle) this project wants to show and explain |
| CSS Modules          | Cleaner markup, but slower to iterate on visual polish than utility classes                                                             |

## Consequences

- React is about 68 KB gzipped, loaded only by UI pages, never by the service worker.
- Pure logic (`src/shared/rules.ts`, `reducers.ts`) has no React or Chrome dependency, so it is unit tested in Node.
- Theme changes happen in one token file; components use semantic names like `bg-surface` and `text-ink-2`.
