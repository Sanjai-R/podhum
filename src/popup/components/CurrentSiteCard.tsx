import { findBlockingRule, hostOf, matchesUrl, patternLabel } from '../../shared/rules';
import type { RuleView } from '../../shared/schema';
import { Button } from '../../ui/Button';
import { BanIcon } from '../../ui/icons';
import { SiteIcon } from '../../ui/SiteIcon';

interface CurrentSiteCardProps {
  url: string | null;
  rules: RuleView[];
  onBlock: (input: string) => void;
  onToggle: (rule: RuleView, enabled: boolean) => void;
  onGrantAccess: (rule: RuleView) => void;
}

const card = 'rounded-xl border border-line bg-surface p-4';

/** The one-click path (PRD P15): block whatever site the user is looking at. */
export function CurrentSiteCard({
  url,
  rules,
  onBlock,
  onToggle,
  onGrantAccess,
}: CurrentSiteCardProps) {
  const host = url ? hostOf(url) : null;

  if (!url || !host) {
    return (
      <section className={`${card} text-sm leading-relaxed text-ink-2`}>
        Open a website, then block it here in one click.
      </section>
    );
  }

  const segment = new URL(url).pathname.split('/').filter(Boolean)[0];
  const blockingRule = findBlockingRule(rules, url);
  const ruleWithoutAccess = rules.find(
    (r) => r.enabled && r.kind === 'block' && !r.hasAccess && matchesUrl(r, url),
  );

  const badge = ruleWithoutAccess
    ? { text: 'Needs access', tone: 'bg-warn/12 text-warn' }
    : blockingRule
      ? { text: 'Blocked', tone: 'bg-accent/15 text-accent' }
      : { text: 'Allowed', tone: 'bg-surface-3 text-ink-2' };

  return (
    <section className={card} aria-label="Current site">
      <div className="flex items-center gap-3">
        <SiteIcon host={host} pageUrl={url} size={32} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold tracking-tight">{host}</p>
          {segment && <p className="truncate text-[13px] text-ink-3">/{segment}</p>}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.tone}`}>
          {badge.text}
        </span>
      </div>

      <div className="mt-4">
        {ruleWithoutAccess ? (
          <Button className="w-full" onClick={() => onGrantAccess(ruleWithoutAccess)}>
            Allow site access
          </Button>
        ) : blockingRule ? (
          <Button
            variant="secondary"
            className="w-full"
            title={`Turn off ${patternLabel(blockingRule)}`}
            onClick={() => onToggle(blockingRule, false)}
          >
            Turn off this rule
          </Button>
        ) : (
          <>
            <Button className="w-full" aria-label={`Block ${host}`} onClick={() => onBlock(host)}>
              <BanIcon /> Block entire website
            </Button>
            {segment && (
              <Button
                variant="text"
                className="mt-1 w-full"
                aria-label={`Block only ${host}/${segment}`}
                onClick={() => onBlock(`${host}/${segment}`)}
              >
                Block only this path
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
