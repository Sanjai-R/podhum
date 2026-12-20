import { describe, expect, it } from 'vitest';
import { parseSiteIcons, withSiteIcon } from './siteIcons';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';

describe('parseSiteIcons', () => {
  it('keeps PNG data URLs only', () => {
    expect(
      parseSiteIcons({
        'linkedin.com': PNG,
        'evil.com': 'https://evil.com/track.png',
        'svg.com': 'data:image/svg+xml;base64,PHN2Zz4=',
        'num.com': 42,
      }),
    ).toEqual({ 'linkedin.com': PNG });
  });

  it('drops oversized entries and junk input', () => {
    expect(parseSiteIcons({ 'big.com': PNG + 'A'.repeat(60_000) })).toEqual({});
    expect(parseSiteIcons(null)).toEqual({});
    expect(parseSiteIcons('nope')).toEqual({});
  });
});

describe('withSiteIcon', () => {
  it('moves a refreshed host to the newest position', () => {
    const icons = withSiteIcon({ 'a.com': PNG, 'b.com': PNG }, 'a.com', PNG);
    expect(Object.keys(icons)).toEqual(['b.com', 'a.com']);
  });

  it('keeps at most 200 hosts, dropping the oldest', () => {
    let icons = {};
    for (let i = 0; i < 205; i++) icons = withSiteIcon(icons, `site${i}.com`, PNG);
    const hosts = Object.keys(icons);
    expect(hosts).toHaveLength(200);
    expect(hosts[0]).toBe('site5.com');
  });
});
