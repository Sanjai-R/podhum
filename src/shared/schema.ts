import { z } from 'zod';

/**
 * Runtime schemas for everything that crosses a trust boundary:
 * data read back from chrome.storage, and messages sent to the service worker.
 * See docs/decisions/0004-local-first-storage-with-validated-schema.md.
 */

export const SCHEMA_VERSION = 1;

export const RuleKindSchema = z.enum(['block', 'allow']);
export type RuleKind = z.infer<typeof RuleKindSchema>;

export const RuleSchema = z.object({
  id: z.number().int().positive(),
  /** Registrable host without "www.", e.g. "youtube.com". Subdomains always match. */
  host: z.string().min(1).max(253),
  /** Optional path prefix, e.g. "/shorts". Empty string means the whole site. */
  path: z.string().max(2048),
  kind: RuleKindSchema,
  enabled: z.boolean(),
  createdAt: z.number().int().nonnegative(),
});
export type Rule = z.infer<typeof RuleSchema>;

export const DailyStatsSchema = z.object({
  /** Times the banner was shown instead of a blocked page. */
  blocks: z.number().int().nonnegative(),
});
export type DailyStats = z.infer<typeof DailyStatsSchema>;

/** What the block page says: inspirational quotes, or Tanglish messages (ADR 0007). */
export const MessageStyleSchema = z.enum(['motivational', 'tanglish']);
export type MessageStyle = z.infer<typeof MessageStyleSchema>;

export const ThemeSchema = z.enum(['system', 'light', 'dark']);
export type Theme = z.infer<typeof ThemeSchema>;

export const SettingsSchema = z.object({
  messageStyle: MessageStyleSchema,
  theme: ThemeSchema,
});
export type Settings = z.infer<typeof SettingsSchema>;

export const StoredStateSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  rules: z.array(RuleSchema),
  nextRuleId: z.number().int().positive(),
  /** Keyed by local date, "YYYY-MM-DD". */
  stats: z.record(z.string(), DailyStatsSchema),
  settings: SettingsSchema,
});
export type StoredState = z.infer<typeof StoredStateSchema>;

const ruleId = z.number().int().positive();

export const MessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('getState') }),
  z.object({
    type: z.literal('addRule'),
    input: z.string().trim().min(1).max(2048),
    kind: RuleKindSchema,
  }),
  z.object({ type: z.literal('removeRule'), id: ruleId }),
  z.object({ type: z.literal('restoreRule'), rule: RuleSchema }),
  z.object({ type: z.literal('setRuleEnabled'), id: ruleId, enabled: z.boolean() }),
  z.object({ type: z.literal('recordBlock'), url: z.string().min(1).max(8192) }),
  z.object({ type: z.literal('setSettings'), settings: SettingsSchema.partial().strict() }),
]);
export type Message = z.infer<typeof MessageSchema>;
export type MessageType = Message['type'];

export interface RuleView extends Rule {
  /** Whether the user granted Chrome site access, without which the rule cannot act. */
  hasAccess: boolean;
}

export interface PopupState {
  rules: RuleView[];
  todayBlocks: number;
}

/** Response payload for each message type. */
export interface ResponseMap {
  getState: PopupState;
  addRule: { rule: Rule; created: boolean };
  removeRule: { rule: Rule | null };
  restoreRule: { rule: Rule };
  setRuleEnabled: { rule: Rule | null };
  recordBlock: { todayBlocks: number };
  setSettings: { settings: Settings };
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };
