import type { Theme } from './schema';
import { loadState } from './storage';

/**
 * Light or dark for extension pages. The saved choice lives in settings; a copy in localStorage
 * lets public/theme.js apply it before the first paint, so a page never flashes the wrong colours.
 */

export const THEME_MIRROR_KEY = 'podhum-theme';

export function resolveTheme(theme: Theme, systemPrefersLight: boolean): 'light' | 'dark' {
  if (theme === 'system') return systemPrefersLight ? 'light' : 'dark';
  return theme;
}

/** Applies the saved theme now and whenever it, or the system setting, changes. */
export function startThemeSync(): void {
  const media = window.matchMedia('(prefers-color-scheme: light)');
  let theme: Theme = 'system';
  const apply = () => {
    document.documentElement.dataset.theme = resolveTheme(theme, media.matches);
  };
  const load = () =>
    loadState()
      .then((state) => {
        theme = state.settings.theme;
        try {
          localStorage.setItem(THEME_MIRROR_KEY, theme);
        } catch {
          // Storage can be unavailable; the theme still applies for this page.
        }
        apply();
      })
      .catch(() => apply());

  media.addEventListener('change', apply);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && 'settings' in changes) void load();
  });
  void load();
}
