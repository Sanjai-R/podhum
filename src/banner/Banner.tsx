import { useEffect, useRef, useState } from 'react';
import { send } from '../shared/messaging';
import { findBlockingRule, hostOf, parseBlockedUrl, patternLabel } from '../shared/rules';
import type { Rule } from '../shared/schema';
import { loadState } from '../shared/storage';
import { dayKey } from '../shared/time';
import { Button } from '../ui/Button';
import { ArrowLeftIcon, LockIcon, ShieldIcon } from '../ui/icons';
import { SiteIcon } from '../ui/SiteIcon';
import { Logo } from '../ui/Logo';
import { QUOTE_CACHE_KEY, QuoteCacheSchema, quoteForDay, type Quote } from '../shared/quotes';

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

/**
 * Today's quote, read from storage only (never waits on the network): from the daily ZenQuotes
 * batch when cached, else a built-in one.
 */
function useQuote(): (Quote & { fromApi: boolean }) | null {
  const [quote, setQuote] = useState<(Quote & { fromApi: boolean }) | null>(null);
  useEffect(() => {
    chrome.storage.local
      .get(QUOTE_CACHE_KEY)
      .then((stored) => QuoteCacheSchema.safeParse(stored[QUOTE_CACHE_KEY]))
      .then((cache) => {
        const pool = cache.success ? cache.data.quotes : [];
        setQuote({ ...quoteForDay(pool, dayKey()), fromApi: pool.length > 0 });
      })
      .catch(() => setQuote({ ...quoteForDay([], dayKey()), fromApi: false }));
  }, []);
  return quote;
}

async function goToNewTab() {
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id !== undefined) await chrome.tabs.update(tab.id, { url: 'chrome://newtab/' });
}

async function closeTab() {
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id !== undefined) await chrome.tabs.remove(tab.id);
}

export function Banner() {
  const [blockedUrl] = useState(() => parseBlockedUrl(window.location.hash));
  const quote = useQuote();
  const rules = useRules();
  const todayBlocks = useTodayBlocks(blockedUrl);

  const host = blockedUrl ? hostOf(blockedUrl) : null;
  const rule = rules && blockedUrl ? findBlockingRule(rules, blockedUrl) : null;
  const unblocked = rules !== null && blockedUrl !== null && rule === null;
  const protecting = rules?.some((r) => r.enabled && r.kind === 'block') ?? false;

  useEffect(() => {
    document.title = host ? `${host} is blocked · Intent` : 'Blocked · Intent';
  }, [host]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-6 pt-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <Logo size={32} />
          <span className="text-lg font-semibold tracking-tight">Intent</span>
        </div>
        {rules && (
          <span
            className={`inline-flex items-center gap-2 text-sm font-medium ${protecting ? 'text-success' : 'text-ink-3'}`}
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${protecting ? 'bg-success' : 'bg-ink-3'}`}
            />
            {protecting ? 'Protection active' : 'Not protecting'}
          </span>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-6 py-6">
        {unblocked ? (
          <Unblocked host={host ?? 'This site'} url={blockedUrl} />
        ) : (
          <>
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-accent/12 text-accent">
              <ShieldIcon width={28} height={28} />
            </div>

            <h1 className="mt-6 text-center text-[30px] leading-tight font-semibold tracking-[-0.02em] text-balance">
              Is this what you intended?
            </h1>
            <p className="mt-3 text-center text-base text-ink-2">
              You chose to stay focused. Let&rsquo;s keep it that way.
            </p>

            {host && (
              <div className="mt-6 flex justify-center">
                <span
                  className="inline-flex max-w-full items-center gap-2 rounded-full bg-surface py-1.5 pr-3.5 pl-2"
                  title={rule ? `Blocked by ${patternLabel(rule)}` : undefined}
                >
                  <SiteIcon host={host} pageUrl={blockedUrl ?? undefined} size={20} />
                  <span className="truncate text-[15px] text-ink">
                    {rule?.path ? patternLabel(rule) : host}
                  </span>
                  <LockIcon className="shrink-0 text-ink-3" width={14} height={14} />
                </span>
              </div>
            )}

            {quote && (
              <figure className="mx-auto mt-8 max-w-[440px] text-center">
                <blockquote className="text-xl leading-snug font-semibold text-balance text-ink italic">
                  &ldquo;{quote.text}&rdquo;
                </blockquote>
                <figcaption className="mt-3 text-sm text-ink-2">
                  {quote.author}
                  {quote.fromApi && (
                    <>
                      {' · via '}
                      <a
                        href="https://zenquotes.io/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline-offset-2 hover:text-ink hover:underline"
                      >
                        ZenQuotes
                      </a>
                    </>
                  )}
                </figcaption>
              </figure>
            )}

            <div className="mt-8 flex flex-col gap-2">
              <Button size="lg" onClick={() => void goToNewTab()}>
                <ArrowLeftIcon /> Return to focus
              </Button>
              <Button size="lg" variant="ghost" onClick={() => void closeTab()}>
                Close this tab
              </Button>
            </div>

            {todayBlocks !== null && (
              <p className="mt-6 flex items-center justify-center gap-2 border-t border-line pt-6 text-sm text-ink-2">
                <ShieldIcon className="text-accent" width={16} height={16} />
                <span>
                  <span className="font-semibold text-ink tabular-nums">{todayBlocks}</span> blocked{' '}
                  {todayBlocks === 1 ? 'attempt' : 'attempts'} today
                </span>
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Unblocked({ host, url }: { host: string; url: string | null }) {
  return (
    <div className="text-center">
      <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] break-words">
        {host} isn&rsquo;t blocked anymore
      </h1>
      <p className="mt-3 text-base text-ink-2">The rule was turned off or removed.</p>
      {url && (
        <Button size="lg" className="mt-8 w-full" onClick={() => window.location.replace(url)}>
          Continue to {host}
        </Button>
      )}
    </div>
  );
}
