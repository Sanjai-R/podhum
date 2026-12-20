/* Development-only fake of the chrome.* APIs this extension uses. Never shipped. */
import { originPattern } from '../shared/rules';
import type { StoredState } from '../shared/schema';
import { dayKey } from '../shared/time';

type Listener = (...args: unknown[]) => void;

function event() {
  const listeners = new Set<Listener>();
  return {
    addListener: (fn: Listener) => listeners.add(fn),
    removeListener: (fn: Listener) => listeners.delete(fn),
    emit: (...args: unknown[]) => listeners.forEach((fn) => fn(...args)),
  };
}

/**
 * Query parameters shape the scenario:
 *   ?tab=https://www.youtube.com/watch?v=1   URL of the "active tab" in the popup
 *   ?empty                                   start with no rules
 *   ?style=motivational                      message style (default: tanglish)
 */
export function createChromeMock() {
  const params = new URLSearchParams(window.location.search);
  const now = Date.now();

  let store: Record<string, unknown> = params.has('empty')
    ? {}
    : ({
        schemaVersion: 1,
        nextRuleId: 5,
        stats: { [dayKey()]: { blocks: 7 } },
        settings: {
          messageStyle: params.get('style') === 'motivational' ? 'motivational' : 'tanglish',
          theme: 'system',
        },
        rules: [
          {
            id: 1,
            host: 'reddit.com',
            path: '',
            kind: 'block',
            enabled: true,
            createdAt: now - 4e5,
          },
          {
            id: 2,
            host: 'youtube.com',
            path: '/shorts',
            kind: 'block',
            enabled: true,
            createdAt: now - 3e5,
          },
          { id: 3, host: 'x.com', path: '', kind: 'block', enabled: false, createdAt: now - 2e5 },
          {
            id: 4,
            host: 'instagram.com',
            path: '',
            kind: 'block',
            enabled: true,
            createdAt: now - 1e5,
          },
        ],
      } satisfies StoredState);

  const granted = new Set(['reddit.com', 'youtube.com', 'x.com'].map(originPattern));
  let dynamicRules: unknown[] = [];

  const storageChanged = event();
  const permissionsAdded = event();

  const chromeMock = {
    runtime: {
      id: undefined,
      getURL: (path: string) => `${window.location.origin}/${path.replace(/^\//, '')}`,
      sendMessage: async (message: unknown) => {
        const { handleMessage } = await import('../background/handlers');
        return handleMessage(message);
      },
      openOptionsPage: async () => {
        window.location.href = '/src/options/index.html';
      },
    },
    storage: {
      local: {
        get: async () => structuredClone(store),
        set: async (items: Record<string, unknown>) => {
          store = { ...store, ...structuredClone(items) };
          storageChanged.emit(items, 'local');
        },
      },
      onChanged: storageChanged,
    },
    permissions: {
      contains: async ({ origins }: { origins: string[] }) => origins.every((o) => granted.has(o)),
      request: async ({ origins }: { origins: string[] }) => {
        origins.forEach((o) => granted.add(o));
        permissionsAdded.emit({ origins });
        return true;
      },
      onAdded: permissionsAdded,
      onRemoved: event(),
    },
    declarativeNetRequest: {
      getDynamicRules: async () => dynamicRules,
      updateDynamicRules: async ({ addRules }: { addRules: unknown[] }) => {
        dynamicRules = addRules;
      },
    },
    tabs: {
      query: async (info: { active?: boolean }) =>
        info.active
          ? [{ id: 1, url: params.get('tab') ?? 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }]
          : [],
      update: async (_id: number, props: unknown) => console.info('[mock] tabs.update', props),
      getCurrent: async () => ({ id: 1 }),
      remove: async (id: number) => console.info('[mock] tabs.remove', id),
    },
  };

  return chromeMock as unknown as typeof chrome;
}
