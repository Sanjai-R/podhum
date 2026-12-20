import { useEffect, useRef, useState } from 'react';
import { patternLabel } from '../../shared/rules';
import type { RuleView } from '../../shared/schema';
import { Button } from '../../ui/Button';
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

/** Rows have a fixed height so the list shows whole rows only, never half of one. */
const ROW_HEIGHT = 56;
const VISIBLE_ROWS = 3;

export function RuleList({ rules, loading, onToggle, onRemove, onGrantAccess }: RuleListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);

  const updateMoreBelow = () => {
    const list = listRef.current;
    if (list) setMoreBelow(list.scrollTop + list.clientHeight < list.scrollHeight - 1);
  };
  useEffect(updateMoreBelow, [rules.length, loading]);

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
    <div className="relative overflow-hidden rounded-xl border border-line bg-surface">
      <ul
        ref={listRef}
        onScroll={updateMoreBelow}
        style={{ maxHeight: ROW_HEIGHT * VISIBLE_ROWS }}
        className="[scrollbar-width:thin] [scrollbar-color:var(--ff-surface-3)_transparent] divide-y divide-line overflow-y-auto"
      >
        {sorted.map((rule) => {
          const label = patternLabel(rule);
          const needsAccess = rule.enabled && !rule.hasAccess;
          return (
            <li
              key={rule.id}
              className="flex items-center gap-3 px-3"
              style={{ height: ROW_HEIGHT }}
            >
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
                {needsAccess ? (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-warn">
                    <KeyIcon width={12} height={12} />
                    Not blocked yet
                  </p>
                ) : (
                  <p className="mt-0.5 text-[13px] text-ink-3">{describe(rule)}</p>
                )}
              </div>
              {needsAccess ? (
                // A switch that is "on" would suggest the site is already blocked; it is not until the
                // browser grants access, so offer that step instead.
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onGrantAccess(rule)}
                  aria-label={`Allow Podhum to block ${label}`}
                  title="Podhum needs access to this site to block it"
                >
                  Allow
                </Button>
              ) : (
                <Toggle
                  checked={rule.enabled}
                  onChange={(enabled) => onToggle(rule, enabled)}
                  label={`Block ${label}`}
                />
              )}
              <RuleMenu label={label} onRemove={() => onRemove(rule)} />
            </li>
          );
        })}
      </ul>
      {moreBelow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-surface to-transparent"
        />
      )}
    </div>
  );
}
