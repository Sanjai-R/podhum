import { describe, expect, it } from 'vitest';
import {
  CATALOG,
  FALLBACK_MESSAGE,
  categoryFor,
  messageFor,
  normalizeHost,
  parseCatalog,
  pickMessage,
} from './memeMessages';

const catalog = parseCatalog({
  'youtube.com': [
    { template: 'A', message: 'yt one' },
    { template: 'B', message: 'yt two' },
  ],
  'x.com': [{ template: 'A', message: 'x one' }],
  default: [
    { template: 'A', message: 'any one' },
    { template: 'B', message: 'any two' },
  ],
});

describe('normalizeHost', () => {
  it('lowercases and drops www. and a trailing dot', () => {
    expect(normalizeHost('WWW.YouTube.com.')).toBe('youtube.com');
  });

  it('takes the host out of a full URL', () => {
    expect(normalizeHost('https://m.youtube.com/watch?v=1')).toBe('m.youtube.com');
  });

  it('returns an empty string for a broken URL', () => {
    expect(normalizeHost('https://')).toBe('');
  });
});

describe('categoryFor', () => {
  it.each([
    ['youtube.com', 'youtube.com'],
    ['www.youtube.com', 'youtube.com'],
    ['m.youtube.com', 'youtube.com'],
    ['music.youtube.com', 'youtube.com'],
    ['youtu.be', 'youtube.com'],
    ['twitter.com', 'x.com'],
    ['mobile.twitter.com', 'x.com'],
    ['x.com', 'x.com'],
  ])('%s -> %s', (host, site) => {
    expect(categoryFor(host, catalog)).toBe(site);
  });

  it('finds no site for an unknown host, and never matches "default" as a site', () => {
    expect(categoryFor('news.example.org', catalog)).toBeNull();
    expect(categoryFor('default', catalog)).toBeNull();
  });

  it('does not match a look-alike domain', () => {
    expect(categoryFor('notyoutube.com', catalog)).toBeNull();
  });
});

describe('pickMessage', () => {
  it('never repeats the last message when there is another', () => {
    for (const r of [0, 0.5, 0.99]) {
      expect(pickMessage(['a', 'b'], 'a', () => r)).toBe('b');
    }
  });

  it('repeats when it is the only message', () => {
    expect(pickMessage(['a'], 'a', () => 0)).toBe('a');
  });

  it('stays in range when random returns 1', () => {
    expect(pickMessage(['a', 'b', 'c'], null, () => 1)).toBe('c');
  });

  it('falls back to the built-in line for an empty list', () => {
    expect(pickMessage([], null)).toBe(FALLBACK_MESSAGE);
  });
});

describe('messageFor', () => {
  it('uses the site list for a known site', () => {
    expect(messageFor('m.youtube.com', catalog, null, () => 0)).toBe('yt one');
  });

  it('uses "default" for other sites', () => {
    expect(messageFor('news.example.org', catalog, 'any one', () => 0)).toBe('any two');
  });

  it('uses the built-in line when the dataset is empty or broken', () => {
    expect(messageFor('youtube.com', parseCatalog(null), null)).toBe(FALLBACK_MESSAGE);
    expect(messageFor('youtube.com', parseCatalog(['nope']), null)).toBe(FALLBACK_MESSAGE);
  });
});

describe('parseCatalog', () => {
  it('skips malformed entries and keeps the valid ones', () => {
    const parsed = parseCatalog({
      'reddit.com': [
        { message: 'no template' },
        { template: 'A', message: '  ' },
        'text',
        null,
        {
          template: 'B',
          message: 'kept',
        },
      ],
      'bad.com': 'not a list',
    });
    expect(parsed.get('reddit.com')).toEqual(['kept']);
    expect(parsed.has('bad.com')).toBe(false);
  });

  it('never exposes template names', () => {
    expect(catalog.get('youtube.com')).toEqual(['yt one', 'yt two']);
  });
});

describe('bundled dataset', () => {
  it('has a list for every supported site and a default', () => {
    for (const site of [
      'linkedin.com',
      'instagram.com',
      'youtube.com',
      'reddit.com',
      'x.com',
      'default',
    ]) {
      expect(CATALOG.get(site)?.length ?? 0).toBeGreaterThan(0);
    }
  });
});
