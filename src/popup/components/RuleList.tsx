import { patternLabel } from '../../shared/rules';
import type { RuleView } from '../../shared/schema';
import { KeyIcon, TrashIcon } from '../../ui/icons';
import { SiteAvatar } from '../../ui/SiteAvatar';
import { Toggle } from '../../ui/Toggle';

interface RuleListProps {
  rules: RuleView[];
  loading: boolean;
  onToggle: (rule: RuleView, enabled: boolean) => void;
  onRemove: (rule: RuleView) => void;
  onGrantAccess: (rule: RuleView) => void;
}

export function RuleList({ rules, loading, onToggle, onRemove, onGrantAccess }: RuleListProps) {
  if (loading) {
    return (
      <div className="flex flex-col gap-1.5" aria-busy="true" aria-label="Loading rules">
        {[0, 1].map((i) => (
          <div key={i} className="h-[58px] animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    );
  }

  if (rules.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center">
        <p className="text-[13px] font-medium text-ink-2">Nothing blocked yet</p>
        <p className="mt-1 text-xs text-ink-3">
          Block a whole site, or just the part that distracts you.
        </p>
      </div>
    );
  }

  const sorted = [...rules].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <ul className="flex max-h-[232px] [scrollbar-width:thin] [scrollbar-color:var(--ff-surface-3)_transparent] flex-col gap-1.5 overflow-y-auto">
      {sorted.map((rule) => {
        const label = patternLabel(rule);
        return (
          <li
            key={rule.id}
            className="group flex animate-fade items-center gap-3 rounded-xl bg-surface px-3 py-2.5 ring-1 ring-line ring-inset"
          >
            <SiteAvatar host={rule.host} size="sm" muted={!rule.enabled} />
            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-[13px] font-medium ${rule.enabled ? 'text-ink' : 'text-ink-3'}`}
                title={label}
              >
                {rule.host}
                {rule.path && <span className="text-ink-2">{rule.path}</span>}
              </p>
              {rule.enabled && !rule.hasAccess ? (
                <button
                  type="button"
                  onClick={() => onGrantAccess(rule)}
                  className="mt-0.5 inline-flex items-center gap-1 text-left text-xs font-medium whitespace-nowrap text-warn hover:underline"
                >
                  <KeyIcon width={12} height={12} />
                  Allow access to enforce
                </button>
              ) : (
                <p className="mt-0.5 text-xs text-ink-3">
                  {rule.kind === 'allow'
                    ? 'Always allowed'
                    : rule.path
                      ? 'Only this section'
                      : 'Whole site'}
                  {!rule.enabled && ' · Paused'}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onRemove(rule)}
              aria-label={`Remove ${label}`}
              className="grid size-7 place-items-center rounded-lg text-ink-3 opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-surface-3 hover:text-danger focus-visible:opacity-100"
            >
              <TrashIcon width={15} height={15} />
            </button>
            <Toggle
              checked={rule.enabled}
              onChange={(enabled) => onToggle(rule, enabled)}
              label={`Block ${label}`}
            />
          </li>
        );
      })}
    </ul>
  );
}
