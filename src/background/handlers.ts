import * as reducers from '../shared/reducers';
import {
  MessageSchema,
  type Message,
  type PopupState,
  type ResponseMap,
  type Result,
  type StoredState,
} from '../shared/schema';
import { createSerialQueue } from '../shared/serial';
import { loadState, saveState } from '../shared/storage';
import { dayKey } from '../shared/time';
import { enforceOpenTabs, hasSiteAccess, syncDnrRules } from './enforcement';

const serial = createSerialQueue();

/** Load, transform, save: one at a time, so concurrent messages never lose a write. */
function mutate<T>(transition: (state: StoredState) => reducers.Transition<T>): Promise<T> {
  return serial(async () => {
    const { state, result } = transition(await loadState());
    await saveState(state);
    return result;
  });
}

/** Re-applies rules to Chrome and, optionally, to open tabs. */
export async function applyRules(options: { enforceTabs?: boolean } = {}): Promise<void> {
  const { rules } = await loadState();
  await syncDnrRules(rules);
  if (options.enforceTabs) await enforceOpenTabs(rules);
}

async function getPopupState(): Promise<PopupState> {
  const state = await loadState();
  const rules = await Promise.all(
    state.rules.map(async (rule) => ({ ...rule, hasAccess: await hasSiteAccess(rule.host) })),
  );
  return { rules, todayBlocks: state.stats[dayKey()]?.blocks ?? 0 };
}

/** The banner can load twice for one navigation (DNR + tab fallback); count it once. */
const recentBlocks = new Map<string, number>();
const DEDUPE_MS = 3_000;

function isDuplicateBlock(url: string, now: number): boolean {
  for (const [key, at] of recentBlocks) if (now - at > DEDUPE_MS) recentBlocks.delete(key);
  if (recentBlocks.has(url)) return true;
  recentBlocks.set(url, now);
  return false;
}

async function dispatch(message: Message): Promise<ResponseMap[Message['type']]> {
  switch (message.type) {
    case 'getState':
      return getPopupState();

    case 'addRule': {
      const result = await mutate((s) =>
        reducers.addRule(s, message.input, message.kind, Date.now()),
      );
      await applyRules({ enforceTabs: true });
      return result;
    }

    case 'removeRule': {
      const result = await mutate((s) => reducers.removeRule(s, message.id));
      await applyRules();
      return result;
    }

    case 'restoreRule': {
      const result = await mutate((s) => reducers.restoreRule(s, message.rule));
      await applyRules({ enforceTabs: true });
      return result;
    }

    case 'setRuleEnabled': {
      const result = await mutate((s) => reducers.setRuleEnabled(s, message.id, message.enabled));
      await applyRules({ enforceTabs: message.enabled });
      return result;
    }

    case 'recordBlock': {
      if (isDuplicateBlock(message.url, Date.now())) {
        const state = await loadState();
        return { todayBlocks: state.stats[dayKey()]?.blocks ?? 0 };
      }
      return mutate((s) => reducers.recordBlock(s, new Date()));
    }

    case 'setSettings':
      return mutate((s) => reducers.updateSettings(s, message.settings));
  }
}

/**
 * Entry point for every runtime message. Validates the payload first (the extension's
 * equivalent of request-body validation middleware) and always answers with a Result.
 */
export async function handleMessage(raw: unknown): Promise<Result<unknown>> {
  const parsed = MessageSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: 'Invalid message.' };

  try {
    return { ok: true, data: await dispatch(parsed.data) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
