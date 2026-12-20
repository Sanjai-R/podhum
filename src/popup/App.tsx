import { send } from '../shared/messaging';
import { originPattern, parsePattern, patternLabel } from '../shared/rules';
import type { RuleView } from '../shared/schema';
import { Logo } from '../ui/Logo';
import { ShieldIcon } from '../ui/icons';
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
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(120%_100%_at_50%_0%,var(--ff-glow),transparent_70%)] opacity-70"
      />

      <header className="relative flex items-center justify-between px-5 pt-5 pb-4">
        <div className="flex items-center gap-2.5">
          <Logo size={26} />
          <span className="text-[15px] font-semibold tracking-tight">Intent</span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            activeCount > 0 ? 'bg-accent/12 text-accent' : 'bg-surface-2 text-ink-3'
          }`}
        >
          <ShieldIcon width={13} height={13} />
          {activeCount > 0 ? `Protecting · ${activeCount}` : 'Not protecting'}
        </span>
      </header>

      <main className="relative flex flex-col gap-4 px-4 pb-4">
        <CurrentSiteCard
          url={activeTab.url}
          onBanner={activeTab.onBanner}
          rules={rules}
          onBlock={(input) => block(input)}
          onToggle={toggle}
          onGrantAccess={grantAccess}
        />

        <AddRuleForm onSubmit={block} />

        <section aria-labelledby="rules-heading" className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between px-1">
            <h2
              id="rules-heading"
              className="text-xs font-semibold tracking-wide text-ink-3 uppercase"
            >
              Blocked sites
            </h2>
            <span className="text-xs text-ink-3 tabular-nums">{rules.length}</span>
          </div>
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

      <footer className="relative flex items-center justify-between border-t border-line px-5 py-3 text-xs text-ink-3">
        <span>
          <span className="font-semibold text-ink-2 tabular-nums">{state?.todayBlocks ?? 0}</span>{' '}
          distractions avoided today
        </span>
        <span>Private · on-device</span>
      </footer>

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
