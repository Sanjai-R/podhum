import { useEffect, useState } from 'react';
import { send } from '../shared/messaging';
import { CATALOG, messageFor } from '../shared/memeMessages';
import { loadTodaysQuote, type Quote } from '../shared/quotes';
import type { MessageStyle, Settings as SettingsValue, Theme } from '../shared/schema';
import { loadState } from '../shared/storage';
import { ShieldIcon } from '../ui/icons';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const STYLES: { value: MessageStyle; label: string; description: string }[] = [
  {
    value: 'motivational',
    label: 'Motivational',
    description: 'Gentle reminders to stay focused.',
  },
  { value: 'tanglish', label: 'Tanglish', description: 'Satirical, Tamil cinema-inspired humour.' },
];

/** A sample Tanglish line, from the messages shown on sites without their own list. */
const sampleMessage = () => messageFor('', CATALOG, null);

/** Settings save as soon as they change: no Save button. */
export function Settings() {
  const [settings, setSettings] = useState<SettingsValue | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [sample, setSample] = useState(sampleMessage);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadState()
      .then((state) => setSettings(state.settings))
      .catch(() => setError('Could not load your settings.'));
    void loadTodaysQuote().then(setQuote);
  }, []);

  function change(changes: Partial<SettingsValue>) {
    if (!settings) return;
    const previous = settings;
    setSettings({ ...settings, ...changes });
    setError(null);
    if (changes.messageStyle === 'tanglish') setSample(sampleMessage());
    send({ type: 'setSettings', settings: changes })
      .then((result) => setSettings(result.settings))
      .catch(() => {
        setSettings(previous);
        setError('That change was not saved. Try again.');
      });
  }

  return (
    <main className="mx-auto max-w-[560px] px-6 py-12">
      <p className="font-display text-[28px] leading-none text-accent">podhum.</p>
      <h1 className="mt-8 text-2xl font-semibold">Settings</h1>

      {settings && (
        <>
          <section aria-labelledby="appearance" className="mt-8 border-t border-line pt-8">
            <h2 id="appearance" className="text-base font-semibold">
              Appearance
            </h2>
            <p className="mt-1 text-sm text-ink-2">Choose how Podhum looks.</p>
            <div
              role="radiogroup"
              aria-labelledby="appearance"
              className="mt-4 inline-flex gap-1 rounded-lg bg-surface-2 p-1"
            >
              {THEMES.map(({ value, label }) => (
                <label
                  key={value}
                  className="cursor-pointer rounded-md px-4 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:text-ink has-checked:bg-surface has-checked:text-ink has-checked:ring-1 has-checked:ring-line-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                >
                  <input
                    type="radio"
                    name="theme"
                    value={value}
                    checked={settings.theme === value}
                    onChange={() => change({ theme: value })}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          <section aria-labelledby="message-style" className="mt-8 border-t border-line pt-8">
            <h2 id="message-style" className="text-base font-semibold">
              Message style
            </h2>
            <p className="mt-1 text-sm text-ink-2">What the block page says to you.</p>
            <div role="radiogroup" aria-labelledby="message-style" className="mt-4 flex flex-col">
              {STYLES.map(({ value, label, description }) => (
                <label key={value} className="flex cursor-pointer items-start gap-3 py-2">
                  <input
                    type="radio"
                    name="messageStyle"
                    value={value}
                    checked={settings.messageStyle === value}
                    onChange={() => change({ messageStyle: value })}
                    className="mt-0.5 size-[18px] shrink-0 accent-accent-strong"
                  />
                  <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                    <span className="font-medium text-ink">{label}</span>
                    <span className="text-sm text-ink-2">{description}</span>
                  </span>
                </label>
              ))}
            </div>

            <figure className="mt-4 rounded-xl bg-surface-2 px-5 py-4" aria-live="polite">
              <figcaption className="text-[13px] text-ink-2">Message preview</figcaption>
              {settings.messageStyle === 'tanglish' ? (
                <blockquote className="mt-2 font-display text-[22px] leading-snug text-accent italic">
                  {sample}
                </blockquote>
              ) : (
                quote && (
                  <blockquote className="mt-2">
                    <p className="font-display text-[22px] leading-snug text-accent italic">
                      &ldquo;{quote.text}&rdquo;
                    </p>
                    <p className="mt-1 text-sm text-ink-2">{quote.author}</p>
                  </blockquote>
                )
              )}
            </figure>
          </section>
        </>
      )}

      {error && (
        <p role="alert" className="mt-6 text-sm text-danger">
          {error}
        </p>
      )}

      <p className="mt-10 flex items-center gap-2 text-sm text-ink-2">
        <ShieldIcon className="shrink-0 text-accent" width={16} height={16} />
        Preferences are stored locally on your device.
      </p>
    </main>
  );
}
