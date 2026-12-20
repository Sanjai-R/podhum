import { useEffect, useRef, useState, type ReactNode } from 'react';
import { send } from '../shared/messaging';
import { findBlockingRule, hostOf, parseBlockedUrl, patternLabel } from '../shared/rules';
import type { Rule } from '../shared/schema';
import { loadState } from '../shared/storage';
import { dayKey } from '../shared/time';
import { Button } from '../ui/Button';
import { ArrowLeftIcon } from '../ui/icons';
import { Logo } from '../ui/Logo';
import { SiteAvatar } from '../ui/SiteAvatar';

const HEADLINES = ['This can wait.', 'Back to what matters.', 'Not right now.', 'Stay with it.'];

function useRules(): Rule[] | null {
  const [rules, setRules] = useState<Rule[] | null>(null);
  useEffect(() => {
    const load = () => void loadState().then((s) => setRules(s.rules));
    load();
    chrome.storage.onChanged.addListener(load);
    return () => chrome.storage.onChanged.removeListener(load);
  }, []);
  return rules;
}

/** Counts this visit once, even under StrictMode's double effects. */
function useTodayBlocks(blockedUrl: string | null): number | null {
  const [count, setCount] = useState<number | null>(null);
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    const request = blockedUrl
      ? send({ type: 'recordBlock', url: blockedUrl })
      : loadState().then((s) => ({ todayBlocks: s.stats[dayKey()]?.blocks ?? 0 }));
    request.then((r) => setCount(r.todayBlocks)).catch(() => setCount(null));
  }, [blockedUrl]);
  return count;
}

async function goToNewTab() {
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id !== undefined) await chrome.tabs.update(tab.id, { url: 'chrome://newtab/' });
}

async function closeTab() {
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id !== undefined) await chrome.tabs.remove(tab.id);
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3 text-sm">
      <dt className="text-ink-3">{label}</dt>
      <dd className="truncate text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

export function Banner() {
  const [blockedUrl] = useState(() => parseBlockedUrl(window.location.hash));
  const [headline] = useState(() => HEADLINES[Math.floor(Math.random() * HEADLINES.length)]);
  const rules = useRules();
  const todayBlocks = useTodayBlocks(blockedUrl);

  const host = blockedUrl ? hostOf(blockedUrl) : null;
  const rule = rules && blockedUrl ? findBlockingRule(rules, blockedUrl) : null;
  const unblocked = rules !== null && blockedUrl !== null && rule === null;

  useEffect(() => {
    document.title = host ? `${host} is blocked · Intent` : 'Blocked · Intent';
  }, [host]);

  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-16">
      <Backdrop />

      <main className="w-full max-w-[460px] animate-rise">
        <div className="mb-8 flex justify-center">
          <Logo size={44} className="drop-shadow-[0_10px_30px_var(--ff-glow)]" />
        </div>

        <section className="rounded-[28px] bg-surface/80 p-8 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.8)] ring-1 ring-line-strong backdrop-blur-xl ring-inset">
          {host && (
            <div className="mb-6 flex justify-center">
              <span className="inline-flex items-center gap-2.5 rounded-full bg-surface-2 py-1.5 pr-4 pl-1.5 ring-1 ring-line ring-inset">
                <SiteAvatar host={host} size="sm" />
                <span className="text-sm font-medium text-ink-2">{host}</span>
              </span>
            </div>
          )}

          {unblocked ? (
            <Unblocked host={host ?? 'This site'} url={blockedUrl} />
          ) : (
            <>
              <h1 className="text-center text-[34px] leading-tight font-semibold tracking-[-0.02em] text-balance">
                {headline}
              </h1>
              <p className="mx-auto mt-3 max-w-[34ch] text-center text-[15px] leading-relaxed text-ink-2">
                You blocked {host ?? 'this page'} to protect your focus. It will still be here
                later.
              </p>

              <dl className="mt-8 divide-y divide-line border-y border-line">
                <Fact label="Blocked by">
                  {rule ? `${patternLabel(rule)} · ${rule.path ? 'section' : 'whole site'}` : '—'}
                </Fact>
                <Fact label="Active">Always on</Fact>
                <Fact label="Today">
                  {todayBlocks === null
                    ? '—'
                    : `${todayBlocks} ${todayBlocks === 1 ? 'distraction' : 'distractions'} avoided`}
                </Fact>
              </dl>

              <div className="mt-8 flex flex-col gap-2.5">
                <Button size="lg" autoFocus onClick={() => void goToNewTab()}>
                  <ArrowLeftIcon /> Back to work
                </Button>
                <Button size="lg" variant="ghost" onClick={() => void closeTab()}>
                  Close this tab
                </Button>
              </div>
            </>
          )}
        </section>

        <div className="mt-6 space-y-1 text-center text-xs text-ink-3">
          {!unblocked && <p>Change rules from the Intent icon in your toolbar.</p>}
          <p className="text-ink-3/70">Block distractions, not the internet.</p>
        </div>
      </main>
    </div>
  );
}

function Unblocked({ host, url }: { host: string; url: string | null }) {
  return (
    <div className="text-center">
      <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em]">
        {host} isn&rsquo;t blocked anymore
      </h1>
      <p className="mt-3 text-[15px] text-ink-2">The rule was turned off or removed.</p>
      {url && (
        <Button size="lg" className="mt-8 w-full" onClick={() => window.location.replace(url)}>
          Continue to {host}
        </Button>
      )}
    </div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute top-[-20%] left-1/2 h-[70vh] w-[70vh] -translate-x-1/2 rounded-full bg-glow blur-[120px]" />
      <div className="absolute right-[-10%] bottom-[-25%] h-[50vh] w-[50vh] rounded-full bg-glow opacity-60 blur-[140px]" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(var(--ff-line) 1px, transparent 1px), linear-gradient(90deg, var(--ff-line) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse at center, black 20%, transparent 70%)',
        }}
      />
    </div>
  );
}
