import { parsePattern, samePattern } from './rules';
import type { Rule, RuleKind, Settings, StoredState } from './schema';
import { dayKey, daysAgo } from './time';

/**
 * Pure state transitions. The service worker loads state, applies one of these,
 * and saves the result inside a serial queue, so writes never interleave.
 */

export interface Transition<T> {
  state: StoredState;
  result: T;
}

export const STATS_RETENTION_DAYS = 90;

export class InvalidPatternError extends Error {
  constructor(input: string) {
    super(`"${input}" is not a website. Try reddit.com or youtube.com/shorts.`);
    this.name = 'InvalidPatternError';
  }
}

export function addRule(
  state: StoredState,
  input: string,
  kind: RuleKind,
  now: number,
): Transition<{ rule: Rule; created: boolean }> {
  const pattern = parsePattern(input);
  if (!pattern) throw new InvalidPatternError(input);

  const existing = state.rules.find((rule) => rule.kind === kind && samePattern(rule, pattern));
  if (existing) {
    const rule = { ...existing, enabled: true };
    return {
      state: { ...state, rules: state.rules.map((r) => (r.id === rule.id ? rule : r)) },
      result: { rule, created: false },
    };
  }

  const rule: Rule = {
    id: state.nextRuleId,
    host: pattern.host,
    path: pattern.path,
    kind,
    enabled: true,
    createdAt: now,
  };
  return {
    state: { ...state, rules: [...state.rules, rule], nextRuleId: state.nextRuleId + 1 },
    result: { rule, created: true },
  };
}

export function removeRule(state: StoredState, id: number): Transition<{ rule: Rule | null }> {
  const rule = state.rules.find((r) => r.id === id) ?? null;
  return {
    state: { ...state, rules: state.rules.filter((r) => r.id !== id) },
    result: { rule },
  };
}

/** Puts back a rule removed moments ago (Undo), keeping its id when still free. */
export function restoreRule(state: StoredState, rule: Rule): Transition<{ rule: Rule }> {
  const duplicate = state.rules.find((r) => r.kind === rule.kind && samePattern(r, rule));
  if (duplicate) return { state, result: { rule: duplicate } };

  const idTaken = state.rules.some((r) => r.id === rule.id);
  const restored = idTaken ? { ...rule, id: state.nextRuleId } : rule;
  return {
    state: {
      ...state,
      rules: [...state.rules, restored].sort((a, b) => a.createdAt - b.createdAt),
      nextRuleId: Math.max(state.nextRuleId, restored.id + 1),
    },
    result: { rule: restored },
  };
}

export function setRuleEnabled(
  state: StoredState,
  id: number,
  enabled: boolean,
): Transition<{ rule: Rule | null }> {
  let updated: Rule | null = null;
  const rules = state.rules.map((r) => {
    if (r.id !== id) return r;
    updated = { ...r, enabled };
    return updated;
  });
  return { state: { ...state, rules }, result: { rule: updated } };
}

/** Counts one avoided distraction today and drops stats older than the retention window. */
export function recordBlock(state: StoredState, now: Date): Transition<{ todayBlocks: number }> {
  const today = dayKey(now);
  const cutoff = dayKey(daysAgo(STATS_RETENTION_DAYS, now));
  const todayBlocks = (state.stats[today]?.blocks ?? 0) + 1;

  const stats = Object.fromEntries(
    Object.entries(state.stats).filter(([key]) => key > cutoff && key !== today),
  );
  stats[today] = { blocks: todayBlocks };

  return { state: { ...state, stats }, result: { todayBlocks } };
}

export function updateSettings(
  state: StoredState,
  changes: Partial<Settings>,
): Transition<{ settings: Settings }> {
  const settings = { ...state.settings, ...changes };
  return { state: { ...state, settings }, result: { settings } };
}
