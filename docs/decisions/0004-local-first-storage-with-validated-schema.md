# 0004. Local-first storage, validated with zod, migrated on read

- Status: Accepted
- Date: 2026-12-20

## Context

Reviews of existing blockers cite settings that disappear after updates (PRD P30, P32) and privacy worries about account-based sync (P27). The MV3 service worker is stopped after about 30 seconds idle, so in-memory state is lost at any moment. Several surfaces (popup, banner, worker) read the same data, and messages between them cross a trust boundary.

## Decision

- **All state in `chrome.storage.local`.** No backend, no account. The worker keeps nothing in memory that matters.
- **One schema** (`src/shared/schema.ts`, zod) with a `schemaVersion`. `migrate()` runs on every read, never throws, and salvages valid rules from a corrupt store instead of wiping it.
- **Single writer.** Only the service worker writes. Writes go through a serial queue (load, pure reducer, save), so concurrent messages cannot lose updates.
- **Validated messages.** Every runtime message is parsed with `MessageSchema` before dispatch, the extension's equivalent of request-body validation middleware. Unknown or malformed messages get an error result.
- **Pure reducers** (`src/shared/reducers.ts`) hold all state transitions and are unit tested.

## Consequences

- zod adds about 25 KB gzipped, shared by the worker and the pages.
- A new schema version needs a migration step in `migrate()` and a test.
- Stats are pruned after 90 days, and no browsing history is stored.
- Cross-device sync (Phase 5) can back up through the user's own Chrome profile with `chrome.storage.sync`, still without an Intent account.
