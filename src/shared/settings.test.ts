import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateSettings } from './reducers';
import { MessageSchema } from './schema';
import { DEFAULT_STATE, loadState, migrateSettings } from './storage';
import { resolveTheme } from './theme';

describe('migrateSettings', () => {
  it('gives a new install Tanglish messages and the system theme', () => {
    expect(migrateSettings({})).toEqual({ messageStyle: 'tanglish', theme: 'system' });
  });

  it('keeps an install saved before settings existed on motivational quotes', () => {
    expect(migrateSettings({ schemaVersion: 1, rules: [] }).messageStyle).toBe('motivational');
  });

  it('keeps saved choices', () => {
    const settings = { messageStyle: 'motivational', theme: 'dark' };
    expect(migrateSettings({ schemaVersion: 1, settings })).toEqual(settings);
  });

  it('resets only the field that is broken', () => {
    expect(
      migrateSettings({ schemaVersion: 1, settings: { messageStyle: 'shouting', theme: 'light' } }),
    ).toEqual({ messageStyle: 'tanglish', theme: 'light' });
    expect(migrateSettings({ schemaVersion: 1, settings: 'broken' })).toEqual(
      DEFAULT_STATE.settings,
    );
  });
});

describe('updateSettings', () => {
  it('changes only the fields given', () => {
    const { state, result } = updateSettings(DEFAULT_STATE, { theme: 'dark' });
    expect(result.settings).toEqual({ messageStyle: 'tanglish', theme: 'dark' });
    expect(state.rules).toBe(DEFAULT_STATE.rules);
  });
});

describe('setSettings message', () => {
  it('accepts known values and rejects anything else', () => {
    const parse = (settings: unknown) => MessageSchema.safeParse({ type: 'setSettings', settings });
    expect(parse({ messageStyle: 'motivational' }).success).toBe(true);
    expect(parse({ messageStyle: 'loud' }).success).toBe(false);
    expect(parse({ theme: 'dark', admin: true }).success).toBe(false);
  });
});

describe('resolveTheme', () => {
  it('follows the system only when set to system', () => {
    expect(resolveTheme('system', true)).toBe('light');
    expect(resolveTheme('system', false)).toBe('dark');
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
  });
});

describe('preference persistence', () => {
  let store: Record<string, unknown>;

  beforeEach(() => {
    store = { schemaVersion: 1, rules: [], nextRuleId: 1, stats: {} };
    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: async () => structuredClone(store),
          set: async (items: Record<string, unknown>) => {
            store = { ...store, ...structuredClone(items) };
          },
        },
      },
    });
  });

  it('saves a change through the service worker and reads it back later', async () => {
    const { handleMessage } = await import('../background/handlers');
    const response = await handleMessage({
      type: 'setSettings',
      settings: { messageStyle: 'tanglish' },
    });
    expect(response).toEqual({
      ok: true,
      data: { settings: { messageStyle: 'tanglish', theme: 'system' } },
    });
    // A new browser session starts from storage alone.
    expect((await loadState()).settings.messageStyle).toBe('tanglish');
  });

  it('refuses an invalid change and leaves storage alone', async () => {
    const { handleMessage } = await import('../background/handlers');
    expect(await handleMessage({ type: 'setSettings', settings: { theme: 'neon' } })).toEqual({
      ok: false,
      error: 'Invalid message.',
    });
    expect('settings' in store).toBe(false);
  });
});
