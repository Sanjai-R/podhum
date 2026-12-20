import { describe, expect, it } from 'vitest';
import {
  compileDnrRules,
  findBlockingRule,
  matchesUrl,
  parseBlockedUrl,
  parsePattern,
  toRegexFilter,
} from './rules';
import type { Rule } from './schema';

const rule = (overrides: Partial<Rule> & Pick<Rule, 'id' | 'host'>): Rule => ({
  path: '',
  kind: 'block',
  enabled: true,
  createdAt: 0,
  ...overrides,
});

describe('parsePattern', () => {
  it.each([
    ['reddit.com', { host: 'reddit.com', path: '' }],
    ['  https://www.Reddit.com/  ', { host: 'reddit.com', path: '' }],
    ['*.reddit.com', { host: 'reddit.com', path: '' }],
    ['youtube.com/shorts/', { host: 'youtube.com', path: '/shorts' }],
    ['http://m.youtube.com/shorts?feature=share', { host: 'm.youtube.com', path: '/shorts' }],
    ['news.ycombinator.com', { host: 'news.ycombinator.com', path: '' }],
  ])('parses %j', (input, expected) => {
    expect(parsePattern(input)).toEqual(expected);
  });

  it.each([
    '',
    '   ',
    'reddit',
    'ftp://reddit.com',
    'chrome://settings',
    'user:pw@site.com',
    'localhost:3000',
    'a b.com',
  ])('rejects %j', (input) => {
    expect(parsePattern(input)).toBeNull();
  });
});

describe('matchesUrl', () => {
  const site = { host: 'reddit.com', path: '' };
  const shorts = { host: 'youtube.com', path: '/shorts' };

  it('matches the host and every subdomain', () => {
    expect(matchesUrl(site, 'https://reddit.com/')).toBe(true);
    expect(matchesUrl(site, 'https://www.reddit.com/r/all')).toBe(true);
    expect(matchesUrl(site, 'https://old.reddit.com/')).toBe(true);
  });

  it('does not match look-alike hosts', () => {
    expect(matchesUrl(site, 'https://notreddit.com/')).toBe(false);
    expect(matchesUrl(site, 'https://reddit.com.evil.io/')).toBe(false);
  });

  it('matches a path prefix on segment boundaries only', () => {
    expect(matchesUrl(shorts, 'https://www.youtube.com/shorts')).toBe(true);
    expect(matchesUrl(shorts, 'https://www.youtube.com/shorts/abc123?x=1')).toBe(true);
    expect(matchesUrl(shorts, 'https://www.youtube.com/Shorts/abc')).toBe(true);
    expect(matchesUrl(shorts, 'https://www.youtube.com/shortsfeed')).toBe(false);
    expect(matchesUrl(shorts, 'https://www.youtube.com/watch?v=1')).toBe(false);
  });

  it('ignores non-web schemes', () => {
    expect(matchesUrl(site, 'chrome-extension://abc/reddit.com')).toBe(false);
  });
});

describe('toRegexFilter agrees with matchesUrl', () => {
  const patterns = [
    { host: 'reddit.com', path: '' },
    { host: 'youtube.com', path: '/shorts' },
    { host: 'x.com', path: '/home' },
  ];
  const urls = [
    'https://reddit.com/',
    'http://www.reddit.com/r/all?sort=top',
    'https://old.reddit.com:8443/',
    'https://notreddit.com/',
    'https://reddit.com.evil.io/',
    'https://www.youtube.com/shorts',
    'https://www.youtube.com/shorts/abc',
    'https://www.youtube.com/shorts?x=1',
    'https://www.youtube.com/shortsfeed',
    'https://m.youtube.com/watch?v=1',
    'https://x.com/home',
    'https://x.com/homework',
  ];

  for (const pattern of patterns) {
    const regex = new RegExp(toRegexFilter(pattern), 'i');
    it.each(urls)(`${pattern.host}${pattern.path} vs %s`, (url) => {
      expect(regex.test(url)).toBe(matchesUrl(pattern, url));
    });
  }
});

describe('findBlockingRule', () => {
  const url = 'https://www.youtube.com/shorts/abc';

  it('returns the most specific active block rule', () => {
    const site = rule({ id: 1, host: 'youtube.com' });
    const path = rule({ id: 2, host: 'youtube.com', path: '/shorts' });
    expect(findBlockingRule([site, path], url)?.id).toBe(2);
  });

  it('lets any matching allow rule win', () => {
    const block = rule({ id: 1, host: 'youtube.com', path: '/shorts' });
    const allow = rule({ id: 2, host: 'youtube.com', kind: 'allow' });
    expect(findBlockingRule([block, allow], url)).toBeNull();
  });

  it('ignores disabled rules', () => {
    expect(
      findBlockingRule([rule({ id: 1, host: 'youtube.com', enabled: false })], url),
    ).toBeNull();
  });

  it('accepts a custom activity check', () => {
    const r = rule({ id: 1, host: 'youtube.com', enabled: false });
    expect(findBlockingRule([r], url, () => true)?.id).toBe(1);
  });
});

describe('compileDnrRules', () => {
  it('redirects block rules to the banner and ranks allow rules above all blocks', () => {
    const [block, allow] = compileDnrRules(
      [
        rule({ id: 1, host: 'youtube.com', path: '/a/very/long/path/that/is/specific' }),
        rule({ id: 2, host: 'youtube.com', kind: 'allow' }),
      ],
      'chrome-extension://id/src/banner/index.html',
    );
    expect(block?.action).toEqual({
      type: 'redirect',
      redirect: { regexSubstitution: 'chrome-extension://id/src/banner/index.html#\\0' },
    });
    expect(block?.condition.resourceTypes).toEqual(['main_frame']);
    expect(allow?.action).toEqual({ type: 'allow' });
    expect(allow!.priority).toBeGreaterThan(block!.priority);
  });
});

describe('parseBlockedUrl', () => {
  it('reads raw and percent-encoded URLs', () => {
    expect(parseBlockedUrl('#https://reddit.com/r/all?x=1')).toBe('https://reddit.com/r/all?x=1');
    expect(parseBlockedUrl(`#${encodeURIComponent('https://reddit.com/r/all')}`)).toBe(
      'https://reddit.com/r/all',
    );
  });

  it('rejects anything that is not a web URL', () => {
    expect(parseBlockedUrl('#javascript:alert(1)')).toBeNull();
    expect(parseBlockedUrl('')).toBeNull();
  });
});
