import { send } from '../shared/messaging';
import { originPattern, parsePattern, patternLabel } from '../shared/rules';
import type { RuleView } from '../shared/schema';
import { Logo } from '../ui/Logo';
import { GearIcon, ShieldIcon } from '../ui/icons';
import { AddRuleForm } from './components/AddRuleForm';
import { CurrentSiteCard } from './components/CurrentSiteCard';
import { RuleList } from './components/RuleList';
import { Toast } from './components/Toast';
import { useActiveTabUrl, usePopupState, useToast } from './hooks';

/**
 * Asks Chrome for access to one site. Must run synchronously inside the click handler
 * (Chrome requires a user gesture), so callers start it before awaiting anything.
 */
function requestSiteAccess(host: string): Promise<boolean> {
  return chrome.permissions.request({ origins: [originPattern(host)] }).catch(() => false);
}

export function App() {
  const { state, error, refresh } = usePopupState();
  const activeTab = useActiveTabUrl();
  const { toast, show, dismiss } = useToast();

  const rules = state?.rules ?? [];
  // Only rules Chrome can actually enforce count as protection.
  const activeCount = rules.filter((r) => r.enabled && r.kind === 'block' && r.hasAccess).length;

  /** Adds a block rule. Returns an error message for invalid input, or null. */
  function block(input: string): string | null {
    const pattern = parsePattern(input);
    if (!pattern) return 'Enter a website, like reddit.com or youtube.com/shorts.';

    // Both start in this same tick: the message saves the rule even if the popup closes
    // while Chrome's permission dialog is open; the service worker enforces once granted.
    const added = send({ type: 'addRule', input, kind: 'block' });
    const access = requestSiteAccess(pattern.host);

    Promise.all([added, access])
      .then(([{ rule, created }]) => {
        const label = patternLabel(rule);
        if (created) {
          show(`Blocked ${label}`, () => void send({ type: 'removeRule', id: rule.id }));
        } else {
          show(`${label} is already blocked`);
        }
        refresh();
      })
      .catch((err: Error) => show(err.message));
    return null;
  }

  function toggle(rule: RuleView, enabled: boolean) {
    if (enabled && !rule.hasAccess) void requestSiteAccess(rule.host);
    send({ type: 'setRuleEnabled', id: rule.id, enabled }).catch((err: Error) => show(err.message));
  }

  function remove(rule: RuleView) {
    send({ type: 'removeRule', id: rule.id })
      .then(({ rule: removed }) => {
        if (!removed) return;
        show(`Removed ${patternLabel(removed)}`, () => {
          void send({ type: 'restoreRule', rule: removed });
        });
      })
      .catch((err: Error) => show(err.message));
  }

  function grantAccess(rule: RuleView) {
    void requestSiteAccess(rule.host).then(refresh);
  }

  return (
    <div className="relative flex w-[360px] flex-col bg-canvas">
      <header className="flex items-center justify-between px-4 pt-4 pb-3">
        <div className="flex items-center gap-2.5">
          <Logo size={28} />
          <span className="font-display text-[22px] leading-none text-accent">podhum.</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 text-[13px] font-medium ${
              activeCount > 0 ? 'text-success' : 'text-ink-3'
            }`}
            title={
              activeCount > 0
                ? `${activeCount} ${activeCount === 1 ? 'rule' : 'rules'} enforced`
                : undefined
            }
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${activeCount > 0 ? 'bg-success' : 'bg-ink-3'}`}
            />
            {activeCount > 0 ? 'Protection active' : 'Not protecting'}
          </span>
          <button
            type="button"
            onClick={() => void chrome.runtime.openOptionsPage()}
            aria-label="Settings"
            title="Settings"
            className="-mr-1 grid size-7 place-items-center rounded-md text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <GearIcon width={18} height={18} />
          </button>
        </div>
      </header>

      <main className="flex flex-col gap-5 px-4 pb-4">
        <CurrentSiteCard
          url={activeTab.url}
          rules={rules}
          onBlock={(input) => block(input)}
          onToggle={toggle}
          onGrantAccess={grantAccess}
        />

        <section aria-labelledby="rules-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 id="rules-heading" className="text-sm font-semibold">
              Blocked websites
            </h2>
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-surface-2 px-1.5 text-xs font-medium text-ink-2 tabular-nums">
              {rules.length}
            </span>
          </div>
          <AddRuleForm onSubmit={block} />
          {error ? (
            <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[13px] text-danger">{error}</p>
          ) : (
            <RuleList
              rules={rules}
              loading={!state}
              onToggle={toggle}
              onRemove={remove}
              onGrantAccess={grantAccess}
            />
          )}
        </section>
      </main>

      <footer className="flex items-center gap-3 border-t border-line px-4 py-3">
        <span className="grid size-10 place-items-center rounded-lg bg-accent/12 text-accent">
          <ShieldIcon width={18} height={18} />
        </span>
        <div className="leading-tight">
          <p className="text-lg font-semibold text-accent tabular-nums">
            {state?.todayBlocks ?? 0}
          </p>
          <p className="text-[13px] text-ink-3">Blocked attempts today</p>
        </div>
        <span className="ml-auto text-xs text-ink-3">Private · on-device</span>
      </footer>

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
