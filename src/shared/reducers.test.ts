import { describe, expect, it } from 'vitest';
import {
  addRule,
  InvalidPatternError,
  recordBlock,
  removeRule,
  restoreRule,
  setRuleEnabled,
} from './reducers';
import { DEFAULT_STATE, migrate } from './storage';

const NOW = 1_700_000_000_000;

describe('addRule', () => {
  it('creates a normalized rule with the next id', () => {
    const { state, result } = addRule(DEFAULT_STATE, 'https://www.reddit.com/', 'block', NOW);
    expect(result.created).toBe(true);
    expect(result.rule).toMatchObject({ id: 1, host: 'reddit.com', path: '', enabled: true });
    expect(state.nextRuleId).toBe(2);
  });

  it('re-enables an existing rule instead of duplicating it', () => {
    const first = addRule(DEFAULT_STATE, 'reddit.com', 'block', NOW);
    const disabled = setRuleEnabled(first.state, 1, false).state;
    const again = addRule(disabled, 'www.reddit.com', 'block', NOW);
    expect(again.result.created).toBe(false);
    expect(again.state.rules).toHaveLength(1);
    expect(again.state.rules[0]?.enabled).toBe(true);
  });

  it('throws on input that is not a website', () => {
    expect(() => addRule(DEFAULT_STATE, 'not a site', 'block', NOW)).toThrow(InvalidPatternError);
  });
});

describe('removeRule and restoreRule', () => {
  it('round-trips a rule with its original id (Undo)', () => {
    const added = addRule(DEFAULT_STATE, 'reddit.com', 'block', NOW);
    const removed = removeRule(added.state, 1);
    expect(removed.state.rules).toHaveLength(0);

    const restored = restoreRule(removed.state, removed.result.rule!);
    expect(restored.result.rule.id).toBe(1);
    expect(restored.state.rules).toHaveLength(1);
  });

  it('does not duplicate a rule that was re-added before Undo', () => {
    const added = addRule(DEFAULT_STATE, 'reddit.com', 'block', NOW);
    const removed = removeRule(added.state, 1);
    const readded = addRule(removed.state, 'reddit.com', 'block', NOW);
    const restored = restoreRule(readded.state, removed.result.rule!);
    expect(restored.state.rules).toHaveLength(1);
  });
});

describe('recordBlock', () => {
  it('increments today and prunes stats past the retention window', () => {
    const state = {
      ...DEFAULT_STATE,
      stats: { '2020-01-01': { blocks: 9 }, '2023-11-14': { blocks: 2 } },
    };
    const { state: next, result } = recordBlock(state, new Date(2023, 10, 14, 12));
    expect(result.todayBlocks).toBe(3);
    expect(next.stats).toEqual({ '2023-11-14': { blocks: 3 } });
  });
});

describe('migrate', () => {
  it('ignores other keys in storage, such as the site icon cache', () => {
    const state = migrate({
      ...DEFAULT_STATE,
      siteIcons: { 'linkedin.com': 'data:image/png;base64,iVBORw0KGgo=' },
    });
    expect(state).toEqual(DEFAULT_STATE);
  });

  it('returns defaults for an empty store', () => {
    expect(migrate({})).toEqual(DEFAULT_STATE);
  });

  it('keeps valid rules from a corrupt store', () => {
    const state = migrate({
      schemaVersion: 1,
      nextRuleId: 'broken',
      rules: [
        { id: 4, host: 'reddit.com', path: '', kind: 'block', enabled: true, createdAt: 1 },
        { id: 'x', host: 42 },
      ],
    });
    expect(state.rules.map((r) => r.id)).toEqual([4]);
    expect(state.nextRuleId).toBe(5);
  });
});
