import { describe, expect, it } from 'vitest';
import { FALLBACK_QUOTES, filterQuotes, quoteForDay } from './quotes';

describe('filterQuotes', () => {
  it('keeps short, calm quotes and tidies whitespace', () => {
    expect(
      filterQuotes([{ q: '  Begin  at once to live, and enjoy it. ', a: ' Seneca ' }]),
    ).toEqual([{ text: 'Begin at once to live, and enjoy it.', author: 'Seneca' }]);
  });

  it('drops quotes with heavy words', () => {
    expect(
      filterQuotes([
        { q: 'Most of the evil in this world is done by people.', a: 'Someone' },
        { q: 'The fear of failure keeps us from starting.', a: 'Someone' },
      ]),
    ).toEqual([]);
  });

  it('drops quotes that are too short or too long', () => {
    expect(
      filterQuotes([
        { q: 'Be.', a: 'A' },
        { q: 'a'.repeat(111), a: 'B' },
      ]),
    ).toEqual([]);
  });

  it("drops ZenQuotes' rate-limit notice", () => {
    expect(
      filterQuotes([
        { q: 'Too many requests. Obtain an auth key for unlimited access.', a: 'zenquotes.io' },
      ]),
    ).toEqual([]);
  });

  it('drops duplicates', () => {
    const item = { q: 'Well begun is half done, so begin.', a: 'Aristotle' };
    expect(filterQuotes([item, item])).toHaveLength(1);
  });
});

describe('quoteForDay', () => {
  const pool = FALLBACK_QUOTES;

  it('returns the same quote all day', () => {
    expect(quoteForDay(pool, '2026-12-20')).toBe(quoteForDay(pool, '2026-12-20'));
  });

  it('changes across days', () => {
    const days = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
    expect(new Set(days.map((day) => quoteForDay(pool, day))).size).toBeGreaterThan(3);
  });

  it('falls back to the built-in quotes when the pool is empty', () => {
    expect(FALLBACK_QUOTES).toContain(quoteForDay([], '2026-12-20'));
  });

  it('keeps every built-in quote short enough for the banner', () => {
    for (const quote of FALLBACK_QUOTES) expect(quote.text.length).toBeLessThanOrEqual(110);
  });
});
