import { patternLabel } from '../../shared/rules';
import type { RuleView } from '../../shared/schema';
import { KeyIcon } from '../../ui/icons';
import { SiteIcon } from '../../ui/SiteIcon';
import { Toggle } from '../../ui/Toggle';
import { RuleMenu } from './RuleMenu';

interface RuleListProps {
  rules: RuleView[];
  loading: boolean;
  onToggle: (rule: RuleView, enabled: boolean) => void;
  onRemove: (rule: RuleView) => void;
  onGrantAccess: (rule: RuleView) => void;
}

function describe(rule: RuleView): string {
  const scope =
    rule.kind === 'allow' ? 'Always allowed' : rule.path ? 'Only this path' : 'Entire website';
  return rule.enabled ? scope : `${scope} · Paused`;
}

export function RuleList({ rules, loading, onToggle, onRemove, onGrantAccess }: RuleListProps) {
  if (loading) {
    return (
      <div
        className="h-[112px] animate-pulse rounded-xl bg-surface"
        aria-busy="true"
        aria-label="Loading rules"
      />
    );
  }

  if (rules.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center">
        <p className="text-sm font-medium text-ink-2">Nothing blocked yet</p>
        <p className="mt-1 text-[13px] text-ink-3">
          Block a whole site, or just the part that distracts you.
        </p>
      </div>
    );
  }

  const sorted = [...rules].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <ul className="max-h-[168px] [scrollbar-width:thin] [scrollbar-color:var(--ff-surface-3)_transparent] divide-y divide-line overflow-y-auto">
      {sorted.map((rule) => {
        const label = patternLabel(rule);
        return (
          <li key={rule.id} className="flex items-center gap-3 py-2.5">
            <SiteIcon host={rule.host} size={28} muted={!rule.enabled} />
            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-sm font-medium ${rule.enabled ? 'text-ink' : 'text-ink-3'}`}
                title={label}
              >
                {rule.host}
                {rule.path && (
                  <span className={rule.enabled ? 'text-ink-2' : 'text-ink-3'}>{rule.path}</span>
                )}
              </p>
              {rule.enabled && !rule.hasAccess ? (
                <button
                  type="button"
                  onClick={() => onGrantAccess(rule)}
                  className="mt-0.5 inline-flex items-center gap-1 text-left text-[13px] font-medium whitespace-nowrap text-warn hover:underline"
                >
                  <KeyIcon width={12} height={12} />
                  Allow access to enforce
                </button>
              ) : (
                <p className="mt-0.5 text-[13px] text-ink-3">{describe(rule)}</p>
              )}
            </div>
            <Toggle
              checked={rule.enabled}
              onChange={(enabled) => onToggle(rule, enabled)}
              label={`Block ${label}`}
            />
            <RuleMenu label={label} onRemove={() => onRemove(rule)} />
          </li>
        );
      })}
    </ul>
  );
}
