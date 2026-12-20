import {
  MessageStyleSchema,
  RuleSchema,
  SCHEMA_VERSION,
  StoredStateSchema,
  ThemeSchema,
  type Settings,
  type StoredState,
} from './schema';

/** Settings for a new install. Tanglish messages are the default (ADR 0007). */
export const DEFAULT_SETTINGS: Settings = { messageStyle: 'tanglish', theme: 'system' };

export const DEFAULT_STATE: StoredState = {
  schemaVersion: SCHEMA_VERSION,
  rules: [],
  nextRuleId: 1,
  stats: {},
  settings: DEFAULT_SETTINGS,
};

/**
 * Settings from storage, one field at a time, so a bad value resets only itself. An install
 * saved before settings existed keeps what it had: motivational quotes.
 */
export function migrateSettings(raw: Record<string, unknown>): Settings {
  const savedBeforeSettings = 'schemaVersion' in raw && !('settings' in raw);
  const base: Settings = savedBeforeSettings
    ? { ...DEFAULT_SETTINGS, messageStyle: 'motivational' }
    : DEFAULT_SETTINGS;
  const stored =
    raw.settings && typeof raw.settings === 'object'
      ? (raw.settings as Record<string, unknown>)
      : {};
  return {
    messageStyle: MessageStyleSchema.catch(base.messageStyle).parse(stored.messageStyle),
    theme: ThemeSchema.catch(base.theme).parse(stored.theme),
  };
}

/**
 * Brings whatever is in storage up to the current schema. Never throws:
 * a corrupt store keeps every rule that still validates instead of wiping the user's setup.
 * Future schema versions add a step here (v1 -> v2 -> ...).
 */
export function migrate(raw: Record<string, unknown>): StoredState {
  const settings = migrateSettings(raw);
  const parsed = StoredStateSchema.safeParse({ ...DEFAULT_STATE, ...raw, settings });
  if (parsed.success) return parsed.data;

  const rules = Array.isArray(raw.rules)
    ? raw.rules.flatMap((candidate: unknown) => {
        const rule = RuleSchema.safeParse(candidate);
        return rule.success ? [rule.data] : [];
      })
    : [];
  const nextRuleId = rules.reduce((next, rule) => Math.max(next, rule.id + 1), 1);
  return { ...DEFAULT_STATE, rules, nextRuleId, settings };
}

export async function loadState(): Promise<StoredState> {
  return migrate(await chrome.storage.local.get(null));
}

export async function saveState(state: StoredState): Promise<void> {
  await chrome.storage.local.set(state);
}
