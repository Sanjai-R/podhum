import { findBlockingRule, hostOf, matchesUrl, patternLabel } from '../../shared/rules';
import type { RuleView } from '../../shared/schema';
import { Button } from '../../ui/Button';
import { SiteAvatar } from '../../ui/SiteAvatar';

interface CurrentSiteCardProps {
  url: string | null;
  onBanner: boolean;
  rules: RuleView[];
  onBlock: (input: string) => void;
  onToggle: (rule: RuleView, enabled: boolean) => void;
  onGrantAccess: (rule: RuleView) => void;
}

const card =
  'rounded-2xl bg-surface p-4 ring-1 ring-line ring-inset shadow-[0_10px_30px_-18px_rgb(0_0_0/0.6)]';

/** The one-click path (PRD P15): block whatever site the user is looking at. */
export function CurrentSiteCard({
  url,
  onBanner,
  rules,
  onBlock,
  onToggle,
  onGrantAccess,
}: CurrentSiteCardProps) {
  const host = url ? hostOf(url) : null;

  if (!url || !host) {
    return (
      <section className={`${card} text-[13px] leading-relaxed text-ink-2`}>
        Open a website, then block it here in one click.
      </section>
    );
  }

  const path = new URL(url).pathname.replace(/\/+$/, '');
  const firstSegment = path.split('/').filter(Boolean)[0];
  const blockingRule = findBlockingRule(rules, url);
  const ruleWithoutAccess = rules.find(
    (r) => r.enabled && r.kind === 'block' && !r.hasAccess && matchesUrl(r, url),
  );

  let status: string;
  let tone = 'text-ink-3';
  if (ruleWithoutAccess) {
    status = 'Blocked once you allow site access';
    tone = 'text-warn';
  } else if (blockingRule) {
    status = `Blocked by ${patternLabel(blockingRule)}`;
    tone = 'text-accent';
  } else {
    status = onBanner ? 'No longer blocked' : 'Not blocked';
  }

  return (
    <section className={`${card} animate-rise`} aria-label="Current site">
      <div className="flex items-center gap-3">
        <SiteAvatar host={host} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold tracking-tight">{host}</p>
          <p className={`truncate text-[13px] ${tone}`}>{status}</p>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        {ruleWithoutAccess ? (
          <Button className="flex-1" onClick={() => onGrantAccess(ruleWithoutAccess)}>
            Allow access to {host}
          </Button>
        ) : blockingRule ? (
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => onToggle(blockingRule, false)}
          >
            Turn off this rule
          </Button>
        ) : (
          <>
            <Button
              className="min-w-0 flex-1"
              title={`Block ${host}`}
              onClick={() => onBlock(host)}
            >
              <span className="truncate">Block {host}</span>
            </Button>
            {firstSegment && (
              <Button
                variant="secondary"
                className="max-w-[42%] min-w-0 shrink-0"
                title={`Block only ${host}/${firstSegment}`}
                onClick={() => onBlock(`${host}/${firstSegment}`)}
              >
                <span className="truncate">Only /{firstSegment}</span>
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
