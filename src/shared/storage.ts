import { RuleSchema, SCHEMA_VERSION, StoredStateSchema, type StoredState } from './schema';

export const DEFAULT_STATE: StoredState = {
  schemaVersion: SCHEMA_VERSION,
  rules: [],
  nextRuleId: 1,
  stats: {},
};

/**
 * Brings whatever is in storage up to the current schema. Never throws:
 * a corrupt store keeps every rule that still validates instead of wiping the user's setup.
 * Future schema versions add a step here (v1 -> v2 -> ...).
 */
export function migrate(raw: Record<string, unknown>): StoredState {
  const parsed = StoredStateSchema.safeParse({ ...DEFAULT_STATE, ...raw });
  if (parsed.success) return parsed.data;

  const rules = Array.isArray(raw.rules)
    ? raw.rules.flatMap((candidate: unknown) => {
        const rule = RuleSchema.safeParse(candidate);
        return rule.success ? [rule.data] : [];
      })
    : [];
  const nextRuleId = rules.reduce((next, rule) => Math.max(next, rule.id + 1), 1);
  return { ...DEFAULT_STATE, rules, nextRuleId };
}

export async function loadState(): Promise<StoredState> {
  return migrate(await chrome.storage.local.get(null));
}

export async function saveState(state: StoredState): Promise<void> {
  await chrome.storage.local.set(state);
}
